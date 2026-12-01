<?php

namespace App\Http\Controllers\Owner;

use App\Http\Controllers\Controller;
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

        return Inertia::render('Owner/Dashboard', [
            'penghuni' => $penghuni,
            'ringkasan' => $ringkasan,
            'filters' => ['search' => $search],
        ]);
    }
}
