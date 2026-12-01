import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah } from '@/lib/format';

interface Props {
    okupansi: {
        total_kamar: number;
        kamar_terisi: number;
        kamar_kosong: number;
        kamar_perbaikan: number;
    } | null;
    piutang: {
        jumlah_tagihan: number;
        total_piutang: number;
    } | null;
    kontrakAktif: number;
    keluhanTerbuka: number;
    tagihanTerbaru: Array<{
        tagihan_id: number;
        nomor_tagihan: string;
        periode_bulan: string;
        sisa_tagihan: number;
        total_tagihan: number;
        status_tagihan: string;
        kontrak?: {
            unit?: { kode_unit: string };
            penyewa?: { nama_lengkap: string };
        };
    }>;
}

export default function AdminDashboard({ okupansi, piutang, kontrakAktif, keluhanTerbuka, tagihanTerbaru }: Props) {
    const totalKamar = Number(okupansi?.total_kamar ?? 0);
    const kamarTerisi = Number(okupansi?.kamar_terisi ?? 0);
    const persenOkupansi = totalKamar > 0 ? Math.round((kamarTerisi / totalKamar) * 100) : 0;

    return (
        <AppLayout
            title="Ringkasan operasional"
            subtitle="Kondisi okupansi, kontrak aktif, piutang berjalan, dan tiket keluhan."
            actions={
                <div className="flex gap-2">
                    <Link
                        href="/admin/kontrak"
                        className="inline-flex min-h-[44px] items-center rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                    >
                        Buat kontrak
                    </Link>
                    <Link
                        href="/admin/tagihan"
                        className="inline-flex min-h-[44px] items-center rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-4 text-sm font-medium hover:bg-[#f4f4f6]"
                    >
                        Kelola tagihan
                    </Link>
                </div>
            }
        >
            <Head title="Dashboard operasional" />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                    <p className="text-xs font-medium text-[#52525b]">Okupansi kamar</p>
                    <p className="mt-2 font-mono-num text-2xl font-semibold text-[#000000]">{persenOkupansi}%</p>
                    <p className="mt-1 font-mono-num text-xs text-[#52525b]">
                        {kamarTerisi} terisi dari {totalKamar} kamar
                    </p>
                </div>

                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                    <p className="text-xs font-medium text-[#52525b]">Kontrak aktif</p>
                    <p className="mt-2 font-mono-num text-2xl font-semibold text-[#000000]">{kontrakAktif}</p>
                    <p className="mt-1 font-mono-num text-xs text-[#52525b]">
                        {okupansi?.kamar_kosong ?? 0} kamar tersedia
                    </p>
                </div>

                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                    <p className="text-xs font-medium text-[#52525b]">Total piutang aktif</p>
                    <p className="mt-2 font-mono-num text-2xl font-semibold text-[#000000]">
                        {formatRupiah(piutang?.total_piutang ?? 0)}
                    </p>
                    <p className="mt-1 font-mono-num text-xs text-[#52525b]">
                        {piutang?.jumlah_tagihan ?? 0} tagihan belum lunas
                    </p>
                </div>

                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                    <p className="text-xs font-medium text-[#52525b]">Keluhan terbuka</p>
                    <p className="mt-2 font-mono-num text-2xl font-semibold text-[#000000]">{keluhanTerbuka}</p>
                    <p className="mt-1 text-xs text-[#52525b]">Menunggu atau sedang diproses</p>
                </div>
            </div>

            <div className="mt-6 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-base font-semibold">Tagihan terbaru</h2>
                    <Link href="/admin/tagihan" className="text-sm font-medium text-[#52525b] hover:text-[#000000]">
                        Lihat semua
                    </Link>
                </div>

                <div className="divide-y divide-[#e4e4e7]">
                    {tagihanTerbaru.map((item) => (
                        <Link
                            key={item.tagihan_id}
                            href={`/admin/tagihan/${item.tagihan_id}`}
                            className="flex flex-col gap-2 py-3 hover:bg-[#fafafa] sm:flex-row sm:items-center sm:justify-between"
                        >
                            <div>
                                <p className="font-mono-num text-sm font-medium text-[#000000]">
                                    {item.nomor_tagihan}
                                </p>
                                <p className="text-xs text-[#52525b]">
                                    {item.kontrak?.penyewa?.nama_lengkap ?? '-'} · Kamar{' '}
                                    <span className="font-mono-num">{item.kontrak?.unit?.kode_unit ?? '-'}</span>
                                </p>
                            </div>
                            <div className="flex items-center justify-between gap-4 sm:justify-end">
                                <div className="text-right">
                                    <p className="font-mono-num text-sm font-medium text-[#000000]">
                                        {formatRupiah(item.sisa_tagihan)}
                                    </p>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">
                                        Total {formatRupiah(item.total_tagihan)}
                                    </p>
                                </div>
                                <StatusBadge status={item.status_tagihan} />
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
