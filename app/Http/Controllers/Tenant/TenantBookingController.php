<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\KontrakSewa;
use App\Models\PengajuanSewa;
use App\Models\Penyewa;
use App\Models\UnitProperti;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class TenantBookingController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'unit_id' => ['required', 'integer', 'exists:mariadb.unit_properti,unit_id'],
            'tanggal_mulai' => ['required', 'date'],
            'tanggal_selesai' => ['required', 'date', 'after:tanggal_mulai'],
            'nominal_bayar_awal' => ['required', 'numeric', 'gt:0'],
            'metode_bayar' => ['required', 'in:TRANSFER_BANK,QRIS,VIRTUAL_ACCOUNT'],
            'referensi_bukti' => ['nullable', 'string', 'max:100'],
            'bukti_gambar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'catatan_penyewa' => ['nullable', 'string', 'max:255'],
        ], [
            'tanggal_selesai.after' => 'Tanggal selesai harus lebih besar dari tanggal mulai.',
            'nominal_bayar_awal.required' => 'Nominal pembayaran awal wajib diisi.',
            'bukti_gambar.required' => 'Foto bukti pembayaran awal wajib diunggah.',
            'bukti_gambar.image' => 'File bukti pembayaran harus berupa gambar (JPG, PNG, atau WEBP).',
        ]);

        $penyewa = Penyewa::where('akun_id', $request->user()->akun_id)->first();

        if (! $penyewa) {
            throw ValidationException::withMessages([
                'database' => 'Profil penyewa tidak ditemukan pada akun Anda.',
            ]);
        }

        $hasActiveContract = KontrakSewa::where('penyewa_id', $penyewa->penyewa_id)
            ->where('status_kontrak', 'AKTIF')
            ->exists();

        if ($hasActiveContract) {
            throw ValidationException::withMessages([
                'database' => 'GAGAL: Satu akun penyewa hanya dapat memiliki satu kontrak kamar aktif.',
            ]);
        }

        $hasPendingBooking = PengajuanSewa::where('penyewa_id', $penyewa->penyewa_id)
            ->where('status_pengajuan', 'MENUNGGU_KONFIRMASI')
            ->exists();

        if ($hasPendingBooking) {
            throw ValidationException::withMessages([
                'database' => 'GAGAL: Anda masih memiliki pengajuan pemesanan kamar yang menunggu konfirmasi admin.',
            ]);
        }

        $unit = UnitProperti::findOrFail((int) $validated['unit_id']);

        if ($unit->tipe_unit !== 'KAMAR' || $unit->status_unit !== 'TERSEDIA') {
            throw ValidationException::withMessages([
                'database' => 'GAGAL: Kamar yang dipilih tidak tersedia untuk disewa.',
            ]);
        }

        $path = $request->file('bukti_gambar')->store('bukti-pembayaran', 'local');
        $kode = 'BKG-'.now()->format('YmdHis').'-'.Str::upper(Str::random(4));

        PengajuanSewa::create([
            'kode_pengajuan' => $kode,
            'unit_id' => $unit->unit_id,
            'penyewa_id' => $penyewa->penyewa_id,
            'tanggal_mulai' => $validated['tanggal_mulai'],
            'tanggal_selesai' => $validated['tanggal_selesai'],
            'nominal_bayar_awal' => $validated['nominal_bayar_awal'],
            'metode_bayar' => $validated['metode_bayar'],
            'referensi_bukti' => $validated['referensi_bukti'] ?? null,
            'bukti_bayar_path' => $path,
            'catatan_penyewa' => $validated['catatan_penyewa'] ?? null,
            'status_pengajuan' => 'MENUNGGU_KONFIRMASI',
        ]);

        return back()->with('success', "Pengajuan sewa & bukti bayar {$kode} dikirim. Menunggu konfirmasi admin.");
    }

    public function bukti(Request $request, int $pengajuanSewaId): BinaryFileResponse
    {
        $penyewa = Penyewa::where('akun_id', $request->user()->akun_id)->firstOrFail();

        $pengajuan = PengajuanSewa::where('pengajuan_sewa_id', $pengajuanSewaId)
            ->where('penyewa_id', $penyewa->penyewa_id)
            ->firstOrFail();

        abort_unless($pengajuan->bukti_bayar_path && Storage::disk('local')->exists($pengajuan->bukti_bayar_path), 404);

        return response()->file(Storage::disk('local')->path($pengajuan->bukti_bayar_path));
    }
}
