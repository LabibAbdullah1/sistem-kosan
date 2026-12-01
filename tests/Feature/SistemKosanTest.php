<?php

namespace Tests\Feature;

use App\Models\AkunPengguna;
use App\Models\PengajuanPembayaran;
use App\Models\Penyewa;
use App\Models\TagihanBulanan;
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
            'referensi_bukti' => 'TEST-UPLOAD',
            'bukti_gambar' => UploadedFile::fake()->image('bukti.jpg'),
        ])->assertSessionHas('success');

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
        $this->actingAs($admin)->get('/admin/laporan/piutang')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/laporan/listrik')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/laporan/penyewa')->assertStatus(200);
        $this->actingAs($admin)->get('/admin/tagihan/1/cetak')->assertStatus(200);
    }
}
