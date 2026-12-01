import { type FormEvent } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah, formatTanggal } from '@/lib/format';

interface PembayaranItem {
    pembayaran_id: number;
    kode_pembayaran: string;
    tanggal_bayar: string;
    jumlah_bayar: number;
    metode_bayar: string;
    referensi_bukti: string | null;
    penginput?: { nama_lengkap: string };
}

interface Props {
    tagihan: {
        tagihan_id: number;
        nomor_tagihan: string;
        periode_bulan: string;
        tanggal_terbit: string;
        tanggal_jatuh_tempo: string;
        biaya_sewa: number;
        biaya_listrik: number;
        biaya_fasilitas: number;
        total_tagihan: number;
        total_terbayar: number;
        sisa_tagihan: number;
        status_tagihan: string;
        kontrak: {
            nomor_kontrak: string;
            unit: { kode_unit: string; nama_unit: string };
            penyewa: { nama_lengkap: string; no_hp: string };
        };
        pembayaran: PembayaranItem[];
    };
}

export default function TagihanShow({ tagihan }: Props) {
    const form = useForm({
        jumlah_bayar: tagihan.sisa_tagihan > 0 ? String(tagihan.sisa_tagihan) : '',
        metode_bayar: 'TRANSFER_BANK',
        referensi_bukti: '',
    });

    const dbError = (form.errors as Record<string, string>).database;

    function submitBayar(e: FormEvent) {
        e.preventDefault();
        form.post(`/admin/tagihan/${tagihan.tagihan_id}/bayar`, {
            onSuccess: () => form.reset('referensi_bukti'),
        });
    }

    return (
        <AppLayout
            title={`Tagihan ${tagihan.nomor_tagihan}`}
            subtitle={`${tagihan.kontrak.penyewa.nama_lengkap} · Kamar ${tagihan.kontrak.unit.kode_unit}`}
            actions={
                <div className="flex gap-2">
                    <Link
                        href="/admin/tagihan"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-4 text-sm font-medium hover:bg-[#f4f4f6]"
                    >
                        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                        <span>Kembali</span>
                    </Link>
                    <a
                        href={`/admin/tagihan/${tagihan.tagihan_id}/cetak`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                    >
                        <Printer className="h-4 w-4" strokeWidth={1.5} />
                        <span>Cetak invoice</span>
                    </a>
                </div>
            }
        >
            <Head title={`Tagihan ${tagihan.nomor_tagihan}`} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <div>
                                <p className="font-mono-num text-xs text-[#8e8ea0]">Periode {tagihan.periode_bulan}</p>
                                <p className="text-base font-semibold">Rincian tagihan</p>
                            </div>
                            <StatusBadge status={tagihan.status_tagihan} />
                        </div>

                        <dl className="divide-y divide-[#e4e4e7] text-sm">
                            <div className="flex justify-between py-2">
                                <dt className="text-[#52525b]">Sewa kamar</dt>
                                <dd className="font-mono-num">{formatRupiah(tagihan.biaya_sewa)}</dd>
                            </div>
                            <div className="flex justify-between py-2">
                                <dt className="text-[#52525b]">Listrik</dt>
                                <dd className="font-mono-num">{formatRupiah(tagihan.biaya_listrik)}</dd>
                            </div>
                            <div className="flex justify-between py-2">
                                <dt className="text-[#52525b]">Fasilitas tambahan</dt>
                                <dd className="font-mono-num">{formatRupiah(tagihan.biaya_fasilitas)}</dd>
                            </div>
                            <div className="flex justify-between py-2 font-semibold">
                                <dt>Total tagihan</dt>
                                <dd className="font-mono-num">{formatRupiah(tagihan.total_tagihan)}</dd>
                            </div>
                            <div className="flex justify-between py-2 text-[#52525b]">
                                <dt>Total terbayar</dt>
                                <dd className="font-mono-num">{formatRupiah(tagihan.total_terbayar)}</dd>
                            </div>
                            <div className="flex justify-between py-2 font-semibold">
                                <dt>Sisa tagihan</dt>
                                <dd className="font-mono-num">{formatRupiah(tagihan.sisa_tagihan)}</dd>
                            </div>
                        </dl>
                    </div>

                    <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                        <h2 className="mb-4 text-base font-semibold">Riwayat pembayaran</h2>
                        {tagihan.pembayaran.length === 0 ? (
                            <p className="text-sm text-[#8e8ea0]">Belum ada pembayaran tercatat.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b]">
                                            <th className="px-3 py-2">Kode</th>
                                            <th className="px-3 py-2">Tanggal</th>
                                            <th className="px-3 py-2">Metode</th>
                                            <th className="px-3 py-2 text-right">Nominal</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#e4e4e7]">
                                        {tagihan.pembayaran.map((p) => (
                                            <tr key={p.pembayaran_id}>
                                                <td className="px-3 py-2 font-mono-num text-xs">{p.kode_pembayaran}</td>
                                                <td className="px-3 py-2 font-mono-num text-xs text-[#52525b]">
                                                    {formatTanggal(p.tanggal_bayar)}
                                                </td>
                                                <td className="px-3 py-2 font-mono-num text-xs">{p.metode_bayar}</td>
                                                <td className="px-3 py-2 text-right font-mono-num font-medium">
                                                    {formatRupiah(p.jumlah_bayar)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>

                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                    <h2 className="mb-4 text-base font-semibold">Catat pembayaran cicilan</h2>

                    {dbError ? (
                        <div className="mb-4 rounded-[5px] border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
                            {dbError}
                        </div>
                    ) : null}

                    <form onSubmit={submitBayar} className="space-y-4">
                        <div>
                            <label className="mb-1 block text-sm font-medium">Nominal bayar</label>
                            <input
                                type="number"
                                value={form.data.jumlah_bayar}
                                onChange={(e) => form.setData('jumlah_bayar', e.target.value)}
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                            />
                            {form.errors.jumlah_bayar ? (
                                <p className="mt-1 text-xs text-rose-700">{form.errors.jumlah_bayar}</p>
                            ) : null}
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Metode bayar</label>
                            <select
                                value={form.data.metode_bayar}
                                onChange={(e) => form.setData('metode_bayar', e.target.value)}
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                            >
                                <option value="TRANSFER_BANK">Transfer bank</option>
                                <option value="QRIS">QRIS</option>
                                <option value="TUNAI">Tunai</option>
                                <option value="VIRTUAL_ACCOUNT">Virtual account</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Referensi bukti</label>
                            <input
                                type="text"
                                value={form.data.referensi_bukti}
                                onChange={(e) => form.setData('referensi_bukti', e.target.value)}
                                placeholder="TRF-BCA-001"
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="min-h-[44px] w-full rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                        >
                            {form.processing ? 'Memproses...' : 'Catat pembayaran'}
                        </button>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
