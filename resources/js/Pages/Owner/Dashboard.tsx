import { useState, type FormEvent } from 'react';
import { Head, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah, formatTanggal } from '@/lib/format';
import type { Paginated } from '@/types';

interface OwnerPenghuniRow {
    pemilik_id: number;
    nama_pemilik: string;
    kode_kamar: string;
    nama_kamar: string;
    nomor_kontrak: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
    status_kontrak: string;
    nama_penyewa: string;
    nik_tersamar: string;
    no_hp_penyewa: string;
}

interface OkupansiRow {
    gedung_id: number;
    nama_gedung: string;
    lantai_id: number;
    nama_lantai: string;
    total_kamar: number;
    kamar_terisi: number;
    kamar_kosong: number;
    kamar_perbaikan: number;
    persentase_okupansi: number | null;
}

interface PendapatanRow {
    gedung_id: number;
    kode_gedung: string;
    nama_gedung: string;
    total_kamar: number;
    total_tagihan: number;
    total_pendapatan_terbayar: number;
    total_piutang: number;
}

interface Props {
    pemilik: { nama_pemilik: string; nama_bank: string; no_rekening: string } | null;
    penghuni: Paginated<OwnerPenghuniRow>;
    ringkasan: { total_kontrak: number; kontrak_aktif: number } | null;
    okupansi: OkupansiRow[];
    pendapatan: PendapatanRow[];
    filters: { search: string };
}

export default function OwnerDashboard({ pemilik, penghuni, ringkasan, okupansi, pendapatan, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');

    const totalPendapatan = pendapatan.reduce((sum, r) => sum + Number(r.total_pendapatan_terbayar ?? 0), 0);
    const totalPiutang = pendapatan.reduce((sum, r) => sum + Number(r.total_piutang ?? 0), 0);

    function handleSearch(e: FormEvent) {
        e.preventDefault();
        router.get('/owner/dashboard', { search }, { preserveState: true, replace: true });
    }

    return (
        <AppLayout
            title="Portal pemilik properti"
            subtitle={
                pemilik
                    ? `${pemilik.nama_pemilik} · Pencairan ${pemilik.nama_bank} (${pemilik.no_rekening})`
                    : 'Okupansi, pendapatan, dan daftar penghuni khusus properti Anda.'
            }
        >
            <Head title="Portal pemilik" />

            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                    <p className="text-xs font-medium text-[#52525b]">Kontrak aktif</p>
                    <p className="mt-2 font-mono-num text-2xl font-semibold text-[#000000]">
                        {ringkasan?.kontrak_aktif ?? 0}
                    </p>
                    <p className="mt-1 font-mono-num text-xs text-[#8e8ea0]">
                        dari {ringkasan?.total_kontrak ?? 0} total kontrak
                    </p>
                </div>
                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                    <p className="text-xs font-medium text-[#52525b]">Total gedung</p>
                    <p className="mt-2 font-mono-num text-2xl font-semibold text-[#000000]">
                        {pendapatan.length}
                    </p>
                    <p className="mt-1 text-xs text-[#8e8ea0]">Properti terdaftar</p>
                </div>
                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                    <p className="text-xs font-medium text-[#52525b]">Pendapatan terbayar</p>
                    <p className="mt-2 font-mono-num text-2xl font-semibold text-[#000000]">
                        {formatRupiah(totalPendapatan)}
                    </p>
                    <p className="mt-1 text-xs text-[#8e8ea0]">Akumulasi tagihan masuk</p>
                </div>
                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-5">
                    <p className="text-xs font-medium text-[#52525b]">Sisa piutang</p>
                    <p className="mt-2 font-mono-num text-2xl font-semibold text-[#000000]">
                        {formatRupiah(totalPiutang)}
                    </p>
                    <p className="mt-1 text-xs text-[#8e8ea0]">Menunggu pelunasan penyewa</p>
                </div>
            </div>

            <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                    <h2 className="mb-4 text-base font-semibold text-[#000000]">Okupansi gedung &amp; lantai</h2>
                    {okupansi.length === 0 ? (
                        <p className="text-sm text-[#8e8ea0]">Belum ada data okupansi.</p>
                    ) : (
                        <div className="space-y-3">
                            {okupansi.map((row) => (
                                <div
                                    key={`${row.gedung_id}-${row.lantai_id}`}
                                    className="flex items-center justify-between rounded-[5px] border border-[#e4e4e7] p-3 text-sm"
                                >
                                    <div>
                                        <p className="font-medium text-[#000000]">{row.nama_gedung}</p>
                                        <p className="text-xs text-[#52525b]">{row.nama_lantai}</p>
                                    </div>
                                    <div className="text-right font-mono-num text-xs">
                                        <p className="font-semibold text-[#000000]">
                                            {row.kamar_terisi}/{row.total_kamar} terisi ({Number(row.persentase_okupansi ?? 0)}%)
                                        </p>
                                        <p className="text-[#52525b]">
                                            Kosong {row.kamar_kosong} · Perbaikan {row.kamar_perbaikan}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                    <h2 className="mb-4 text-base font-semibold text-[#000000]">Ringkasan pendapatan properti</h2>
                    {pendapatan.length === 0 ? (
                        <p className="text-sm text-[#8e8ea0]">Belum ada data pendapatan.</p>
                    ) : (
                        <div className="space-y-3">
                            {pendapatan.map((row) => (
                                <div
                                    key={row.gedung_id}
                                    className="flex items-center justify-between rounded-[5px] border border-[#e4e4e7] p-3 text-sm"
                                >
                                    <div>
                                        <p className="font-mono-num text-xs text-[#8e8ea0]">{row.kode_gedung}</p>
                                        <p className="font-medium text-[#000000]">{row.nama_gedung}</p>
                                    </div>
                                    <div className="text-right font-mono-num text-xs">
                                        <p className="font-semibold text-[#000000]">
                                            {formatRupiah(row.total_pendapatan_terbayar)}
                                        </p>
                                        <p className="text-[#52525b]">
                                            Piutang {formatRupiah(row.total_piutang)}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <h2 className="mb-4 text-base font-semibold text-[#000000]">Daftar penghuni di properti Anda</h2>
                <form onSubmit={handleSearch} className="mb-4 flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8e8ea0]" strokeWidth={1.5} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama penyewa, kode kamar, atau nomor kontrak"
                            className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] pr-3 pl-9 text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium hover:bg-[#f4f4f6]"
                    >
                        Cari
                    </button>
                </form>

                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b]">
                                <th className="px-3 py-3">Kamar</th>
                                <th className="px-3 py-3">Nomor kontrak</th>
                                <th className="px-3 py-3">Penyewa</th>
                                <th className="px-3 py-3">NIK tersamar</th>
                                <th className="px-3 py-3">Periode sewa</th>
                                <th className="px-3 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {penghuni.data.map((row, idx) => (
                                <tr key={`${row.nomor_kontrak}-${idx}`} className="hover:bg-[#fafafa]">
                                    <td className="px-3 py-3">
                                        <p className="font-mono-num font-medium">{row.kode_kamar}</p>
                                        <p className="text-xs text-[#52525b]">{row.nama_kamar}</p>
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs">{row.nomor_kontrak}</td>
                                    <td className="px-3 py-3">
                                        <p className="font-medium">{row.nama_penyewa}</p>
                                        <p className="font-mono-num text-xs text-[#52525b]">{row.no_hp_penyewa}</p>
                                    </td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">{row.nik_tersamar}</td>
                                    <td className="px-3 py-3 font-mono-num text-xs text-[#52525b]">
                                        {formatTanggal(row.tanggal_mulai)} - {formatTanggal(row.tanggal_selesai)}
                                    </td>
                                    <td className="px-3 py-3">
                                        <StatusBadge status={row.status_kontrak} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-3 md:hidden">
                    {penghuni.data.map((row, idx) => (
                        <div key={`${row.nomor_kontrak}-${idx}`} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">{row.kode_kamar}</p>
                                    <p className="font-medium">{row.nama_penyewa}</p>
                                </div>
                                <StatusBadge status={row.status_kontrak} />
                            </div>
                            <p className="mt-2 font-mono-num text-xs text-[#52525b]">
                                {row.nomor_kontrak} · {row.nik_tersamar}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="mt-4">
                    <Pagination links={penghuni.links} total={penghuni.total} />
                </div>
            </div>
        </AppLayout>
    );
}
