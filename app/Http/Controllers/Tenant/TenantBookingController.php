<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\KontrakSewa;
use App\Models\PengajuanSewa;
use App\Models\Penyewa;
use App\Models\UnitProperti;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class TenantBookingController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'unit_id' => ['required', 'integer', 'exists:mariadb.unit_properti,unit_id'],
            'tanggal_mulai' => ['required', 'date'],
            'tanggal_selesai' => ['required', 'date', 'after:tanggal_mulai'],
            'catatan_penyewa' => ['nullable', 'string', 'max:255'],
        ], [
            'tanggal_selesai.after' => 'Tanggal selesai harus lebih besar dari tanggal mulai.',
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

        $kode = 'BKG-'.now()->format('YmdHis').'-'.Str::upper(Str::random(4));

        PengajuanSewa::create([
            'kode_pengajuan' => $kode,
            'unit_id' => $unit->unit_id,
            'penyewa_id' => $penyewa->penyewa_id,
            'tanggal_mulai' => $validated['tanggal_mulai'],
            'tanggal_selesai' => $validated['tanggal_selesai'],
            'catatan_penyewa' => $validated['catatan_penyewa'] ?? null,
            'status_pengajuan' => 'MENUNGGU_KONFIRMASI',
        ]);

        return back()->with('success', "Pengajuan sewa {$kode} dikirim. Menunggu konfirmasi admin.");
    }
}
