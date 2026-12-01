<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class LaporanController extends Controller
{
    public function okupansi(Request $request): Response
    {
        $gedung = trim((string) $request->query('gedung', ''));

        $rows = DB::connection('mariadb_laporan')
            ->table('vw_okupansi_properti')
            ->when($gedung !== '', fn ($q) => $q->where('nama_gedung', 'like', "%{$gedung}%"))
            ->orderBy('nama_gedung')
            ->orderBy('nama_lantai')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Laporan/Okupansi', [
            'rows' => $rows,
            'filters' => ['gedung' => $gedung],
        ]);
    }

    public function piutang(Request $request): Response
    {
        $kategori = (string) $request->query('kategori_umur_piutang', '');
        $search = trim((string) $request->query('search', ''));

        $rows = DB::connection('mariadb_laporan')
            ->table('vw_umur_piutang')
            ->when($kategori !== '', fn ($q) => $q->where('kategori_umur_piutang', $kategori))
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('nomor_tagihan', 'like', "%{$search}%")
                        ->orWhere('nama_penyewa', 'like', "%{$search}%")
                        ->orWhere('kode_kamar', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('hari_tunggakan')
            ->paginate(15)
            ->withQueryString();

        $ringkasan = DB::connection('mariadb_laporan')
            ->table('vw_umur_piutang')
            ->selectRaw('kategori_umur_piutang, COUNT(*) as jumlah, COALESCE(SUM(sisa_tagihan), 0) as total_sisa')
            ->groupBy('kategori_umur_piutang')
            ->get();

        return Inertia::render('Admin/Laporan/Piutang', [
            'rows' => $rows,
            'ringkasan' => $ringkasan,
            'filters' => ['kategori_umur_piutang' => $kategori, 'search' => $search],
        ]);
    }

    public function listrik(Request $request): Response
    {
        $periode = (string) $request->query('periode_bulan', '');
        $gedung = trim((string) $request->query('gedung', ''));

        $rows = DB::connection('mariadb_laporan')
            ->table('vw_pemakaian_listrik_bulanan')
            ->when($periode !== '', fn ($q) => $q->where('periode_bulan', $periode))
            ->when($gedung !== '', fn ($q) => $q->where('nama_gedung', 'like', "%{$gedung}%"))
            ->orderByDesc('periode_bulan')
            ->orderByDesc('pemakaian_kwh')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Laporan/Listrik', [
            'rows' => $rows,
            'filters' => ['periode_bulan' => $periode, 'gedung' => $gedung],
        ]);
    }

    public function penyewa(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        $rows = DB::connection('mariadb_laporan')
            ->table('vw_penyewa_terbatas')
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('nama_lengkap', 'like', "%{$search}%")
                        ->orWhere('pekerjaan', 'like', "%{$search}%");
                });
            })
            ->orderBy('nama_lengkap')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Laporan/Penyewa', [
            'rows' => $rows,
            'filters' => ['search' => $search],
        ]);
    }

    public function pendapatan(): Response
    {
        $rows = DB::connection('mariadb_laporan')
            ->table('vw_peringkat_pendapatan_properti')
            ->orderBy('peringkat_pendapatan')
            ->orderBy('nama_gedung')
            ->get();

        return Inertia::render('Admin/Laporan/Pendapatan', [
            'rows' => $rows,
        ]);
    }
}
