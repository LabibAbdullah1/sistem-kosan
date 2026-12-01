import { useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Check, Image, X } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah, formatTanggal } from '@/lib/format';
import type { Paginated } from '@/types';

interface PengajuanItem {
    pengajuan_id: number;
    kode_pengajuan: string;
    tagihan_id: number;
    jumlah_bayar: number;
    metode_bayar: string;
    referensi_bukti: string | null;
    status_pengajuan: 'MENUNGGU_KONFIRMASI' | 'DIKONFIRMASI' | 'DITOLAK';
    catatan_admin: string | null;
    dibuat_pada: string;
    akun?: { nama_lengkap: string };
    tagihan?: {
        nomor_tagihan: string;
        kontrak?: { unit?: { kode_unit: string } };
    };
}

interface Props {
    pengajuan: Paginated<PengajuanItem>;
    filters: { status: string };
}

export default function KonfirmasiPembayaranIndex({ pengajuan, filters }: Props) {
    const [statusFilter, setStatusFilter] = useState(filters.status ?? 'MENUNGGU_KONFIRMASI');
    const [rejectTarget, setRejectTarget] = useState<PengajuanItem | null>(null);
    const [imageTarget, setImageTarget] = useState<PengajuanItem | null>(null);

    const rejectForm = useForm({
        catatan_admin: '',
    });

    function changeFilter(next: string) {
        setStatusFilter(next);
        router.get('/admin/konfirmasi-pembayaran', { status: next }, { preserveState: true, replace: true });
    }

    function handleApprove(item: PengajuanItem) {
        if (!window.confirm(`Konfirmasi dan sahkan pembayaran ${item.kode_pengajuan} sebesar ${formatRupiah(item.jumlah_bayar)}?`)) {
            return;
        }
        router.post(`/admin/konfirmasi-pembayaran/${item.pengajuan_id}/approve`);
    }

    function submitReject(e: FormEvent) {
        e.preventDefault();
        if (!rejectTarget) return;
        rejectForm.post(`/admin/konfirmasi-pembayaran/${rejectTarget.pengajuan_id}/reject`, {
            onSuccess: () => {
                setRejectTarget(null);
                rejectForm.reset();
            },
        });
    }

    return (
        <AppLayout
            title="Konfirmasi pembayaran"
            subtitle="Verifikasi bukti transfer atau QRIS dari penyewa sebelum pembayaran dinyatakan sah."
        >
            <Head title="Konfirmasi pembayaran" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <div className="mb-4 flex flex-wrap gap-2">
                    {[
                        { value: 'MENUNGGU_KONFIRMASI', label: 'Menunggu konfirmasi' },
                        { value: 'DIKONFIRMASI', label: 'Dikonfirmasi sah' },
                        { value: 'DITOLAK', label: 'Ditolak' },
                        { value: '', label: 'Semua' },
                    ].map((opt) => (
                        <button
                            key={opt.value || 'ALL'}
                            type="button"
                            onClick={() => changeFilter(opt.value)}
                            className={`min-h-[44px] rounded-[5px] border px-3 text-sm font-medium ${
                                statusFilter === opt.value
                                    ? 'border-[#8e8ea0] bg-[#8e8ea0] text-[#ffffff]'
                                    : 'border-[#e4e4e7] bg-[#ffffff] text-[#000000] hover:bg-[#f4f4f6]'
                            }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                <div className="space-y-3">
                    {pengajuan.data.map((row) => (
                        <div
                            key={row.pengajuan_id}
                            className="flex flex-col gap-4 rounded-[5px] border border-[#e4e4e7] p-4 lg:flex-row lg:items-center lg:justify-between"
                        >
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono-num text-xs text-[#8e8ea0]">{row.kode_pengajuan}</span>
                                    <span className="font-mono-num text-xs text-[#52525b]">
                                        · {row.tagihan?.nomor_tagihan ?? '-'}
                                    </span>
                                    <StatusBadge status={row.status_pengajuan} />
                                </div>
                                <p className="mt-1 font-medium text-[#000000]">
                                    {row.akun?.nama_lengkap ?? '-'}{' '}
                                    {row.tagihan?.kontrak?.unit?.kode_unit ? (
                                        <span className="font-mono-num text-xs text-[#52525b]">
                                            ({row.tagihan.kontrak.unit.kode_unit})
                                        </span>
                                    ) : null}
                                </p>
                                <p className="mt-1 font-mono-num text-sm font-semibold text-[#000000]">
                                    {formatRupiah(row.jumlah_bayar)} · {row.metode_bayar}
                                </p>
                                <p className="mt-1 text-xs text-[#52525b]">
                                    Dikirim {formatTanggal(row.dibuat_pada)}
                                    {row.referensi_bukti ? ` · Ref: ${row.referensi_bukti}` : ''}
                                </p>
                                {row.catatan_admin ? (
                                    <p className="mt-1 text-xs text-[#000000]">Catatan: {row.catatan_admin}</p>
                                ) : null}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setImageTarget(row)}
                                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm font-medium hover:bg-[#f4f4f6]"
                                >
                                    <Image className="h-4 w-4 text-[#52525b]" strokeWidth={1.5} />
                                    <span>Lihat bukti</span>
                                </button>

                                {row.status_pengajuan === 'MENUNGGU_KONFIRMASI' ? (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => handleApprove(row)}
                                            className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                                        >
                                            <Check className="h-4 w-4" strokeWidth={1.5} />
                                            <span>Konfirmasi &amp; sahkan</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                rejectForm.clearErrors();
                                                setRejectTarget(row);
                                            }}
                                            className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-4 text-sm font-medium text-rose-700 hover:bg-[#f4f4f6]"
                                        >
                                            <X className="h-4 w-4" strokeWidth={1.5} />
                                            <span>Tolak</span>
                                        </button>
                                    </>
                                ) : null}
                            </div>
                        </div>
                    ))}

                    {pengajuan.data.length === 0 ? (
                        <p className="py-8 text-center text-sm text-[#8e8ea0]">
                            Tidak ada pengajuan pembayaran pada filter ini.
                        </p>
                    ) : null}
                </div>

                <div className="mt-4">
                    <Pagination links={pengajuan.links} total={pengajuan.total} />
                </div>
            </div>

            {imageTarget ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-lg rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <div>
                                <h2 className="text-base font-semibold">Bukti pembayaran {imageTarget.kode_pengajuan}</h2>
                                <p className="font-mono-num text-xs text-[#52525b]">
                                    {imageTarget.akun?.nama_lengkap ?? '-'} · {formatRupiah(imageTarget.jumlah_bayar)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setImageTarget(null)}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] text-[#52525b] hover:bg-[#f4f4f6]"
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>
                        <img
                            src={`/admin/konfirmasi-pembayaran/${imageTarget.pengajuan_id}/bukti`}
                            alt={`Bukti ${imageTarget.kode_pengajuan}`}
                            className="max-h-[65vh] w-full rounded-[5px] border border-[#e4e4e7] object-contain"
                        />
                    </div>
                </div>
            ) : null}

            {rejectTarget ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="w-full max-w-md rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <h2 className="text-lg font-semibold">Tolak pengajuan {rejectTarget.kode_pengajuan}</h2>
                            <button
                                type="button"
                                onClick={() => setRejectTarget(null)}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] text-[#52525b] hover:bg-[#f4f4f6]"
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>
                        <form onSubmit={submitReject} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Alasan penolakan</label>
                                <textarea
                                    rows={3}
                                    value={rejectForm.data.catatan_admin}
                                    onChange={(e) => rejectForm.setData('catatan_admin', e.target.value)}
                                    placeholder="Bukti transfer tidak terbaca atau nominal tidak sesuai"
                                    className="w-full rounded-[5px] border border-[#e4e4e7] p-3 text-sm"
                                />
                                {rejectForm.errors.catatan_admin ? (
                                    <p className="mt-1 text-xs text-rose-700">{rejectForm.errors.catatan_admin}</p>
                                ) : null}
                            </div>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setRejectTarget(null)}
                                    className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={rejectForm.processing}
                                    className="min-h-[44px] rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                                >
                                    {rejectForm.processing ? 'Memproses...' : 'Tolak pengajuan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </AppLayout>
    );
}
