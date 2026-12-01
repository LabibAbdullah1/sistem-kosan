<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\KontrakSewa;
use App\Models\Penyewa;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class TenantDashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $akunId = $request->user()->akun_id;
        $penyewa = Penyewa::where('akun_id', $akunId)->first();

        $kontrakAktif = $penyewa
            ? KontrakSewa::with(['unit.parent.parent', 'deposit', 'fasilitas'])
                ->where('penyewa_id', $penyewa->penyewa_id)
                ->where('status_kontrak', 'AKTIF')
                ->first()
            : null;

        $tagihan = DB::connection('mariadb_laporan')
            ->table('vw_portal_tagihan_penyewa')
            ->where('penyewa_akun_id', $akunId)
            ->whereNotNull('tagihan_id')
            ->orderByDesc('periode_bulan')
            ->get();

        $totalBelumLunas = $tagihan
            ->whereIn('status_tagihan', ['BELUM', 'SEBAGIAN'])
            ->sum('sisa_tagihan');

        return Inertia::render('Tenant/Dashboard', [
            'penyewa' => $penyewa,
            'kontrakAktif' => $kontrakAktif,
            'tagihanTerbaru' => $tagihan->take(5)->values(),
            'totalBelumLunas' => (float) $totalBelumLunas,
        ]);
    }
}
