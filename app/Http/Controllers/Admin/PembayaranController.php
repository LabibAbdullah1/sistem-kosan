<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\DatabaseProcedureService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PembayaranController extends Controller
{
    public function __construct(
        private readonly DatabaseProcedureService $procedures
    ) {}

    public function store(Request $request, int $tagihanId): RedirectResponse
    {
        $validated = $request->validate([
            'jumlah_bayar' => ['required', 'numeric', 'gt:0'],
            'metode_bayar' => ['required', 'in:TRANSFER_BANK,QRIS,TUNAI,VIRTUAL_ACCOUNT'],
            'referensi_bukti' => ['nullable', 'string', 'max:100'],
        ]);

        $kodePembayaran = 'PAY-OPR-'.now()->format('YmdHis').'-'.Str::upper(Str::random(4));

        $this->procedures->call('sp_bayar_tagihan_cicilan', [
            $kodePembayaran,
            $tagihanId,
            $validated['jumlah_bayar'],
            $validated['metode_bayar'],
            $validated['referensi_bukti'] ?? null,
            $request->user()->akun_id,
        ]);

        return back()->with('success', "Pembayaran {$kodePembayaran} berhasil dicatat.");
    }
}
