import { useState, type FormEvent } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { Image, Printer, X } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah, formatTanggal } from '@/lib/format';
import type { Paginated } from '@/types';

interface PortalTagihanRow {
    tagihan_id: number;
    nomor_tagihan: string;
    periode_bulan: string;
    tanggal_jatuh_tempo: string;
    kode_kamar: string;
    total_tagihan: number;
    total_terbayar: number;
    sisa_tagihan: number;
    status_tagihan: 'BELUM' | 'SEBAGIAN' | 'LUNAS';
}

interface PengajuanRow {
    pengajuan_id: number;
    kode_pengajuan: string;
    jumlah_bayar: number;
    metode_bayar: string;
    status_pengajuan: 'MENUNGGU_KONFIRMASI' | 'DIKONFIRMASI' | 'DITOLAK';
    catatan_admin: string | null;
    dibuat_pada: string;
    tagihan?: { nomor_tagihan: string };
}

interface Props {
    tagihan: Paginated<PortalTagihanRow>;
    pengajuan: PengajuanRow[];
}

export default function TenantTagihan({ tagihan, pengajuan }: Props) {
    const [selected, setSelected] = useState<PortalTagihanRow | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [imageModal, setImageModal] = useState<PengajuanRow | null>(null);

    const pendingTagihanNumbers = new Set(
        pengajuan
            .filter((p) => p.status_pengajuan === 'MENUNGGU_KONFIRMASI')
            .map((p) => p.tagihan?.nomor_tagihan)
            .filter(Boolean)
    );

    const form = useForm<{
        jumlah_bayar: string;
        metode_bayar: string;
        referensi_bukti: string;
        bukti_gambar: File | null;
    }>({
        jumlah_bayar: '',
        metode_bayar: 'QRIS',
        referensi_bukti: '',
        bukti_gambar: null,
    });

    const dbError = (form.errors as Record<string, string>).database;

    function openPayModal(row: PortalTagihanRow) {
        setSelected(row);
        setPreviewUrl(null);
        form.setData({
            jumlah_bayar: String(row.sisa_tagihan),
            metode_bayar: 'QRIS',
            referensi_bukti: '',
            bukti_gambar: null,
        });
        form.clearErrors();
    }

    function handleFileChange(file: File | null) {
        form.setData('bukti_gambar', file);
        if (file) {
            setPreviewUrl(URL.createObjectURL(file));
        } else {
            setPreviewUrl(null);
        }
    }

    function submitPay(e: FormEvent) {
        e.preventDefault();
        if (!selected) return;
        form.post(`/tenant/tagihan/${selected.tagihan_id}/bayar`, {
            forceFormData: true,
            onSuccess: () => setSelected(null),
        });
    }

    return (
        <AppLayout
            title="Tagihan & cicilan"
            subtitle="Unggah bukti pembayaran untuk dikonfirmasi admin sebelum dinyatakan sah."
        >
            <Head title="Tagihan saya" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b]">
                                <th className="px-3 py-3">Nomor tagihan</th>
                                <th className="px-3 py-3">Jatuh tempo</th>
                                <th className="px-3 py-3 text-right">Total</th>
                                <th className="px-3 py-3 text-right">Terbayar</th>
                                <th className="px-3 py-3 text-right">Sisa</th>
                                <th className="px-3 py-3">Status</th>
                                <th className="px-3 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {tagihan.data.map((row) => (
                                <tr key={row.tagihan_id} className="hover:bg-[#fafafa]">
                                    <td className="px-3 py-3">
                                        <p className="font-mono-num font-medium">{row.nomor_tagihan}</p>
                                        <p className="font-mono-num text-xs text-[#8e8ea0]">
                                            {row.periode_bulan} · {row.kode_kamar}
                                        </p>
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">
                                        {formatTanggal(row.tanggal_jatuh_tempo)}
                                    </td>
                                    <td className="px-3 py-3 text-right font-mono-num">{formatRupiah(row.total_tagihan)}</td>
                                    <td className="px-3 py-3 text-right font-mono-num text-[#52525b]">{formatRupiah(row.total_terbayar)}</td>
                                    <td className="px-3 py-3 text-right font-mono-num font-medium">{formatRupiah(row.sisa_tagihan)}</td>
                                    <td className="px-3 py-3">
                                        <StatusBadge status={row.status_tagihan} />
                                    </td>
                                    <td className="px-3 py-3 text-right">
                                        <div className="inline-flex items-center gap-2">
                                            {row.status_tagihan !== 'LUNAS' ? (
                                                pendingTagihanNumbers.has(row.nomor_tagihan) ? (
                                                    <span className="inline-flex min-h-[36px] items-center rounded-[5px] border border-amber-300 bg-amber-50 px-3 text-xs font-medium text-amber-800">
                                                        Menunggu konfirmasi
                                                    </span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => openPayModal(row)}
                                                        className="min-h-[36px] rounded-[5px] bg-[#8e8ea0] px-3 text-xs font-medium text-[#ffffff] hover:bg-[#747488]"
                                                    >
                                                        Unggah bukti bayar
                                                    </button>
                                                )
                                            ) : null}
                                            <a
                                                href={`/tenant/tagihan/${row.tagihan_id}/cetak`}
                                                target="_blank"
                                                rel="noreferrer"
                                                aria-label="Cetak invoice"
                                                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[5px] border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f6]"
                                            >
                                                <Printer className="h-4 w-4" strokeWidth={1.5} />
                                            </a>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-3 md:hidden">
                    {tagihan.data.map((row) => (
                        <div key={row.tagihan_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">{row.nomor_tagihan}</p>
                                    <p className="font-mono-num text-sm font-medium">Periode {row.periode_bulan}</p>
                                </div>
                                <StatusBadge status={row.status_tagihan} />
                            </div>
                            <div className="mt-2 flex justify-between text-xs text-[#52525b]">
                                <span>Sisa tagihan</span>
                                <span className="font-mono-num font-medium text-[#000000]">
                                    {formatRupiah(row.sisa_tagihan)}
                                </span>
                            </div>
                            <div className="mt-3 flex gap-2">
                                {row.status_tagihan !== 'LUNAS' ? (
                                    pendingTagihanNumbers.has(row.nomor_tagihan) ? (
                                        <span className="flex min-h-[44px] flex-1 items-center justify-center rounded-[5px] border border-amber-300 bg-amber-50 text-xs font-medium text-amber-800">
                                            Menunggu konfirmasi
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => openPayModal(row)}
                                            className="min-h-[44px] flex-1 rounded-[5px] bg-[#8e8ea0] text-sm font-medium text-[#ffffff]"
                                        >
                                            Unggah bukti bayar
                                        </button>
                                    )
                                ) : null}
                                <a
                                    href={`/tenant/tagihan/${row.tagihan_id}/cetak`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex min-h-[44px] items-center justify-center rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium"
                                >
                                    Cetak
                                </a>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-4">
                    <Pagination links={tagihan.links} total={tagihan.total} />
                </div>
            </div>

            <div className="mt-6 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <h2 className="mb-4 text-base font-semibold text-[#000000]">Riwayat pengajuan konfirmasi pembayaran</h2>
                {pengajuan.length === 0 ? (
                    <p className="text-sm text-[#8e8ea0]">Belum ada bukti pembayaran yang diunggah.</p>
                ) : (
                    <div className="space-y-3">
                        {pengajuan.map((item) => (
                            <div
                                key={item.pengajuan_id}
                                className="flex flex-col gap-3 rounded-[5px] border border-[#e4e4e7] p-4 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="flex items-start gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setImageModal(item)}
                                        aria-label={`Perbesar bukti ${item.kode_pengajuan}`}
                                        className="shrink-0 overflow-hidden rounded-[5px] border border-[#e4e4e7] bg-[#fafafa]"
                                    >
                                        <img
                                            src={`/tenant/pengajuan-pembayaran/${item.pengajuan_id}/bukti`}
                                            alt={`Bukti ${item.kode_pengajuan}`}
                                            className="h-16 w-16 object-cover"
                                        />
                                    </button>
                                    <div>
                                        <p className="font-mono-num text-xs text-[#8e8ea0]">
                                            {item.kode_pengajuan} · {item.tagihan?.nomor_tagihan ?? '-'}
                                        </p>
                                        <p className="mt-1 font-mono-num text-sm font-medium text-[#000000]">
                                            {formatRupiah(item.jumlah_bayar)} ({item.metode_bayar})
                                        </p>
                                        {item.catatan_admin ? (
                                            <p className="mt-1 text-xs text-[#52525b]">Catatan admin: {item.catatan_admin}</p>
                                        ) : null}
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setImageModal(item)}
                                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[5px] border border-[#e4e4e7] px-3 text-xs font-medium hover:bg-[#f4f4f6]"
                                    >
                                        <Image className="h-4 w-4 text-[#52525b]" strokeWidth={1.5} />
                                        <span>Lihat gambar</span>
                                    </button>
                                    <StatusBadge status={item.status_pengajuan} />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {imageModal ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-lg rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <div>
                                <h2 className="text-base font-semibold">Bukti pembayaran {imageModal.kode_pengajuan}</h2>
                                <p className="font-mono-num text-xs text-[#52525b]">
                                    {imageModal.tagihan?.nomor_tagihan ?? '-'} · {formatRupiah(imageModal.jumlah_bayar)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setImageModal(null)}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] text-[#52525b] hover:bg-[#f4f4f6]"
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>
                        <img
                            src={`/tenant/pengajuan-pembayaran/${imageModal.pengajuan_id}/bukti`}
                            alt={`Bukti ${imageModal.kode_pengajuan}`}
                            className="max-h-[65vh] w-full rounded-[5px] border border-[#e4e4e7] object-contain"
                        />
                    </div>
                </div>
            ) : null}

            {selected ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <div>
                                <h2 className="text-lg font-semibold">Unggah bukti pembayaran</h2>
                                <p className="font-mono-num text-xs text-[#52525b]">{selected.nomor_tagihan}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelected(null)}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] text-[#52525b] hover:bg-[#f4f4f6]"
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>

                        {dbError ? (
                            <div className="mb-4 rounded-[5px] border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
                                {dbError}
                            </div>
                        ) : null}

                        <form onSubmit={submitPay} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Nominal dibayar</label>
                                <input
                                    type="number"
                                    value={form.data.jumlah_bayar}
                                    onChange={(e) => form.setData('jumlah_bayar', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                />
                                {form.errors.jumlah_bayar ? (
                                    <p className="mt-1 text-xs text-rose-700">{form.errors.jumlah_bayar}</p>
                                ) : (
                                    <p className="mt-1 font-mono-num text-xs text-[#52525b]">
                                        Maksimal sisa: {formatRupiah(selected.sisa_tagihan)}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium">Metode bayar</label>
                                <select
                                    value={form.data.metode_bayar}
                                    onChange={(e) => form.setData('metode_bayar', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                >
                                    <option value="QRIS">QRIS</option>
                                    <option value="TRANSFER_BANK">Transfer bank</option>
                                    <option value="VIRTUAL_ACCOUNT">Virtual account</option>
                                </select>
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium">Referensi / catatan transfer</label>
                                <input
                                    type="text"
                                    value={form.data.referensi_bukti}
                                    onChange={(e) => form.setData('referensi_bukti', e.target.value)}
                                    placeholder="Transfer BCA a.n. Fauzan"
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium">Foto / screenshot bukti bayar</label>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                                    className="block w-full rounded-[5px] border border-[#e4e4e7] p-2 text-sm"
                                />
                                {form.errors.bukti_gambar ? (
                                    <p className="mt-1 text-xs text-rose-700">{form.errors.bukti_gambar}</p>
                                ) : null}
                                {previewUrl ? (
                                    <img
                                        src={previewUrl}
                                        alt="Pratinjau bukti pembayaran"
                                        className="mt-3 max-h-48 w-full rounded-[5px] border border-[#e4e4e7] object-contain"
                                    />
                                ) : null}
                            </div>
                            <p className="rounded-[5px] bg-[#fafafa] p-3 text-xs text-[#52525b]">
                                Pembayaran baru dinyatakan sah dan mengurangi sisa tagihan setelah dikonfirmasi oleh admin.
                            </p>
                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setSelected(null)}
                                    className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="min-h-[44px] rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                                >
                                    {form.processing ? 'Mengunggah...' : 'Kirim bukti bayar'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </AppLayout>
    );
}
