import { useState, type FormEvent } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import type { Paginated } from '@/types';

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

interface Props {
    rows: Paginated<OkupansiRow>;
    filters: { gedung: string };
}

export default function OkupansiLaporan({ rows, filters }: Props) {
    const [gedung, setGedung] = useState(filters.gedung ?? '');

    function applyFilter(e: FormEvent) {
        e.preventDefault();
        router.get('/admin/laporan/okupansi', { gedung }, { preserveState: true, replace: true });
    }

    return (
        <AppLayout
            title="Laporan okupansi properti"
            subtitle="Agregasi tingkat hunian gedung dan lantai dari vw_okupansi_properti (koneksi kos_laporan)."
        >
            <Head title="Laporan okupansi" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <form onSubmit={applyFilter} className="mb-4 flex flex-col gap-2 sm:flex-row">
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
                                <th className="px-3 py-3">Gedung</th>
                                <th className="px-3 py-3">Lantai</th>
                                <th className="px-3 py-3 text-right">Total</th>
                                <th className="px-3 py-3 text-right">Terisi</th>
                                <th className="px-3 py-3 text-right">Kosong</th>
                                <th className="px-3 py-3 text-right">Perbaikan</th>
                                <th className="px-3 py-3 text-right">Okupansi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {rows.data.map((row) => {
                                const pct = Number(row.persentase_okupansi ?? 0);
                                return (
                                    <tr key={`${row.gedung_id}-${row.lantai_id}`} className="hover:bg-[#fafafa]">
                                        <td className="px-3 py-3 font-medium">{row.nama_gedung}</td>
                                        <td className="px-3 py-3 text-[#52525b]">{row.nama_lantai}</td>
                                        <td className="px-3 py-3 text-right font-mono-num">{row.total_kamar}</td>
                                        <td className="px-3 py-3 text-right font-mono-num font-medium">{row.kamar_terisi}</td>
                                        <td className="px-3 py-3 text-right font-mono-num text-[#52525b]">{row.kamar_kosong}</td>
                                        <td className="px-3 py-3 text-right font-mono-num text-[#52525b]">{row.kamar_perbaikan}</td>
                                        <td className="px-3 py-3 text-right">
                                            <div className="inline-flex items-center gap-2">
                                                <div className="h-2 w-20 overflow-hidden rounded-[5px] bg-[#f4f4f6]">
                                                    <div
                                                        className="h-full bg-[#8e8ea0]"
                                                        style={{ width: `${Math.min(100, pct)}%` }}
                                                    />
                                                </div>
                                                <span className="font-mono-num text-xs font-medium">{pct}%</span>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-3 md:hidden">
                    {rows.data.map((row) => (
                        <div key={`${row.gedung_id}-${row.lantai_id}`} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <p className="font-medium">{row.nama_gedung}</p>
                            <p className="text-xs text-[#52525b]">{row.nama_lantai}</p>
                            <div className="mt-2 flex justify-between font-mono-num text-xs">
                                <span>Terisi {row.kamar_terisi}/{row.total_kamar}</span>
                                <span className="font-medium">{Number(row.persentase_okupansi ?? 0)}%</span>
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
