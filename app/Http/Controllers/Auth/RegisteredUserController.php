<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\AkunPengguna;
use App\Models\Penyewa;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class RegisteredUserController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('Auth/Register');
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nama_lengkap' => ['required', 'string', 'max:120'],
            'username' => ['required', 'string', 'max:50', 'alpha_dash', 'unique:mariadb.akun_pengguna,username'],
            'email' => ['required', 'email', 'max:120', 'unique:mariadb.akun_pengguna,email'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
            'nik' => ['required', 'digits:16', 'unique:mariadb.penyewa,nik'],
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
            'username.unique' => 'Username sudah digunakan.',
            'email.unique' => 'Email sudah terdaftar.',
            'password.min' => 'Kata sandi minimal 6 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
        ]);

        $akun = DB::connection('mariadb')->transaction(function () use ($validated) {
            $akun = AkunPengguna::create([
                'nama_lengkap' => $validated['nama_lengkap'],
                'username' => $validated['username'],
                'email' => $validated['email'],
                'password_hash' => Hash::make($validated['password']),
                'peran' => 'PENYEWA',
                'status_aktif' => 1,
            ]);

            Penyewa::create([
                'akun_id' => $akun->akun_id,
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

            return $akun;
        });

        Auth::login($akun);
        $request->session()->regenerate();

        return redirect()->route('tenant.dashboard')->with('success', 'Registrasi akun penyewa berhasil.');
    }
}
