<?php

namespace App\Http\Controllers;

use App\Models\UnitProperti;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class LandingController extends Controller
{
    public function index(Request $request): Response
    {
        $gedungCount = UnitProperti::where('tipe_unit', 'GEDUNG')->count();
        $kamarTersediaCount = UnitProperti::where('tipe_unit', 'KAMAR')
            ->where('status_unit', 'TERSEDIA')
            ->count();

        $kamarUnggulan = UnitProperti::query()
            ->with(['parent.parent:unit_id,nama_unit,alamat_lengkap', 'fasilitas:fasilitas_id,nama_fasilitas'])
            ->where('tipe_unit', 'KAMAR')
            ->whereIn('status_unit', ['TERSEDIA', 'TERISI'])
            ->orderByRaw("FIELD(status_unit, 'TERSEDIA', 'TERISI')")
            ->orderBy('harga_sewa_bulanan')
            ->limit(6)
            ->get([
                'unit_id',
                'induk_unit_id',
                'kode_unit',
                'nama_unit',
                'harga_sewa_bulanan',
                'tarif_kwh',
                'luas_m2',
                'status_unit',
            ]);

        $okupansiRingkas = DB::connection('mariadb_laporan')
            ->table('vw_okupansi_properti')
            ->selectRaw('COALESCE(SUM(total_kamar), 0) as total_kamar, COALESCE(SUM(kamar_terisi), 0) as kamar_terisi')
            ->first();

        return Inertia::render('Landing/Home', [
            'statistik' => [
                'total_gedung' => $gedungCount,
                'kamar_tersedia' => $kamarTersediaCount,
                'total_kamar' => (int) ($okupansiRingkas->total_kamar ?? 0),
                'kamar_terisi' => (int) ($okupansiRingkas->kamar_terisi ?? 0),
            ],
            'kamarUnggulan' => $kamarUnggulan,
            'dashboardUrl' => $request->user()?->homeRoute(),
        ]);
    }
}
