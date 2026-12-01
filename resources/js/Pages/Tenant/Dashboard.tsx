import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah, formatTanggal } from '@/lib/format';

interface Props {
    penyewa: {
        nama_lengkap: string;
        nik: string;
        no_hp: string;
        pekerjaan: string;
    } | null;
    kontrakAktif: {
        kontrak_id: number;
        nomor_kontrak: string;
        tanggal_mulai: string;
        tanggal_selesai: string;
        harga_sewa_disepakati: number;
        unit: {
            kode_unit: string;
            nama_unit: string;
            parent?: {
                nama_unit: string;
                parent?: { nama_unit: string };
            };
        };
        deposit?: { jumlah_deposit: number; status_deposit: string } | null;
        fasilitas: Array<{ fasilitas_id: number; nama_fasilitas: string; pivot: { biaya_bulanan_disepakati: number } }>;
    } | null;
    tagihanTerbaru: Array<{
        tagihan_id: number;
        nomor_tagihan: string;
        periode_bulan: string;
        total_tagihan: number;
        sisa_tagihan: number;
        status_tagihan: string;
    }>;
    totalBelumLunas: number;
}

export default function TenantDashboard({ penyewa, kontrakAktif, tagihanTerbaru, totalBelumLunas }: Props) {
    return (
        <AppLayout
            title="Ringkasan kamar"
            subtitle={penyewa ? `${penyewa.nama_lengkap} · ${penyewa.pekerjaan}` : 'Portal penghuni'}
            actions={
                <div className="flex gap-2">
                    <Link
                        href="/tenant/tagihan"
                        className="inline-flex min-h-[44px] items-center rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                    >
                        Bayar tagihan
                    </Link>
                    <Link
                        href="/tenant/keluhan"
                        className="inline-flex min-h-[44px] items-center rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-4 text-sm font-medium text-[#000000] hover:bg-[#f4f4f6]"
                    >
                        Ajukan keluhan
                    </Link>
                </div>
            }
        >
            <Head title="Ringkasan kamar" />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                    <p className="text-xs font-medium text-[#52525b]">Kamar aktif</p>
                    <p className="mt-2 font-mono-num text-2xl font-semibold text-[#000000]">
                        {kontrakAktif ? kontrakAktif.unit.kode_unit : '-'}
                    </p>
                    <p className="mt-1 text-xs text-[#52525b]">
                        {kontrakAktif
                            ? `${kontrakAktif.unit.parent?.parent?.nama_unit ?? ''} · ${kontrakAktif.unit.nama_unit}`
                            : 'Tidak ada kontrak aktif'}
                    </p>
                </div>

                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                    <p className="text-xs font-medium text-[#52525b]">Deposit jaminan</p>
                    <p className="mt-2 font-mono-num text-2xl font-semibold text-[#000000]">
                        {kontrakAktif?.deposit ? formatRupiah(kontrakAktif.deposit.jumlah_deposit) : 'Rp 0'}
                    </p>
                    <div className="mt-2">
                        {kontrakAktif?.deposit ? <StatusBadge status={kontrakAktif.deposit.status_deposit} /> : null}
                    </div>
                </div>

                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                    <p className="text-xs font-medium text-[#52525b]">Tagihan belum lunas</p>
                    <p className="mt-2 font-mono-num text-2xl font-semibold text-[#000000]">
                        {formatRupiah(totalBelumLunas)}
                    </p>
                    <p className="mt-1 text-xs text-[#52525b]">Dari view portal tagihan</p>
                </div>
            </div>

            {kontrakAktif ? (
                <div className="mt-6 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                    <h2 className="mb-3 text-base font-semibold">Detail kontrak sewa</h2>
                    <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
                        <div>
                            <p className="text-xs text-[#52525b]">Nomor kontrak</p>
                            <p className="font-mono-num font-medium">{kontrakAktif.nomor_kontrak}</p>
                        </div>
                        <div>
                            <p className="text-xs text-[#52525b]">Masa berlaku</p>
                            <p className="font-mono-num font-medium">
                                {formatTanggal(kontrakAktif.tanggal_mulai)} - {formatTanggal(kontrakAktif.tanggal_selesai)}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs text-[#52525b]">Sewa bulanan</p>
                            <p className="font-mono-num font-medium">{formatRupiah(kontrakAktif.harga_sewa_disepakati)}</p>
                        </div>
                    </div>
                </div>
            ) : null}

            <div className="mt-6 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-base font-semibold">Tagihan terbaru</h2>
                    <Link href="/tenant/tagihan" className="text-sm font-medium text-[#52525b] hover:text-[#000000]">
                        Lihat semua
                    </Link>
                </div>

                {tagihanTerbaru.length === 0 ? (
                    <p className="text-sm text-[#8e8ea0]">Belum ada tagihan tercatat.</p>
                ) : (
                    <div className="divide-y divide-[#e4e4e7]">
                        {tagihanTerbaru.map((item) => (
                            <div key={item.tagihan_id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="font-mono-num font-medium">{item.nomor_tagihan}</p>
                                    <p className="font-mono-num text-xs text-[#52525b]">Periode {item.periode_bulan}</p>
                                </div>
                                <div className="flex items-center justify-between gap-4 sm:justify-end">
                                    <div className="text-right">
                                        <p className="font-mono-num text-sm font-medium">{formatRupiah(item.sisa_tagihan)}</p>
                                        <p className="font-mono-num text-xs text-[#8e8ea0]">Total {formatRupiah(item.total_tagihan)}</p>
                                    </div>
                                    <StatusBadge status={item.status_tagihan} />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
