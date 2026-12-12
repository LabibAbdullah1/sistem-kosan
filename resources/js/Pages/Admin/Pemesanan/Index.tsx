import { useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Check, Image, X } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah, formatTanggal } from '@/lib/format';
import type { Paginated } from '@/types';

interface PengajuanSewaRow {
    pengajuan_sewa_id: number;
    kode_pengajuan: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
    nominal_bayar_awal: number | null;
    metode_bayar: string | null;
    referensi_bukti: string | null;
    bukti_bayar_path: string | null;
    catatan_penyewa: string | null;
    status_pengajuan: 'MENUNGGU_KONFIRMASI' | 'DISETUJUI' | 'DITOLAK';
    catatan_admin: string | null;
    dibuat_pada: string;
    unit?: {
        kode_unit: string;
        nama_unit: string;
        harga_sewa_bulanan: number;
        status_unit: string;
    };
    penyewa?: {
        nama_lengkap: string;
        nik: string;
        no_hp: string;
    };
}

interface Props {
    pengajuan: Paginated<PengajuanSewaRow>;
    filters: { status: string };
}

export default function PemesananAdminIndex({ pengajuan, filters }: Props) {
    const [statusFilter, setStatusFilter] = useState(filters.status ?? 'MENUNGGU_KONFIRMASI');
    const [approveTarget, setApproveTarget] = useState<PengajuanSewaRow | null>(null);
    const [rejectTarget, setRejectTarget] = useState<PengajuanSewaRow | null>(null);
    const [imageTarget, setImageTarget] = useState<PengajuanSewaRow | null>(null);

    const approveForm = useForm({
        nomor_kontrak: '',
        harga_sewa_disepakati: '',
        jumlah_deposit: '1000000',
        catatan_admin: '',
    });

    const rejectForm = useForm({
        catatan_admin: '',
    });

    const dbError = (approveForm.errors as Record<string, string>).database;

    function changeFilter(next: string) {
        setStatusFilter(next);
        router.get('/admin/pemesanan-kamar', { status: next }, { preserveState: true, replace: true });
    }

    function openApprove(row: PengajuanSewaRow) {
        setApproveTarget(row);
        approveForm.setData({
            nomor_kontrak: `KTR-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`,
            harga_sewa_disepakati: String(row.unit?.harga_sewa_bulanan ?? 1500000),
            jumlah_deposit: '1000000',
            catatan_admin: '',
        });
        approveForm.clearErrors();
    }

    function submitApprove(e: FormEvent) {
        e.preventDefault();
        if (!approveTarget) return;
        approveForm.post(`/admin/pemesanan-kamar/${approveTarget.pengajuan_sewa_id}/approve`, {
            onSuccess: () => setApproveTarget(null),
        });
    }

    function submitReject(e: FormEvent) {
        e.preventDefault();
        if (!rejectTarget) return;
        rejectForm.post(`/admin/pemesanan-kamar/${rejectTarget.pengajuan_sewa_id}/reject`, {
            onSuccess: () => {
                setRejectTarget(null);
                rejectForm.reset();
            },
        });
    }

    return (
        <AppLayout
            title="Pemesanan kamar penyewa"
            subtitle="Konfirmasi pengajuan sewa dari portal penyewa untuk diterbitkan menjadi kontrak resmi."
        >
            <Head title="Pemesanan kamar" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <div className="mb-4 flex flex-wrap gap-2">
                    {[
                        { value: 'MENUNGGU_KONFIRMASI', label: 'Menunggu konfirmasi' },
                        { value: 'DISETUJUI', label: 'Disetujui' },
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
                            key={row.pengajuan_sewa_id}
                            className="flex flex-col gap-4 rounded-[5px] border border-[#e4e4e7] p-4 lg:flex-row lg:items-center lg:justify-between"
                        >
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono-num text-xs text-[#8e8ea0]">{row.kode_pengajuan}</span>
                                    <StatusBadge status={row.status_pengajuan} />
                                </div>
                                <p className="mt-1 font-medium text-[#000000]">
                                    {row.penyewa?.nama_lengkap} ·{' '}
                                    <span className="font-mono-num text-xs text-[#52525b]">{row.penyewa?.no_hp}</span>
                                </p>
                                <p className="mt-1 text-sm text-[#52525b]">
                                    Kamar <span className="font-mono-num font-medium text-[#000000]">{row.unit?.kode_unit}</span> ({row.unit?.nama_unit}) ·{' '}
                                    <span className="font-mono-num">{formatTanggal(row.tanggal_mulai)} - {formatTanggal(row.tanggal_selesai)}</span>
                                </p>
                                {row.nominal_bayar_awal ? (
                                    <p className="mt-1 font-mono-num text-xs font-medium text-[#000000]">
                                        Pembayaran awal: {formatRupiah(row.nominal_bayar_awal)} ({row.metode_bayar ?? '-'})
                                        {row.referensi_bukti ? ` · Ref: ${row.referensi_bukti}` : ''}
                                    </p>
                                ) : null}
                                {row.catatan_penyewa ? (
                                    <p className="mt-1 text-xs text-[#52525b]">Catatan penyewa: {row.catatan_penyewa}</p>
                                ) : null}
                                {row.catatan_admin ? (
                                    <p className="mt-1 text-xs text-[#000000]">Catatan admin: {row.catatan_admin}</p>
                                ) : null}
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {row.bukti_bayar_path ? (
                                    <button
                                        type="button"
                                        onClick={() => setImageTarget(row)}
                                        className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm font-medium hover:bg-[#f4f4f6]"
                                    >
                                        <Image className="h-4 w-4 text-[#52525b]" strokeWidth={1.5} />
                                        <span>Lihat bukti</span>
                                    </button>
                                ) : null}
                                {row.status_pengajuan === 'MENUNGGU_KONFIRMASI' ? (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => openApprove(row)}
                                            className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                                        >
                                            <Check className="h-4 w-4" strokeWidth={1.5} />
                                            <span>Setujui &amp; buat kontrak</span>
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
                            Tidak ada pengajuan pemesanan kamar pada filter ini.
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
                                <h2 className="text-base font-semibold">Bukti bayar awal {imageTarget.kode_pengajuan}</h2>
                                <p className="font-mono-num text-xs text-[#52525b]">
                                    {imageTarget.penyewa?.nama_lengkap} · {formatRupiah(imageTarget.nominal_bayar_awal ?? 0)}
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
                            src={`/admin/pemesanan-kamar/${imageTarget.pengajuan_sewa_id}/bukti`}
                            alt={`Bukti ${imageTarget.kode_pengajuan}`}
                            className="max-h-[65vh] w-full rounded-[5px] border border-[#e4e4e7] object-contain"
                        />
                    </div>
                </div>
            ) : null}

            {approveTarget ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="w-full max-w-md rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <div>
                                <h2 className="text-lg font-semibold">Setujui pemesanan kamar</h2>
                                <p className="font-mono-num text-xs text-[#52525b]">
                                    {approveTarget.penyewa?.nama_lengkap} · {approveTarget.unit?.kode_unit}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setApproveTarget(null)}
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

                        <form onSubmit={submitApprove} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Nomor kontrak</label>
                                <input
                                    type="text"
                                    value={approveForm.data.nomor_kontrak}
                                    onChange={(e) => approveForm.setData('nomor_kontrak', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Harga sewa/bln</label>
                                    <input
                                        type="number"
                                        value={approveForm.data.harga_sewa_disepakati}
                                        onChange={(e) => approveForm.setData('harga_sewa_disepakati', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                    <p className="mt-1 font-mono-num text-xs text-[#8e8ea0]">
                                        Tarif: {formatRupiah(approveTarget.unit?.harga_sewa_bulanan ?? 0)}
                                    </p>
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Deposit awal</label>
                                    <input
                                        type="number"
                                        value={approveForm.data.jumlah_deposit}
                                        onChange={(e) => approveForm.setData('jumlah_deposit', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium">Catatan admin (opsional)</label>
                                <input
                                    type="text"
                                    value={approveForm.data.catatan_admin}
                                    onChange={(e) => approveForm.setData('catatan_admin', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setApproveTarget(null)}
                                    className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={approveForm.processing}
                                    className="min-h-[44px] rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                                >
                                    {approveForm.processing ? 'Memproses...' : 'Terbitkan kontrak'}
                                </button>
                            </div>
                        </form>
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
