<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\PengajuanPembayaran;
use App\Models\TagihanBulanan;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class TenantPembayaranController extends Controller
{
    public function index(Request $request): Response
    {
        $akunId = $request->user()->akun_id;

        $tagihan = DB::connection('mariadb_laporan')
            ->table('vw_portal_tagihan_penyewa')
            ->where('penyewa_akun_id', $akunId)
            ->whereNotNull('tagihan_id')
            ->orderByDesc('periode_bulan')
            ->paginate(10)
            ->withQueryString();

        $pengajuan = PengajuanPembayaran::with('tagihan:tagihan_id,nomor_tagihan')
            ->where('akun_id', $akunId)
            ->orderByDesc('pengajuan_id')
            ->limit(15)
            ->get();

        return Inertia::render('Tenant/Tagihan', [
            'tagihan' => $tagihan,
            'pengajuan' => $pengajuan,
        ]);
    }

    public function store(Request $request, int $tagihanId): RedirectResponse
    {
        $validated = $request->validate([
            'jumlah_bayar' => ['required', 'numeric', 'gt:0'],
            'metode_bayar' => ['required', 'in:TRANSFER_BANK,QRIS,VIRTUAL_ACCOUNT'],
            'referensi_bukti' => ['nullable', 'string', 'max:100'],
            'bukti_gambar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [
            'bukti_gambar.required' => 'Foto atau tangkapan layar bukti pembayaran wajib diunggah.',
            'bukti_gambar.image' => 'File bukti pembayaran harus berupa gambar (JPG, PNG, atau WEBP).',
        ]);

        $user = $request->user();

        $row = DB::connection('mariadb_laporan')
            ->table('vw_portal_tagihan_penyewa')
            ->where('penyewa_akun_id', $user->akun_id)
            ->where('tagihan_id', $tagihanId)
            ->first();

        if (! $row) {
            throw ValidationException::withMessages([
                'database' => 'AKSES DITOLAK: Tagihan tidak terdaftar pada akun Anda.',
            ]);
        }

        if ($row->status_tagihan === 'LUNAS' || (float) $row->sisa_tagihan <= 0) {
            throw ValidationException::withMessages([
                'database' => 'GAGAL: Tagihan sudah berstatus LUNAS.',
            ]);
        }

        if ((float) $validated['jumlah_bayar'] > (float) $row->sisa_tagihan) {
            throw ValidationException::withMessages([
                'jumlah_bayar' => 'Nominal pembayaran melebihi sisa tagihan yang belum dibayar.',
            ]);
        }

        $path = $request->file('bukti_gambar')->store('bukti-pembayaran', 'local');
        $referensi = trim((string) ($validated['referensi_bukti'] ?? ''));

        DB::connection('mariadb')->transaction(function () use ($tagihanId, $user, $validated, $referensi, $path) {
            // Lock tagihan row to prevent duplicate concurrent submissions for the same bill.
            DB::connection('mariadb')
                ->table('tagihan_bulanan')
                ->where('tagihan_id', $tagihanId)
                ->lockForUpdate()
                ->first();

            $hasPending = PengajuanPembayaran::where('tagihan_id', $tagihanId)
                ->where('akun_id', $user->akun_id)
                ->where('status_pengajuan', 'MENUNGGU_KONFIRMASI')
                ->exists();

            if ($hasPending) {
                throw ValidationException::withMessages([
                    'database' => 'GAGAL: Tagihan ini masih memiliki bukti pembayaran yang menunggu konfirmasi admin.',
                ]);
            }

            if ($referensi !== '') {
                $dupRef = PengajuanPembayaran::where('referensi_bukti', $referensi)
                    ->whereIn('status_pengajuan', ['MENUNGGU_KONFIRMASI', 'DIKONFIRMASI'])
                    ->exists()
                    || DB::connection('mariadb')
                        ->table('pembayaran_tagihan')
                        ->where('referensi_bukti', $referensi)
                        ->exists();

                if ($dupRef) {
                    throw ValidationException::withMessages([
                        'referensi_bukti' => 'Kode/referensi bukti pembayaran ini sudah pernah digunakan.',
                    ]);
                }
            }

            $kodePengajuan = 'SUB-'.now()->format('YmdHis').'-'.Str::upper(Str::random(4));

            PengajuanPembayaran::create([
                'kode_pengajuan' => $kodePengajuan,
                'tagihan_id' => $tagihanId,
                'akun_id' => $user->akun_id,
                'jumlah_bayar' => $validated['jumlah_bayar'],
                'metode_bayar' => $validated['metode_bayar'],
                'referensi_bukti' => $referensi !== '' ? $referensi : null,
                'bukti_path' => $path,
                'status_pengajuan' => 'MENUNGGU_KONFIRMASI',
            ]);
        });

        return back()->with('success', 'Bukti pembayaran dikirim. Menunggu konfirmasi admin agar dinyatakan sah.');
    }

    public function bukti(Request $request, int $pengajuanId): BinaryFileResponse
    {
        $pengajuan = PengajuanPembayaran::where('pengajuan_id', $pengajuanId)
            ->where('akun_id', $request->user()->akun_id)
            ->firstOrFail();

        abort_unless(Storage::disk('local')->exists($pengajuan->bukti_path), 404);

        return response()->file(Storage::disk('local')->path($pengajuan->bukti_path));
    }

    public function print(Request $request, int $tagihanId): View
    {
        $owns = DB::connection('mariadb_laporan')
            ->table('vw_portal_tagihan_penyewa')
            ->where('penyewa_akun_id', $request->user()->akun_id)
            ->where('tagihan_id', $tagihanId)
            ->exists();

        if (! $owns) {
            abort(403, 'Tagihan tidak terdaftar pada akun Anda.');
        }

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
