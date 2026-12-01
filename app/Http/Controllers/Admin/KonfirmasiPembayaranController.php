<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PengajuanPembayaran;
use App\Services\DatabaseProcedureService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class KonfirmasiPembayaranController extends Controller
{
    public function __construct(
        private readonly DatabaseProcedureService $procedures
    ) {}

    public function index(Request $request): Response
    {
        $status = (string) $request->query('status', 'MENUNGGU_KONFIRMASI');

        $pengajuan = PengajuanPembayaran::query()
            ->with([
                'tagihan:tagihan_id,nomor_tagihan,kontrak_id',
                'tagihan.kontrak:kontrak_id,unit_id',
                'tagihan.kontrak.unit:unit_id,kode_unit',
                'akun:akun_id,nama_lengkap',
            ])
            ->when($status !== '', fn ($q) => $q->where('status_pengajuan', $status))
            ->orderByDesc('pengajuan_id')
            ->paginate(12)
            ->withQueryString();

        return Inertia::render('Admin/Tagihan/Konfirmasi', [
            'pengajuan' => $pengajuan,
            'filters' => ['status' => $status],
        ]);
    }

    public function approve(Request $request, int $pengajuanId): RedirectResponse
    {
        $kodePembayaran = 'PAY-CONF-'.now()->format('YmdHis').'-'.Str::upper(Str::random(4));

        $this->procedures->call('sp_konfirmasi_pembayaran_penyewa', [
            $pengajuanId,
            $request->user()->akun_id,
            'DIKONFIRMASI',
            null,
            $kodePembayaran,
        ]);

        return back()->with('success', "Pembayaran disahkan ({$kodePembayaran}).");
    }

    public function reject(Request $request, int $pengajuanId): RedirectResponse
    {
        $validated = $request->validate([
            'catatan_admin' => ['required', 'string', 'max:255'],
        ], [
            'catatan_admin.required' => 'Alasan penolakan wajib diisi.',
        ]);

        $this->procedures->call('sp_konfirmasi_pembayaran_penyewa', [
            $pengajuanId,
            $request->user()->akun_id,
            'DITOLAK',
            $validated['catatan_admin'],
            null,
        ]);

        return back()->with('success', 'Pengajuan pembayaran ditolak.');
    }

    public function bukti(int $pengajuanId): BinaryFileResponse
    {
        $pengajuan = PengajuanPembayaran::findOrFail($pengajuanId);
        abort_unless(Storage::disk('local')->exists($pengajuan->bukti_path), 404);

        return response()->file(Storage::disk('local')->path($pengajuan->bukti_path));
    }
}
