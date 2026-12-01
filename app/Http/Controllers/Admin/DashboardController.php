<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\KeluhanPenyewa;
use App\Models\KontrakSewa;
use App\Models\TagihanBulanan;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(): Response
    {
        $okupansi = DB::connection('mariadb_laporan')
            ->table('vw_okupansi_properti')
            ->selectRaw('COALESCE(SUM(total_kamar), 0) as total_kamar, COALESCE(SUM(kamar_terisi), 0) as kamar_terisi, COALESCE(SUM(kamar_kosong), 0) as kamar_kosong, COALESCE(SUM(kamar_perbaikan), 0) as kamar_perbaikan')
            ->first();

        $piutang = DB::connection('mariadb_laporan')
            ->table('vw_umur_piutang')
            ->selectRaw('COUNT(*) as jumlah_tagihan, COALESCE(SUM(sisa_tagihan), 0) as total_piutang')
            ->first();

        $kontrakAktif = KontrakSewa::where('status_kontrak', 'AKTIF')->count();
        $keluhanTerbuka = KeluhanPenyewa::whereIn('status_keluhan', ['DIAJUKAN', 'DIPROSES'])->count();

        $tagihanTerbaru = TagihanBulanan::with([
            'kontrak:kontrak_id,unit_id,penyewa_id',
            'kontrak.unit:unit_id,kode_unit',
            'kontrak.penyewa:penyewa_id,nama_lengkap',
        ])
            ->orderByDesc('tagihan_id')
            ->limit(6)
            ->get(['tagihan_id', 'nomor_tagihan', 'kontrak_id', 'periode_bulan', 'sisa_tagihan', 'total_tagihan', 'status_tagihan']);

        return Inertia::render('Admin/Dashboard', [
            'okupansi' => $okupansi,
            'piutang' => $piutang,
            'kontrakAktif' => $kontrakAktif,
            'keluhanTerbuka' => $keluhanTerbuka,
            'tagihanTerbaru' => $tagihanTerbaru,
        ]);
    }
}
