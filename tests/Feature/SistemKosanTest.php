<?php

namespace Tests\Feature;

use App\Models\AkunPengguna;
use App\Models\PengajuanPembayaran;
use App\Models\PengajuanSewa;
use App\Models\Penyewa;
use App\Models\TagihanBulanan;
use App\Models\UnitProperti;
use App\Services\DatabaseProcedureService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class SistemKosanTest extends TestCase
{
    public function test_landing_and_login_pages_render_successfully(): void
    {
        $this->get('/')->assertStatus(200);
        $this->get('/login')->assertStatus(200);
        $this->get('/register')->assertStatus(200);
    }

    public function test_tenant_can_register_new_account(): void
    {
        $response = $this->post('/register', [
            'nama_lengkap' => 'Calon Penyewa Uji',
            'username' => 'uji_daftar_1',
            'email' => 'uji_daftar_1@email.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'nik' => '1471999900001111',
            'jenis_kelamin' => 'L',
            'no_hp' => '081200009999',
            'pekerjaan' => 'Mahasiswa',
            'kontak_darurat_nama' => 'Orang Tua Uji',
            'kontak_darurat_hp' => '081200008888',
            'alamat_asal' => 'Pekanbaru',
        ]);

        $response->assertRedirect('/tenant/dashboard');

        $akun = AkunPengguna::where('username', 'uji_daftar_1')->first();
        $this->assertNotNull($akun);
        $this->assertSame('PENYEWA', $akun->peran);

        Penyewa::where('akun_id', $akun->akun_id)->delete();
        $akun->delete();
    }

    public function test_rbac_protects_role_prefixes(): void
    {
        $operator = AkunPengguna::where('username', 'admin_rizky')->firstOrFail();
        $pemilik = AkunPengguna::where('username', 'owner_hendra')->firstOrFail();
        $penyewa = AkunPengguna::where('username', 'tenant_fauzan')->firstOrFail();
        $admin = AkunPengguna::where('username', 'system_cron')->firstOrFail();

        $this->actingAs($penyewa)->get('/admin/dashboard')->assertStatus(403);
        $this->actingAs($pemilik)->get('/admin/dashboard')->assertStatus(403);
        $this->actingAs($operator)->get('/admin/audit-logs')->assertStatus(403);
        $this->actingAs($admin)->get('/admin/audit-logs')->assertStatus(200);
        $this->actingAs($pemilik)->get('/owner/dashboard')->assertStatus(200);
        $this->actingAs($penyewa)->get('/tenant/dashboard')->assertStatus(200);
    }

    public function test_stored_procedure_sqlstate_45000_is_converted_to_validation_error(): void
    {
        $service = app(DatabaseProcedureService::class);

        $this->expectException(ValidationException::class);

        // unit_id = 1 is GEDUNG, so trg_bi_kontrak_validasi must signal SQLSTATE 45000.
        $service->call('sp_buat_kontrak_sewa', [
            'KTR-TEST-FAIL',
            1,
            1,
            2,
            '2026-12-01',
            '2027-06-01',
            1500000,
            1000000,
        ]);
    }

    public function test_admin_contract_endpoint_handles_perbaikan_room_gracefully(): void
    {
        $operator = AkunPengguna::where('username', 'admin_rizky')->firstOrFail();

        // unit_id = 9 is A-203 with status PERBAIKAN.
        $response = $this->actingAs($operator)->post('/admin/kontrak', [
            'nomor_kontrak' => 'KTR-TEST-PERBAIKAN',
            'unit_id' => 9,
            'penyewa_id' => 5,
            'tanggal_mulai' => '2026-12-01',
            'tanggal_selesai' => '2027-06-01',
            'harga_sewa_disepakati' => 1500000,
            'jumlah_deposit' => 1000000,
        ]);

        $response->assertSessionHasErrors('database');
    }

    public function test_meter_listrik_rejects_backward_reading_gracefully(): void
    {
        $operator = AkunPengguna::where('username', 'admin_rizky')->firstOrFail();

        // unit_id = 4 has 2026-11 meter_akhir = 1380.00 in seed.sql.
        $response = $this->actingAs($operator)->post('/admin/meter-listrik', [
            'unit_id' => 4,
            'periode_bulan' => '2026-12',
            'meter_awal' => 1300,
            'meter_akhir' => 1350,
            'tanggal_catat' => '2026-12-31',
        ]);

        $response->assertSessionHasErrors('database');
    }

    public function test_tenant_cannot_pay_another_tenants_bill(): void
    {
        Storage::fake('local');
        $fauzan = AkunPengguna::where('username', 'tenant_fauzan')->firstOrFail();

        // tagihan_id = 2 belongs to Rina Kartika (kontrak 2).
        $response = $this->actingAs($fauzan)->post('/tenant/tagihan/2/bayar', [
            'jumlah_bayar' => 100000,
            'metode_bayar' => 'QRIS',
            'referensi_bukti' => 'TEST-SELF',
            'bukti_gambar' => UploadedFile::fake()->image('bukti.jpg'),
        ]);

        $response->assertSessionHasErrors('database');
    }

    public function test_tenant_upload_payment_proof_requires_admin_confirmation(): void
    {
        Storage::fake('local');
        $fauzan = AkunPengguna::where('username', 'tenant_fauzan')->firstOrFail();
        $operator = AkunPengguna::where('username', 'admin_rizky')->firstOrFail();

        $tagihan = TagihanBulanan::with('kontrak.penyewa.akun')
            ->whereHas('kontrak.penyewa', fn ($q) => $q->whereNotNull('akun_id'))
            ->where('sisa_tagihan', '>', 0)
            ->firstOrFail();

        $penyewaAkun = $tagihan->kontrak->penyewa->akun;
        $sisaAwal = (float) $tagihan->sisa_tagihan;

        // Submitting without image must fail validation.
        $this->actingAs($penyewaAkun)->post("/tenant/tagihan/{$tagihan->tagihan_id}/bayar", [
            'jumlah_bayar' => 50000,
            'metode_bayar' => 'QRIS',
        ])->assertSessionHasErrors('bukti_gambar');

        // Submitting with image creates MENUNGGU_KONFIRMASI without altering tagihan_bulanan yet.
        $this->actingAs($penyewaAkun)->post("/tenant/tagihan/{$tagihan->tagihan_id}/bayar", [
            'jumlah_bayar' => 50000,
            'metode_bayar' => 'QRIS',
            'referensi_bukti' => 'TEST-UPLOAD-UNIK',
            'bukti_gambar' => UploadedFile::fake()->image('bukti.jpg'),
        ])->assertSessionHas('success');

        // Duplicate submission for the same bill while pending must be rejected.
        $this->actingAs($penyewaAkun)->post("/tenant/tagihan/{$tagihan->tagihan_id}/bayar", [
            'jumlah_bayar' => 50000,
            'metode_bayar' => 'QRIS',
            'referensi_bukti' => 'TEST-UPLOAD-UNIK',
            'bukti_gambar' => UploadedFile::fake()->image('bukti2.jpg'),
        ])->assertSessionHasErrors('database');

        $tagihan->refresh();
        $this->assertSame($sisaAwal, (float) $tagihan->sisa_tagihan);

        $pengajuan = PengajuanPembayaran::latest('pengajuan_id')->firstOrFail();
        $this->assertSame('MENUNGGU_KONFIRMASI', $pengajuan->status_pengajuan);

        // Admin can view confirmation page & reject via sp_konfirmasi_pembayaran_penyewa.
        $this->actingAs($operator)->get('/admin/konfirmasi-pembayaran')->assertStatus(200);
        $this->actingAs($operator)->post("/admin/konfirmasi-pembayaran/{$pengajuan->pengajuan_id}/reject", [
            'catatan_admin' => 'Uji tolak bukti',
        ])->assertSessionHas('success');

        $pengajuan->refresh();
        $this->assertSame('DITOLAK', $pengajuan->status_pengajuan);
    }

    public function test_one_tenant_cannot_have_two_active_room_contracts(): void
    {
        $operator = AkunPengguna::where('username', 'admin_rizky')->firstOrFail();

        // penyewa_id = 1 (Ahmad Fauzan) already has an AKTIF contract; unit_id = 6 (A-103) is TERSEDIA.
        $response = $this->actingAs($operator)->post('/admin/kontrak', [
            'nomor_kontrak' => 'KTR-TEST-DOUBLE-TENANT',
            'unit_id' => 6,
            'penyewa_id' => 1,
            'tanggal_mulai' => '2026-12-01',
            'tanggal_selesai' => '2027-06-01',
            'harga_sewa_disepakati' => 1100000,
            'jumlah_deposit' => 500000,
        ]);

        $response->assertSessionHasErrors('database');
    }

    public function test_laporan_views_and_blade_invoice_work(): void
    {
        $admin = AkunPengguna::where('username', 'system_cron')->firstOrFail();

        $this->actingAs($admin)->get('/admin/laporan/okupansi')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/laporan/pendapatan')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/laporan/piutang')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/laporan/listrik')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/laporan/penyewa')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/tagihan/1/cetak')->assertStatus(200);
    }

    public function test_tenant_can_book_available_room_and_admin_processes_via_sp(): void
    {
        Storage::fake('local');
        $fauzan = AkunPengguna::where('username', 'tenant_fauzan')->firstOrFail();
        $reza = AkunPengguna::where('username', 'tenant_reza')->firstOrFail();
        $operator = AkunPengguna::where('username', 'admin_rizky')->firstOrFail();

        $availableUnit = UnitProperti::where('tipe_unit', 'KAMAR')
            ->where('status_unit', 'TERSEDIA')
            ->firstOrFail();

        // Fauzan already has an active contract, so booking must be rejected.
        $this->actingAs($fauzan)->post('/tenant/pemesanan-kamar', [
            'unit_id' => $availableUnit->unit_id,
            'tanggal_mulai' => '2026-12-01',
            'tanggal_selesai' => '2027-06-01',
            'nominal_bayar_awal' => 1100000,
            'metode_bayar' => 'QRIS',
            'bukti_gambar' => UploadedFile::fake()->image('dp.jpg'),
        ])->assertSessionHasErrors('database');

        // Reza has no active contract and can submit a booking + initial payment proof.
        $this->actingAs($reza)->post('/tenant/pemesanan-kamar', [
            'unit_id' => $availableUnit->unit_id,
            'tanggal_mulai' => '2026-12-01',
            'tanggal_selesai' => '2027-06-01',
            'nominal_bayar_awal' => 1100000,
            'metode_bayar' => 'QRIS',
            'referensi_bukti' => 'DP-AWAL-01',
            'bukti_gambar' => UploadedFile::fake()->image('dp.jpg'),
            'catatan_penyewa' => 'Uji pemesanan mandiri',
        ])->assertSessionHas('success');

        $booking = PengajuanSewa::latest('pengajuan_sewa_id')->firstOrFail();
        $this->assertSame('MENUNGGU_KONFIRMASI', $booking->status_pengajuan);
        $this->assertNotNull($booking->bukti_bayar_path);

        // Second concurrent booking while pending must be rejected.
        $this->actingAs($reza)->post('/tenant/pemesanan-kamar', [
            'unit_id' => 7,
            'tanggal_mulai' => '2026-12-01',
            'tanggal_selesai' => '2027-06-01',
            'nominal_bayar_awal' => 1850000,
            'metode_bayar' => 'QRIS',
            'bukti_gambar' => UploadedFile::fake()->image('dp2.jpg'),
        ])->assertSessionHasErrors('database');

        // Admin views & rejects via sp_konfirmasi_pengajuan_sewa.
        $this->actingAs($operator)->get('/admin/pemesanan-kamar')->assertStatus(200);
        $this->actingAs($operator)->post("/admin/pemesanan-kamar/{$booking->pengajuan_sewa_id}/reject", [
            'catatan_admin' => 'Uji tolak pemesanan',
        ])->assertSessionHas('success');

        $booking->refresh();
        $this->assertSame('DITOLAK', $booking->status_pengajuan);

        $booking->delete();
    }

    public function test_seed_accounts_use_password123_and_strict_validation_works(): void
    {
        $this->post('/login', [
            'login' => 'fauzan@email.com',
            'password' => 'password123',
        ])->assertRedirect('/tenant/dashboard');

        $this->post('/logout');

        $this->post('/register', [
            'nama_lengkap' => 'Uji Validasi',
            'username' => 'uji_val_1',
            'email' => 'uji_val_1@email.com',
            'password' => '12345',
            'password_confirmation' => '12345',
            'nik' => '147101010101ABCD',
            'jenis_kelamin' => 'L',
            'no_hp' => '0812ABCD',
            'pekerjaan' => 'Mahasiswa',
            'kontak_darurat_nama' => 'Budi',
            'kontak_darurat_hp' => '0812XYZ',
            'alamat_asal' => 'Pekanbaru',
        ])->assertSessionHasErrors(['nik', 'no_hp', 'kontak_darurat_hp', 'password']);
    }

    public function test_tenant_can_update_profile_and_password_while_admin_can_only_reset_password(): void
    {
        $reza = AkunPengguna::where('username', 'tenant_reza')->firstOrFail();
        $operator = AkunPengguna::where('username', 'admin_rizky')->firstOrFail();
        $penyewaReza = Penyewa::where('akun_id', $reza->akun_id)->firstOrFail();

        $this->actingAs($reza)->get('/tenant/pengaturan')->assertStatus(200);

        // Wrong current password must fail.
        $this->actingAs($reza)->put('/tenant/pengaturan/password', [
            'current_password' => 'salah123',
            'password' => 'baru1234',
            'password_confirmation' => 'baru1234',
        ])->assertSessionHasErrors('current_password');

        // Valid password change succeeds.
        $this->actingAs($reza)->put('/tenant/pengaturan/password', [
            'current_password' => 'password123',
            'password' => 'baru1234',
            'password_confirmation' => 'baru1234',
        ])->assertSessionHas('success');

        // Admin cannot edit tenant profile (PUT route removed -> 405).
        $this->actingAs($operator)->put("/admin/penyewa/{$penyewaReza->penyewa_id}", [
            'nama_lengkap' => 'Diubah Admin',
        ])->assertStatus(405);

        // Admin can reset tenant password without knowing old password.
        $this->actingAs($operator)->post("/admin/penyewa/{$penyewaReza->penyewa_id}/reset-password", [
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertSessionHas('success');
    }

    public function test_logged_out_responses_prevent_back_button_cache(): void
    {
        $operator = AkunPengguna::where('username', 'admin_rizky')->firstOrFail();

        $dashboard = $this->actingAs($operator)->get('/admin/dashboard');
        $dashboard->assertStatus(200);
        $this->assertStringContainsString('no-store', (string) $dashboard->headers->get('Cache-Control'));

        $this->post('/logout')->assertRedirect('/login');
        $this->get('/admin/dashboard')->assertRedirect('/login');
        $this->get('/tenant/dashboard')->assertRedirect('/login');
    }

    public function test_admin_can_manage_operators_while_operator_cannot(): void
    {
        $admin = AkunPengguna::where('username', 'system_cron')->firstOrFail();
        $operator = AkunPengguna::where('username', 'admin_rizky')->firstOrFail();

        $this->actingAs($operator)->get('/admin/operator')->assertStatus(403);
        $this->actingAs($admin)->get('/admin/operator')->assertStatus(200);

        $this->actingAs($admin)->post('/admin/operator', [
            'nama_lengkap' => 'Operator Uji',
            'username' => 'opr_uji_1',
            'email' => 'opr_uji_1@kosproperti.id',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertSessionHas('success');

        $created = AkunPengguna::where('username', 'opr_uji_1')->first();
        $this->assertNotNull($created);
        $this->assertSame('OPERATOR', $created->peran);

        $this->actingAs($admin)->put("/admin/operator/{$created->akun_id}", [
            'nama_lengkap' => 'Operator Uji Diperbarui',
            'username' => 'opr_uji_1',
            'email' => 'opr_uji_1@kosproperti.id',
            'status_aktif' => false,
        ])->assertSessionHas('success');

        $created->refresh();
        $this->assertSame('Operator Uji Diperbarui', $created->nama_lengkap);
        $this->assertFalse($created->status_aktif);

        $this->actingAs($admin)->delete("/admin/operator/{$created->akun_id}")
            ->assertSessionHas('success');

        $this->assertNull(AkunPengguna::find($created->akun_id));
    }

    public function test_custom_error_pages_render_for_404_and_403(): void
    {
        $this->get('/halaman-tidak-ada-xyz')->assertStatus(404);

        $penyewa = AkunPengguna::where('username', 'tenant_fauzan')->firstOrFail();
        $this->actingAs($penyewa)->get('/admin/dashboard')->assertStatus(403);
    }

    public function test_duplicate_email_registration_returns_clean_validation_error(): void
    {
        $response = $this->from('/register')->post('/register', [
            'nama_lengkap' => 'Duplikat Email',
            'username' => 'dup_email_test',
            'email' => 'fauzan@email.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'nik' => '1471999900002222',
            'jenis_kelamin' => 'L',
            'no_hp' => '081200001234',
            'pekerjaan' => 'Mahasiswa',
            'kontak_darurat_nama' => 'Budi',
            'kontak_darurat_hp' => '081200005678',
            'alamat_asal' => 'Pekanbaru',
        ]);

        $response->assertRedirect('/register');
        $response->assertSessionHasErrors('email');
    }
}
