<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\KontrakSewa;
use App\Models\MasterFasilitas;
use App\Models\Penyewa;
use App\Models\UnitProperti;
use App\Services\DatabaseProcedureService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class KontrakSewaController extends Controller
{
    public function __construct(
        private readonly DatabaseProcedureService $procedures
    ) {}

    public function index(Request $request): Response
    {
        $status = (string) $request->query('status_kontrak', '');
        $search = trim((string) $request->query('search', ''));

        $kontrak = KontrakSewa::query()
            ->with([
                'unit:unit_id,kode_unit,nama_unit,tipe_unit',
                'penyewa:penyewa_id,nama_lengkap,no_hp',
                'deposit:deposit_id,kontrak_id,jumlah_deposit,status_deposit',
                'fasilitas:fasilitas_id,nama_fasilitas',
            ])
            ->when($status !== '', fn ($q) => $q->where('status_kontrak', $status))
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('nomor_kontrak', 'like', "%{$search}%")
                        ->orWhereHas('penyewa', fn ($p) => $p->where('nama_lengkap', 'like', "%{$search}%"))
                        ->orWhereHas('unit', fn ($u) => $u->where('kode_unit', 'like', "%{$search}%"));
                });
            })
            ->orderByDesc('kontrak_id')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Admin/Kontrak/Index', [
            'kontrak' => $kontrak,
            'kamarOptions' => UnitProperti::orderBy('kode_unit')
                ->get(['unit_id', 'kode_unit', 'nama_unit', 'tipe_unit', 'harga_sewa_bulanan', 'status_unit']),
            'penyewaOptions' => Penyewa::orderBy('nama_lengkap')->get(['penyewa_id', 'nama_lengkap', 'nik']),
            'fasilitasOptions' => MasterFasilitas::where('status_tersedia', 1)
                ->orderBy('nama_fasilitas')
                ->get(['fasilitas_id', 'nama_fasilitas', 'biaya_bulanan_default']),
            'filters' => [
                'status_kontrak' => $status,
                'search' => $search,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nomor_kontrak' => ['required', 'string', 'max:35'],
            'unit_id' => ['required', 'integer'],
            'penyewa_id' => ['required', 'integer', 'exists:mariadb.penyewa,penyewa_id'],
            'tanggal_mulai' => ['required', 'date'],
            'tanggal_selesai' => ['required', 'date', 'after:tanggal_mulai'],
            'harga_sewa_disepakati' => ['required', 'numeric', 'gt:0'],
            'jumlah_deposit' => ['required', 'numeric', 'min:0'],
            'fasilitas_ids' => ['array'],
            'fasilitas_ids.*' => ['integer', 'exists:mariadb.master_fasilitas,fasilitas_id'],
        ]);

        $this->procedures->call('sp_buat_kontrak_sewa', [
            $validated['nomor_kontrak'],
            (int) $validated['unit_id'],
            (int) $validated['penyewa_id'],
            $request->user()->akun_id,
            $validated['tanggal_mulai'],
            $validated['tanggal_selesai'],
            $validated['harga_sewa_disepakati'],
            $validated['jumlah_deposit'],
        ]);

        if (! empty($validated['fasilitas_ids'])) {
            $kontrak = KontrakSewa::where('nomor_kontrak', $validated['nomor_kontrak'])->first();
            if ($kontrak) {
                $fasilitasList = MasterFasilitas::whereIn('fasilitas_id', $validated['fasilitas_ids'])->get();
                foreach ($fasilitasList as $fas) {
                    DB::connection('mariadb')->table('kontrak_fasilitas')->insertOrIgnore([
                        'kontrak_id' => $kontrak->kontrak_id,
                        'fasilitas_id' => $fas->fasilitas_id,
                        'biaya_bulanan_disepakati' => $fas->biaya_bulanan_default,
                        'status_aktif' => 1,
                    ]);
                }
            }
        }

        return back()->with('success', "Kontrak {$validated['nomor_kontrak']} berhasil dibuat.");
    }

    public function updateStatus(Request $request, int $kontrakId): RedirectResponse
    {
        $validated = $request->validate([
            'status_kontrak' => ['required', 'in:SELESAI,DIBATALKAN'],
        ]);

        $kontrak = KontrakSewa::findOrFail($kontrakId);

        DB::connection('mariadb')->transaction(function () use ($kontrak, $validated) {
            $kontrak->update(['status_kontrak' => $validated['status_kontrak']]);
            UnitProperti::where('unit_id', $kontrak->unit_id)->update(['status_unit' => 'TERSEDIA']);
        });

        return back()->with('success', "Status kontrak {$kontrak->nomor_kontrak} diperbarui menjadi {$validated['status_kontrak']}.");
    }
}
