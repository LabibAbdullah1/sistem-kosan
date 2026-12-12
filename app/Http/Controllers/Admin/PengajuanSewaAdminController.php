<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PengajuanSewa;
use App\Services\DatabaseProcedureService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PengajuanSewaAdminController extends Controller
{
    public function __construct(
        private readonly DatabaseProcedureService $procedures
    ) {}

    public function index(Request $request): Response
    {
        $status = (string) $request->query('status', 'MENUNGGU_KONFIRMASI');

        $pengajuan = PengajuanSewa::query()
            ->with([
                'unit:unit_id,kode_unit,nama_unit,harga_sewa_bulanan,status_unit',
                'penyewa:penyewa_id,nama_lengkap,nik,no_hp',
            ])
            ->when($status !== '', fn ($q) => $q->where('status_pengajuan', $status))
            ->orderByDesc('pengajuan_sewa_id')
            ->paginate(12)
            ->withQueryString();

        return Inertia::render('Admin/Pemesanan/Index', [
            'pengajuan' => $pengajuan,
            'filters' => ['status' => $status],
        ]);
    }

    public function approve(Request $request, int $pengajuanSewaId): RedirectResponse
    {
        $validated = $request->validate([
            'nomor_kontrak' => ['required', 'string', 'max:35'],
            'harga_sewa_disepakati' => ['required', 'numeric', 'gt:0'],
            'jumlah_deposit' => ['required', 'numeric', 'min:0'],
            'catatan_admin' => ['nullable', 'string', 'max:255'],
        ]);

        $this->procedures->call('sp_konfirmasi_pengajuan_sewa', [
            $pengajuanSewaId,
            $request->user()->akun_id,
            'DISETUJUI',
            $validated['nomor_kontrak'],
            $validated['harga_sewa_disepakati'],
            $validated['jumlah_deposit'],
            $validated['catatan_admin'] ?? null,
        ]);

        return back()->with('success', "Pengajuan disetujui dan kontrak {$validated['nomor_kontrak']} diterbitkan.");
    }

    public function reject(Request $request, int $pengajuanSewaId): RedirectResponse
    {
        $validated = $request->validate([
            'catatan_admin' => ['required', 'string', 'max:255'],
        ], [
            'catatan_admin.required' => 'Alasan penolakan wajib diisi.',
        ]);

        $this->procedures->call('sp_konfirmasi_pengajuan_sewa', [
            $pengajuanSewaId,
            $request->user()->akun_id,
            'DITOLAK',
            null,
            0,
            0,
            $validated['catatan_admin'],
        ]);

        return back()->with('success', 'Pengajuan pemesanan kamar ditolak.');
    }

    public function bukti(int $pengajuanSewaId): BinaryFileResponse
    {
        $pengajuan = PengajuanSewa::findOrFail($pengajuanSewaId);
        abort_unless($pengajuan->bukti_bayar_path && Storage::disk('local')->exists($pengajuan->bukti_bayar_path), 404);

        return response()->file(Storage::disk('local')->path($pengajuan->bukti_bayar_path));
    }
}
