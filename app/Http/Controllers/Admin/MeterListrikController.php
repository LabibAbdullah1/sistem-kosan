<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PencatatanMeterListrik;
use App\Models\UnitProperti;
use App\Services\DatabaseProcedureService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MeterListrikController extends Controller
{
    public function __construct(
        private readonly DatabaseProcedureService $procedures
    ) {}

    public function index(Request $request): Response
    {
        $periode = (string) $request->query('periode_bulan', '');

        $meters = PencatatanMeterListrik::query()
            ->with(['unit:unit_id,kode_unit,nama_unit,tarif_kwh', 'pencatat:akun_id,nama_lengkap'])
            ->when($periode !== '', fn ($q) => $q->where('periode_bulan', $periode))
            ->orderByDesc('periode_bulan')
            ->orderByDesc('meter_id')
            ->paginate(15)
            ->withQueryString();

        $lastMeters = PencatatanMeterListrik::query()
            ->orderByDesc('periode_bulan')
            ->get(['unit_id', 'periode_bulan', 'meter_akhir'])
            ->unique('unit_id')
            ->mapWithKeys(fn ($m) => [$m->unit_id => [
                'periode_bulan' => $m->periode_bulan,
                'meter_akhir' => (float) $m->meter_akhir,
            ]]);

        return Inertia::render('Admin/MeterListrik/Index', [
            'meters' => $meters,
            'kamarOptions' => UnitProperti::where('tipe_unit', 'KAMAR')
                ->orderBy('kode_unit')
                ->get(['unit_id', 'kode_unit', 'nama_unit', 'tarif_kwh']),
            'lastMeters' => $lastMeters,
            'filters' => ['periode_bulan' => $periode],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'unit_id' => ['required', 'integer', 'exists:mariadb.unit_properti,unit_id'],
            'periode_bulan' => ['required', 'regex:/^\d{4}-\d{2}$/'],
            'meter_awal' => ['required', 'numeric', 'min:0'],
            'meter_akhir' => ['required', 'numeric', 'min:0'],
            'tanggal_catat' => ['required', 'date'],
        ], [
            'periode_bulan.regex' => 'Format periode harus YYYY-MM.',
        ]);

        // Trigger trg_bi_meter_listrik_validasi rejects backward readings via SQLSTATE 45000.
        $this->procedures->runGuardedWrite(function () use ($validated, $request) {
            PencatatanMeterListrik::create([
                'unit_id' => (int) $validated['unit_id'],
                'periode_bulan' => $validated['periode_bulan'],
                'meter_awal' => $validated['meter_awal'],
                'meter_akhir' => $validated['meter_akhir'],
                'tanggal_catat' => $validated['tanggal_catat'],
                'dicatat_oleh' => $request->user()->akun_id,
            ]);
        });

        return back()->with('success', 'Pencatatan meter listrik berhasil disimpan.');
    }
}
