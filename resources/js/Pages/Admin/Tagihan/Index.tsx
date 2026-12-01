import { useState, type FormEvent } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Printer, Search } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah, formatTanggal } from '@/lib/format';
import type { Paginated } from '@/types';

interface TagihanRow {
    tagihan_id: number;
    nomor_tagihan: string;
    periode_bulan: string;
    tanggal_jatuh_tempo: string;
    total_tagihan: number;
    total_terbayar: number;
    sisa_tagihan: number;
    status_tagihan: 'BELUM' | 'SEBAGIAN' | 'LUNAS';
    kontrak?: {
        nomor_kontrak: string;
        unit?: { kode_unit: string; nama_unit: string };
        penyewa?: { nama_lengkap: string };
    };
}

interface Props {
    tagihan: Paginated<TagihanRow>;
    filters: { periode_bulan: string; status_tagihan: string; search: string };
}

export default function TagihanIndex({ tagihan, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [periodeFilter, setPeriodeFilter] = useState(filters.periode_bulan ?? '');
    const [statusFilter, setStatusFilter] = useState(filters.status_tagihan ?? '');

    const generateForm = useForm({
        periode_bulan: new Date().toISOString().slice(0, 7),
    });

    function handleGenerate(e: FormEvent) {
        e.preventDefault();
        generateForm.post('/admin/tagihan/generate');
    }

    function applyFilter(e: FormEvent) {
        e.preventDefault();
        router.get(
            '/admin/tagihan',
            { search, periode_bulan: periodeFilter, status_tagihan: statusFilter },
            { preserveState: true, replace: true }
        );
    }

    return (
        <AppLayout
            title="Tagihan & pembayaran"
            subtitle="Terbitkan tagihan bulanan idempoten via sp_generate_tagihan_bulanan dan kelola cicilan."
        >
            <Head title="Tagihan bulanan" />

            <div className="mb-6 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={handleGenerate} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                    <div>
                        <label className="mb-1 block text-sm font-medium">Terbitkan tagihan periode</label>
                        <input
                            type="month"
                            value={generateForm.data.periode_bulan}
                            onChange={(e) => generateForm.setData('periode_bulan', e.target.value)}
                            className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={generateForm.processing}
                        className="min-h-[44px] rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                    >
                        {generateForm.processing ? 'Memproses...' : 'Generate tagihan bulanan'}
                    </button>
                    <p className="text-xs text-[#52525b]">
                        Eksekusi berulang pada periode yang sama tidak akan menggandakan tagihan.
                    </p>
                </form>
            </div>

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={applyFilter} className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-4">
                    <div className="relative sm:col-span-2">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8e8ea0]" strokeWidth={1.5} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nomor tagihan atau nama penyewa"
                            className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] pr-3 pl-9 text-sm"
                        />
                    </div>
                    <input
                        type="month"
                        value={periodeFilter}
                        onChange={(e) => setPeriodeFilter(e.target.value)}
                        className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                    />
                    <div className="flex gap-2">
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                        >
                            <option value="">Semua status</option>
                            <option value="BELUM">BELUM</option>
                            <option value="SEBAGIAN">SEBAGIAN</option>
                            <option value="LUNAS">LUNAS</option>
                        </select>
                        <button
                            type="submit"
                            className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium hover:bg-[#f4f4f6]"
                        >
                            Filter
                        </button>
                    </div>
                </form>

                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b]">
                                <th className="px-3 py-3">Nomor tagihan</th>
                                <th className="px-3 py-3">Penyewa & kamar</th>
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
                                        <p className="font-mono-num text-xs text-[#8e8ea0]">{row.periode_bulan}</p>
                                    </td>
                                    <td className="px-3 py-3">
                                        <p className="font-medium">{row.kontrak?.penyewa?.nama_lengkap ?? '-'}</p>
                                        <p className="font-mono-num text-xs text-[#52525b]">{row.kontrak?.unit?.kode_unit}</p>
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
                                            <Link
                                                href={`/admin/tagihan/${row.tagihan_id}`}
                                                className="inline-flex min-h-[36px] items-center rounded-[5px] border border-[#e4e4e7] px-3 text-xs font-medium hover:bg-[#f4f4f6]"
                                            >
                                                Detail & bayar
                                            </Link>
                                            <a
                                                href={`/admin/tagihan/${row.tagihan_id}/cetak`}
                                                target="_blank"
                                                rel="noreferrer"
                                                aria-label="Cetak invoice"
                                                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-[5px] border border-[#e4e4e7] text-[#52525b] hover:bg-[#f4f4f6] hover:text-[#000000]"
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
                                    <p className="font-medium">{row.kontrak?.penyewa?.nama_lengkap}</p>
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
                                <Link
                                    href={`/admin/tagihan/${row.tagihan_id}`}
                                    className="flex min-h-[44px] flex-1 items-center justify-center rounded-[5px] border border-[#e4e4e7] text-sm font-medium"
                                >
                                    Detail & bayar
                                </Link>
                                <a
                                    href={`/admin/tagihan/${row.tagihan_id}/cetak`}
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
        </AppLayout>
    );
}
