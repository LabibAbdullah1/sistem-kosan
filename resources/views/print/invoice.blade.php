<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Invoice {{ $tagihan->nomor_tagihan }}</title>
    <style>
        * { box-sizing: border-box; }
        body {
            font-family: system-ui, -apple-system, sans-serif;
            color: #000000;
            background: #ffffff;
            margin: 0;
            padding: 32px;
            line-height: 1.5;
        }
        .sheet { max-width: 780px; margin: 0 auto; border: 1px solid #e4e4e7; padding: 32px; border-radius: 5px; }
        .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; }
        .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; }
        .muted { color: #52525b; font-size: 13px; }
        h1 { margin: 0 0 4px 0; font-size: 24px; font-weight: 600; }
        table { width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 14px; }
        th, td { padding: 10px 8px; border-bottom: 1px solid #e4e4e7; text-align: left; }
        th { font-size: 12px; color: #52525b; font-weight: 600; }
        .right { text-align: right; }
        .total-row td { font-weight: 600; border-top: 2px solid #000000; }
        .badge { display: inline-block; border: 1px solid #e4e4e7; border-radius: 5px; padding: 2px 8px; font-size: 12px; }
        .print-actions { max-width: 780px; margin: 0 auto 16px auto; display: flex; justify-content: flex-end; gap: 8px; }
        .btn { padding: 10px 16px; border: 1px solid #e4e4e7; border-radius: 5px; background: #8e8ea0; color: #ffffff; cursor: pointer; font-size: 14px; text-decoration: none; }
        @media print {
            body { padding: 0; }
            .sheet { border: none; padding: 0; }
            .print-actions { display: none; }
        }
    </style>
</head>
<body>
    <div class="print-actions">
        <button class="btn" onclick="window.print()">Cetak Dokumen</button>
    </div>

    <div class="sheet">
        <div class="row" style="border-bottom: 1px solid #e4e4e7; padding-bottom: 16px;">
            <div>
                <h1>Invoice Tagihan Kos</h1>
                <div class="muted">{{ $tagihan->kontrak->unit->pemilik->nama_pemilik ?? 'Pengelola Properti' }}</div>
            </div>
            <div class="right">
                <div class="mono" style="font-weight: 600;">{{ $tagihan->nomor_tagihan }}</div>
                <div class="muted">Periode <span class="mono">{{ $tagihan->periode_bulan }}</span></div>
                <div style="margin-top: 6px;"><span class="badge mono">{{ $tagihan->status_tagihan }}</span></div>
            </div>
        </div>

        <div class="row" style="margin-top: 20px;">
            <div>
                <div class="muted">Penyewa</div>
                <div style="font-weight: 600;">{{ $tagihan->kontrak->penyewa->nama_lengkap }}</div>
                <div class="muted mono">{{ $tagihan->kontrak->penyewa->no_hp }}</div>
            </div>
            <div class="right">
                <div class="muted">Unit & Kontrak</div>
                <div class="mono" style="font-weight: 600;">{{ $tagihan->kontrak->unit->kode_unit }} - {{ $tagihan->kontrak->unit->nama_unit }}</div>
                <div class="muted mono">{{ $tagihan->kontrak->nomor_kontrak }}</div>
            </div>
        </div>

        <div class="row" style="margin-top: 16px;">
            <div class="muted">Terbit: <span class="mono">{{ $tagihan->tanggal_terbit?->format('d/m/Y') }}</span></div>
            <div class="muted">Jatuh tempo: <span class="mono">{{ $tagihan->tanggal_jatuh_tempo?->format('d/m/Y') }}</span></div>
        </div>

        <table>
            <thead>
                <tr>
                    <th>Komponen tagihan</th>
                    <th class="right">Nominal</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>Sewa kamar (terhitung prorata kontrak)</td>
                    <td class="right mono">Rp {{ number_format($tagihan->biaya_sewa, 0, ',', '.') }}</td>
                </tr>
                <tr>
                    <td>Pemakaian listrik</td>
                    <td class="right mono">Rp {{ number_format($tagihan->biaya_listrik, 0, ',', '.') }}</td>
                </tr>
                <tr>
                    <td>Fasilitas tambahan kontrak</td>
                    <td class="right mono">Rp {{ number_format($tagihan->biaya_fasilitas, 0, ',', '.') }}</td>
                </tr>
                <tr class="total-row">
                    <td>Total tagihan</td>
                    <td class="right mono">Rp {{ number_format($tagihan->total_tagihan, 0, ',', '.') }}</td>
                </tr>
                <tr>
                    <td>Total terbayar</td>
                    <td class="right mono">Rp {{ number_format($tagihan->total_terbayar, 0, ',', '.') }}</td>
                </tr>
                <tr>
                    <td><strong>Sisa tagihan</strong></td>
                    <td class="right mono"><strong>Rp {{ number_format($tagihan->sisa_tagihan, 0, ',', '.') }}</strong></td>
                </tr>
            </tbody>
        </table>

        @if($tagihan->pembayaran->isNotEmpty())
            <h2 style="margin-top: 28px; font-size: 15px; font-weight: 600;">Riwayat pembayaran</h2>
            <table>
                <thead>
                    <tr>
                        <th>Kode</th>
                        <th>Tanggal</th>
                        <th>Metode</th>
                        <th class="right">Jumlah</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($tagihan->pembayaran as $bayar)
                        <tr>
                            <td class="mono">{{ $bayar->kode_pembayaran }}</td>
                            <td class="mono">{{ $bayar->tanggal_bayar?->format('d/m/Y H:i') }}</td>
                            <td class="mono">{{ $bayar->metode_bayar }}</td>
                            <td class="right mono">Rp {{ number_format($bayar->jumlah_bayar, 0, ',', '.') }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @endif
    </div>
</body>
</html>
