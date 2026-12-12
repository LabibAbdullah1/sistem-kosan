<?php

namespace App\Http\Controllers\Owner;

use App\Http\Controllers\Controller;
use App\Models\PemilikProperti;
use App\Models\UnitProperti;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class OwnerPortalController extends Controller
{
    public function dashboard(Request $request): Response
    {
        $akunId = $request->user()->akun_id;
        $search = trim((string) $request->query('search', ''));

        $pemilik = PemilikProperti::where('akun_id', $akunId)->first();
        $gedungIds = $pemilik
            ? UnitProperti::where('pemilik_id', $pemilik->pemilik_id)
                ->where('tipe_unit', 'GEDUNG')
                ->pluck('unit_id')
            : collect();

        $penghuni = DB::connection('mariadb_laporan')
            ->table('vw_penyewa_per_pemilik')
            ->where('pemilik_akun_id', $akunId)
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('nama_penyewa', 'like', "%{$search}%")
                        ->orWhere('kode_kamar', 'like', "%{$search}%")
                        ->orWhere('nomor_kontrak', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('status_kontrak')
            ->orderBy('kode_kamar')
            ->paginate(12)
            ->withQueryString();

        $ringkasan = DB::connection('mariadb_laporan')
            ->table('vw_penyewa_per_pemilik')
            ->where('pemilik_akun_id', $akunId)
            ->selectRaw("COUNT(*) as total_kontrak, SUM(CASE WHEN status_kontrak = 'AKTIF' THEN 1 ELSE 0 END) as kontrak_aktif")
            ->first();

        $okupansi = $gedungIds->isNotEmpty()
            ? DB::connection('mariadb_laporan')
                ->table('vw_okupansi_properti')
                ->whereIn('gedung_id', $gedungIds)
                ->orderBy('nama_gedung')
                ->orderBy('nama_lantai')
                ->get()
            : collect();

        $pendapatan = $gedungIds->isNotEmpty()
            ? DB::connection('mariadb_laporan')
                ->table('vw_peringkat_pendapatan_properti')
                ->whereIn('gedung_id', $gedungIds)
                ->orderBy('nama_gedung')
                ->get()
            : collect();

        return Inertia::render('Owner/Dashboard', [
            'pemilik' => $pemilik,
            'penghuni' => $penghuni,
            'ringkasan' => $ringkasan,
            'okupansi' => $okupansi,
            'pendapatan' => $pendapatan,
            'filters' => ['search' => $search],
        ]);
    }
}
