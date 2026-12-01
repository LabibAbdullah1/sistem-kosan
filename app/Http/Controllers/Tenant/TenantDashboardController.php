<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\KontrakSewa;
use App\Models\PengajuanSewa;
use App\Models\Penyewa;
use App\Models\UnitProperti;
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

        $kamarTersedia = ! $kontrakAktif
            ? UnitProperti::with(['parent.parent:unit_id,nama_unit', 'fasilitas:fasilitas_id,nama_fasilitas'])
                ->where('tipe_unit', 'KAMAR')
                ->where('status_unit', 'TERSEDIA')
                ->orderBy('kode_unit')
                ->get(['unit_id', 'induk_unit_id', 'kode_unit', 'nama_unit', 'harga_sewa_bulanan', 'tarif_kwh', 'luas_m2'])
            : collect();

        $pengajuanSewa = $penyewa
            ? PengajuanSewa::with('unit:unit_id,kode_unit,nama_unit,harga_sewa_bulanan')
                ->where('penyewa_id', $penyewa->penyewa_id)
                ->orderByDesc('pengajuan_sewa_id')
                ->limit(10)
                ->get()
            : collect();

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
            'kamarTersedia' => $kamarTersedia,
            'pengajuanSewa' => $pengajuanSewa,
            'tagihanTerbaru' => $tagihan->take(5)->values(),
            'totalBelumLunas' => (float) $totalBelumLunas,
        ]);
    }
}
