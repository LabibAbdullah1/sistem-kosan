<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AkunPengguna;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class OperatorController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        $operators = AkunPengguna::query()
            ->where('peran', 'OPERATOR')
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('nama_lengkap', 'like', "%{$search}%")
                        ->orWhere('username', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('akun_id')
            ->paginate(12)
            ->withQueryString();

        return Inertia::render('Admin/Operator/Index', [
            'operators' => $operators,
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nama_lengkap' => ['required', 'string', 'max:100'],
            'username' => ['required', 'string', 'max:50', 'alpha_dash', 'unique:mariadb.akun_pengguna,username'],
            'email' => ['required', 'email', 'max:120', 'unique:mariadb.akun_pengguna,email'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ], [
            'username.unique' => 'Username sudah digunakan.',
            'email.unique' => 'Email sudah terdaftar.',
            'password.min' => 'Kata sandi minimal 6 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
        ]);

        AkunPengguna::create([
            'nama_lengkap' => $validated['nama_lengkap'],
            'username' => $validated['username'],
            'email' => $validated['email'],
            'password_hash' => Hash::make($validated['password']),
            'peran' => 'OPERATOR',
            'status_aktif' => 1,
        ]);

        return back()->with('success', "Akun operator {$validated['username']} berhasil ditambahkan.");
    }

    public function update(Request $request, int $akunId): RedirectResponse
    {
        $operator = AkunPengguna::where('peran', 'OPERATOR')->findOrFail($akunId);

        $validated = $request->validate([
            'nama_lengkap' => ['required', 'string', 'max:100'],
            'username' => ['required', 'string', 'max:50', 'alpha_dash', "unique:mariadb.akun_pengguna,username,{$akunId},akun_id"],
            'email' => ['required', 'email', 'max:120', "unique:mariadb.akun_pengguna,email,{$akunId},akun_id"],
            'status_aktif' => ['boolean'],
            'password' => ['nullable', 'string', 'min:6', 'confirmed'],
        ], [
            'username.unique' => 'Username sudah digunakan.',
            'email.unique' => 'Email sudah terdaftar.',
            'password.min' => 'Kata sandi baru minimal 6 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi tidak cocok.',
        ]);

        $payload = [
            'nama_lengkap' => $validated['nama_lengkap'],
            'username' => $validated['username'],
            'email' => $validated['email'],
            'status_aktif' => ($validated['status_aktif'] ?? $operator->status_aktif) ? 1 : 0,
        ];

        if (! empty($validated['password'])) {
            $payload['password_hash'] = Hash::make($validated['password']);
        }

        $operator->update($payload);

        return back()->with('success', "Akun operator {$operator->username} berhasil diperbarui.");
    }

    public function toggleStatus(int $akunId): RedirectResponse
    {
        $operator = AkunPengguna::where('peran', 'OPERATOR')->findOrFail($akunId);

        $operator->update([
            'status_aktif' => $operator->status_aktif ? 0 : 1,
        ]);

        return back()->with('success', "Status akun {$operator->username} diperbarui.");
    }

    public function destroy(int $akunId): RedirectResponse
    {
        $operator = AkunPengguna::where('peran', 'OPERATOR')->findOrFail($akunId);

        try {
            $operator->delete();
        } catch (QueryException) {
            return back()->with('error', 'Akun operator tidak dapat dihapus karena memiliki riwayat kontrak, meter listrik, atau pembayaran. Nonaktifkan statusnya saja.');
        }

        return back()->with('success', "Akun operator {$operator->username} berhasil dihapus.");
    }
}
