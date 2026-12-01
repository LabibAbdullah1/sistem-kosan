import { useState, type FormEvent } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import { formatAngka, formatRupiah } from '@/lib/format';
import type { Paginated } from '@/types';

interface ListrikRow {
    meter_id: number;
    periode_bulan: string;
    nama_gedung: string | null;
    nama_lantai: string | null;
    kode_kamar: string;
    nama_kamar: string;
    meter_awal: number;
    meter_akhir: number;
    pemakaian_kwh: number;
    tarif_kwh: number;
    estimasi_biaya_listrik: number;
}

interface Props {
    rows: Paginated<ListrikRow>;
    filters: { periode_bulan: string; gedung: string };
}

export default function ListrikLaporan({ rows, filters }: Props) {
    const [periode, setPeriode] = useState(filters.periode_bulan ?? '');
    const [gedung, setGedung] = useState(filters.gedung ?? '');

    function applyFilter(e: FormEvent) {
        e.preventDefault();
        router.get(
            '/admin/laporan/listrik',
            { periode_bulan: periode, gedung },
            { preserveState: true, replace: true }
        );
    }

    return (
        <AppLayout
            title="Laporan pemakaian listrik"
            subtitle="Rekap konsumsi kWh dan estimasi biaya per kamar dari vw_pemakaian_listrik_bulanan."
        >
            <Head title="Laporan listrik" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={applyFilter} className="mb-4 flex flex-col gap-2 sm:flex-row">
                    <input
                        type="month"
                        value={periode}
                        onChange={(e) => setPeriode(e.target.value)}
                        className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                    />
                    <input
                        type="text"
                        value={gedung}
                        onChange={(e) => setGedung(e.target.value)}
                        placeholder="Filter nama gedung"
                        className="min-h-[44px] flex-1 rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                    />
                    <button
                        type="submit"
                        className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium hover:bg-[#f4f4f6]"
                    >
                        Filter
                    </button>
                </form>

                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b]">
                                <th className="px-3 py-3">Periode</th>
                                <th className="px-3 py-3">Gedung / kamar</th>
                                <th className="px-3 py-3 text-right">Awal</th>
                                <th className="px-3 py-3 text-right">Akhir</th>
                                <th className="px-3 py-3 text-right">Pemakaian</th>
                                <th className="px-3 py-3 text-right">Estimasi biaya</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {rows.data.map((row) => (
                                <tr key={row.meter_id} className="hover:bg-[#fafafa]">
                                    <td className="px-3 py-3 font-mono-num">{row.periode_bulan}</td>
                                    <td className="px-3 py-3">
                                        <p className="font-mono-num font-medium">{row.kode_kamar}</p>
                                        <p className="text-xs text-[#52525b]">{row.nama_gedung ?? '-'}</p>
                                    </td>
                                    <td className="px-3 py-3 text-right font-mono-num">{formatAngka(row.meter_awal)}</td>
                                    <td className="px-3 py-3 text-right font-mono-num">{formatAngka(row.meter_akhir)}</td>
                                    <td className="px-3 py-3 text-right font-mono-num font-medium">
                                        {formatAngka(row.pemakaian_kwh)} kWh
                                    </td>
                                    <td className="px-3 py-3 text-right font-mono-num font-medium">
                                        {formatRupiah(row.estimasi_biaya_listrik)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-3 md:hidden">
                    {rows.data.map((row) => (
                        <div key={row.meter_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex justify-between">
                                <span className="font-mono-num font-medium">{row.kode_kamar}</span>
                                <span className="font-mono-num text-xs text-[#8e8ea0]">{row.periode_bulan}</span>
                            </div>
                            <div className="mt-2 flex justify-between font-mono-num text-xs">
                                <span>{formatAngka(row.pemakaian_kwh)} kWh</span>
                                <span className="font-medium">{formatRupiah(row.estimasi_biaya_listrik)}</span>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-4">
                    <Pagination links={rows.links} total={rows.total} />
                </div>
            </div>
        </AppLayout>
    );
}
