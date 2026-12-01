<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\TagihanBulanan;
use App\Services\DatabaseProcedureService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;

class TagihanController extends Controller
{
    public function __construct(
        private readonly DatabaseProcedureService $procedures
    ) {}

    public function index(Request $request): Response
    {
        $periode = (string) $request->query('periode_bulan', '');
        $status = (string) $request->query('status_tagihan', '');
        $search = trim((string) $request->query('search', ''));

        $tagihan = TagihanBulanan::query()
            ->with([
                'kontrak:kontrak_id,nomor_kontrak,unit_id,penyewa_id',
                'kontrak.unit:unit_id,kode_unit,nama_unit',
                'kontrak.penyewa:penyewa_id,nama_lengkap',
            ])
            ->when($periode !== '', fn ($q) => $q->where('periode_bulan', $periode))
            ->when($status !== '', fn ($q) => $q->where('status_tagihan', $status))
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('nomor_tagihan', 'like', "%{$search}%")
                        ->orWhereHas('kontrak.penyewa', fn ($p) => $p->where('nama_lengkap', 'like', "%{$search}%"));
                });
            })
            ->orderByDesc('periode_bulan')
            ->orderByDesc('tagihan_id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Tagihan/Index', [
            'tagihan' => $tagihan,
            'filters' => [
                'periode_bulan' => $periode,
                'status_tagihan' => $status,
                'search' => $search,
            ],
        ]);
    }

    public function generate(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'periode_bulan' => ['required', 'regex:/^\d{4}-\d{2}$/'],
        ], [
            'periode_bulan.regex' => 'Format periode harus YYYY-MM.',
        ]);

        $this->procedures->call('sp_generate_tagihan_bulanan', [
            $validated['periode_bulan'],
            $request->user()->akun_id,
        ]);

        return back()->with('success', "Proses generate tagihan periode {$validated['periode_bulan']} selesai.");
    }

    public function show(int $tagihanId): Response
    {
        $tagihan = TagihanBulanan::with([
            'kontrak.unit.pemilik',
            'kontrak.penyewa',
            'kontrak.fasilitas',
            'pembayaran.penginput:akun_id,nama_lengkap',
        ])->findOrFail($tagihanId);

        return Inertia::render('Admin/Tagihan/Show', [
            'tagihan' => $tagihan,
        ]);
    }

    public function print(int $tagihanId): View
    {
        $tagihan = TagihanBulanan::with([
            'kontrak.unit.pemilik',
            'kontrak.penyewa',
            'kontrak.fasilitas',
            'pembayaran',
        ])->findOrFail($tagihanId);

        return view('print.invoice', [
            'tagihan' => $tagihan,
        ]);
    }
}
