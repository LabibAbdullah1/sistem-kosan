<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AkunPengguna;
use App\Models\Penyewa;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class PenyewaController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        $penyewa = Penyewa::query()
            ->with(['akun:akun_id,username,email,status_aktif'])
            ->withCount('kontrak')
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('nik', 'like', "%{$search}%")
                        ->orWhere('nama_lengkap', 'like', "%{$search}%")
                        ->orWhere('no_hp', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('penyewa_id')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Admin/Master/Penyewa/Index', [
            'penyewa' => $penyewa,
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nik' => ['required', 'digits:16', 'unique:mariadb.penyewa,nik'],
            'nama_lengkap' => ['required', 'string', 'max:120'],
            'jenis_kelamin' => ['required', 'in:L,P'],
            'no_hp' => ['required', 'regex:/^[0-9]{8,20}$/'],
            'email' => ['nullable', 'email', 'max:120'],
            'pekerjaan' => ['required', 'string', 'max:80'],
            'kontak_darurat_nama' => ['required', 'string', 'max:100'],
            'kontak_darurat_hp' => ['required', 'regex:/^[0-9]{8,20}$/'],
            'alamat_asal' => ['required', 'string'],
            'buat_akun' => ['boolean'],
            'username' => ['nullable', 'required_if:buat_akun,true', 'string', 'max:50', 'unique:mariadb.akun_pengguna,username'],
            'password' => ['nullable', 'required_if:buat_akun,true', 'string', 'min:6'],
        ], [
            'nik.digits' => 'NIK harus tepat 16 digit angka.',
            'no_hp.regex' => 'Nomor HP wajib berupa angka (8-20 digit).',
            'kontak_darurat_hp.regex' => 'Nomor HP kontak darurat wajib berupa angka (8-20 digit).',
            'password.min' => 'Kata sandi minimal 6 karakter.',
        ]);

        DB::connection('mariadb')->transaction(function () use ($validated) {
            $akunId = null;

            if (! empty($validated['buat_akun'])) {
                $emailAkun = $validated['email'] ?: "{$validated['username']}@kosproperti.id";
                $akun = AkunPengguna::create([
                    'nama_lengkap' => $validated['nama_lengkap'],
                    'username' => $validated['username'],
                    'email' => $emailAkun,
                    'password_hash' => Hash::make($validated['password']),
                    'peran' => 'PENYEWA',
                    'status_aktif' => 1,
                ]);
                $akunId = $akun->akun_id;
            }

            Penyewa::create([
                'akun_id' => $akunId,
                'nik' => $validated['nik'],
                'nama_lengkap' => $validated['nama_lengkap'],
                'jenis_kelamin' => $validated['jenis_kelamin'],
                'no_hp' => $validated['no_hp'],
                'email' => $validated['email'] ?? null,
                'pekerjaan' => $validated['pekerjaan'],
                'kontak_darurat_nama' => $validated['kontak_darurat_nama'],
                'kontak_darurat_hp' => $validated['kontak_darurat_hp'],
                'alamat_asal' => $validated['alamat_asal'],
            ]);
        });

        return back()->with('success', 'Data penyewa berhasil ditambahkan.');
    }

    public function resetPassword(Request $request, int $penyewaId): RedirectResponse
    {
        $penyewa = Penyewa::with('akun')->findOrFail($penyewaId);

        if (! $penyewa->akun) {
            return back()->with('error', 'Penyewa ini belum memiliki akun login.');
        }

        $validated = $request->validate([
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ], [
            'password.min' => 'Kata sandi baru minimal 6 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
        ]);

        $penyewa->akun->update([
            'password_hash' => Hash::make($validated['password']),
        ]);

        return back()->with('success', "Kata sandi akun {$penyewa->akun->username} berhasil diperbarui.");
    }

    public function destroy(int $penyewaId): RedirectResponse
    {
        $penyewa = Penyewa::findOrFail($penyewaId);

        try {
            $penyewa->delete();
        } catch (QueryException) {
            return back()->with('error', 'Penyewa tidak dapat dihapus karena masih memiliki riwayat kontrak sewa.');
        }

        return back()->with('success', 'Data penyewa berhasil dihapus.');
    }
}
