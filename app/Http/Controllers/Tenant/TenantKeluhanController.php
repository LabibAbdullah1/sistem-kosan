<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\KeluhanPenyewa;
use App\Models\KontrakSewa;
use App\Models\Penyewa;
use App\Services\DatabaseProcedureService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class TenantKeluhanController extends Controller
{
    public function __construct(
        private readonly DatabaseProcedureService $procedures
    ) {}

    public function index(Request $request): Response
    {
        $akunId = $request->user()->akun_id;
        $penyewa = Penyewa::where('akun_id', $akunId)->first();

        $kontrakOptions = $penyewa
            ? KontrakSewa::with('unit:unit_id,kode_unit,nama_unit')
                ->where('penyewa_id', $penyewa->penyewa_id)
                ->orderByDesc('kontrak_id')
                ->get(['kontrak_id', 'nomor_kontrak', 'unit_id', 'status_kontrak'])
            : collect();

        $keluhan = $penyewa
            ? KeluhanPenyewa::with(['kontrak.unit:unit_id,kode_unit,nama_unit'])
                ->whereIn('kontrak_id', $kontrakOptions->pluck('kontrak_id'))
                ->orderByDesc('keluhan_id')
                ->paginate(10)
            : KeluhanPenyewa::whereRaw('1 = 0')->paginate(10);

        return Inertia::render('Tenant/Keluhan', [
            'keluhan' => $keluhan,
            'kontrakOptions' => $kontrakOptions,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'kontrak_id' => ['required', 'integer'],
            'kategori_keluhan' => ['required', 'in:LISTRIK_AIR,AC_ELEKTRONIK,FURNITUR_BANGUNAN,KEBERSIHAN_KEAMANAN,LAINNYA'],
            'judul_keluhan' => ['required', 'string', 'max:150'],
            'deskripsi_keluhan' => ['required', 'string'],
            'prioritas' => ['required', 'in:RENDAH,SEDANG,TINGGI'],
        ]);

        $kodeTiket = 'TKT-'.now()->format('Ymd').'-'.Str::upper(Str::random(4));

        $this->procedures->call('sp_penyewa_ajukan_keluhan', [
            $request->user()->akun_id,
            $kodeTiket,
            (int) $validated['kontrak_id'],
            $validated['kategori_keluhan'],
            $validated['judul_keluhan'],
            $validated['deskripsi_keluhan'],
            $validated['prioritas'],
        ]);

        return back()->with('success', "Tiket keluhan {$kodeTiket} berhasil diajukan.");
    }
}
