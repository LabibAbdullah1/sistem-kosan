<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AkunPengguna;
use App\Models\PemilikProperti;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class PemilikController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        $pemilik = PemilikProperti::query()
            ->with(['akun:akun_id,username,email,status_aktif'])
            ->withCount('units')
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('kode_pemilik', 'like', "%{$search}%")
                        ->orWhere('nama_pemilik', 'like', "%{$search}%")
                        ->orWhere('nik_pemilik', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('pemilik_id')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Admin/Master/Pemilik/Index', [
            'pemilik' => $pemilik,
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'kode_pemilik' => ['required', 'string', 'max:20', 'unique:mariadb.pemilik_properti,kode_pemilik'],
            'nama_pemilik' => ['required', 'string', 'max:120'],
            'nik_pemilik' => ['required', 'digits:16', 'unique:mariadb.pemilik_properti,nik_pemilik'],
            'no_telepon' => ['required', 'string', 'max:20'],
            'no_rekening' => ['required', 'string', 'max:40'],
            'nama_bank' => ['required', 'string', 'max:50'],
            'alamat_domisili' => ['required', 'string'],
            'buat_akun' => ['boolean'],
            'username' => ['nullable', 'required_if:buat_akun,true', 'string', 'max:50', 'unique:mariadb.akun_pengguna,username'],
            'email' => ['nullable', 'required_if:buat_akun,true', 'email', 'max:120', 'unique:mariadb.akun_pengguna,email'],
            'password' => ['nullable', 'required_if:buat_akun,true', 'string', 'min:6'],
        ]);

        DB::connection('mariadb')->transaction(function () use ($validated) {
            $akunId = null;

            if (! empty($validated['buat_akun'])) {
                $akun = AkunPengguna::create([
                    'nama_lengkap' => $validated['nama_pemilik'],
                    'username' => $validated['username'],
                    'email' => $validated['email'],
                    'password_hash' => Hash::make($validated['password']),
                    'peran' => 'PEMILIK',
                    'status_aktif' => 1,
                ]);
                $akunId = $akun->akun_id;
            }

            PemilikProperti::create([
                'akun_id' => $akunId,
                'kode_pemilik' => $validated['kode_pemilik'],
                'nama_pemilik' => $validated['nama_pemilik'],
                'nik_pemilik' => $validated['nik_pemilik'],
                'no_telepon' => $validated['no_telepon'],
                'no_rekening' => $validated['no_rekening'],
                'nama_bank' => $validated['nama_bank'],
                'alamat_domisili' => $validated['alamat_domisili'],
            ]);
        });

        return back()->with('success', 'Data pemilik properti berhasil ditambahkan.');
    }

    public function update(Request $request, int $pemilikId): RedirectResponse
    {
        $pemilik = PemilikProperti::findOrFail($pemilikId);

        $validated = $request->validate([
            'kode_pemilik' => ['required', 'string', 'max:20', "unique:mariadb.pemilik_properti,kode_pemilik,{$pemilikId},pemilik_id"],
            'nama_pemilik' => ['required', 'string', 'max:120'],
            'nik_pemilik' => ['required', 'digits:16', "unique:mariadb.pemilik_properti,nik_pemilik,{$pemilikId},pemilik_id"],
            'no_telepon' => ['required', 'string', 'max:20'],
            'no_rekening' => ['required', 'string', 'max:40'],
            'nama_bank' => ['required', 'string', 'max:50'],
            'alamat_domisili' => ['required', 'string'],
        ]);

        $pemilik->update($validated);

        return back()->with('success', 'Data pemilik properti berhasil diperbarui.');
    }

    public function destroy(int $pemilikId): RedirectResponse
    {
        $pemilik = PemilikProperti::findOrFail($pemilikId);

        try {
            $pemilik->delete();
        } catch (QueryException) {
            return back()->with('error', 'Pemilik tidak dapat dihapus karena masih memiliki unit properti terdaftar.');
        }

        return back()->with('success', 'Data pemilik properti berhasil dihapus.');
    }
}
