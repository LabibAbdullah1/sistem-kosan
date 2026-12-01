<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Penyewa;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class TenantProfileController extends Controller
{
    public function edit(Request $request): Response
    {
        $user = $request->user();
        $penyewa = Penyewa::where('akun_id', $user->akun_id)->firstOrFail();

        return Inertia::render('Tenant/Pengaturan', [
            'akun' => [
                'akun_id' => $user->akun_id,
                'username' => $user->username,
                'email' => $user->email,
                'nama_lengkap' => $user->nama_lengkap,
            ],
            'penyewa' => $penyewa,
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $user = $request->user();
        $penyewa = Penyewa::where('akun_id', $user->akun_id)->firstOrFail();

        $validated = $request->validate([
            'nama_lengkap' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:120', "unique:mariadb.akun_pengguna,email,{$user->akun_id},akun_id"],
            'nik' => ['required', 'digits:16', "unique:mariadb.penyewa,nik,{$penyewa->penyewa_id},penyewa_id"],
            'jenis_kelamin' => ['required', 'in:L,P'],
            'no_hp' => ['required', 'regex:/^[0-9]{8,20}$/'],
            'pekerjaan' => ['required', 'string', 'max:80'],
            'kontak_darurat_nama' => ['required', 'string', 'max:100'],
            'kontak_darurat_hp' => ['required', 'regex:/^[0-9]{8,20}$/'],
            'alamat_asal' => ['required', 'string'],
        ], [
            'nik.digits' => 'NIK harus tepat 16 digit angka.',
            'nik.unique' => 'NIK sudah terdaftar.',
            'no_hp.regex' => 'Nomor HP wajib berupa angka (8-20 digit).',
            'kontak_darurat_hp.regex' => 'Nomor HP kontak darurat wajib berupa angka (8-20 digit).',
            'email.unique' => 'Email sudah digunakan akun lain.',
        ]);

        DB::connection('mariadb')->transaction(function () use ($user, $penyewa, $validated) {
            $user->update([
                'nama_lengkap' => $validated['nama_lengkap'],
                'email' => $validated['email'],
            ]);

            $penyewa->update([
                'nik' => $validated['nik'],
                'nama_lengkap' => $validated['nama_lengkap'],
                'jenis_kelamin' => $validated['jenis_kelamin'],
                'no_hp' => $validated['no_hp'],
                'email' => $validated['email'],
                'pekerjaan' => $validated['pekerjaan'],
                'kontak_darurat_nama' => $validated['kontak_darurat_nama'],
                'kontak_darurat_hp' => $validated['kontak_darurat_hp'],
                'alamat_asal' => $validated['alamat_asal'],
            ]);
        });

        return back()->with('success', 'Data profil penyewa berhasil diperbarui.');
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ], [
            'current_password.required' => 'Kata sandi saat ini wajib diisi.',
            'password.min' => 'Kata sandi baru minimal 6 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi baru tidak cocok.',
        ]);

        $user = $request->user();

        if (! Hash::check($validated['current_password'], $user->password_hash)) {
            throw ValidationException::withMessages([
                'current_password' => 'Kata sandi saat ini tidak sesuai.',
            ]);
        }

        $user->update([
            'password_hash' => Hash::make($validated['password']),
        ]);

        return back()->with('success', 'Kata sandi akun berhasil diperbarui.');
    }
}
