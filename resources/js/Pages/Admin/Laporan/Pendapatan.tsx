import { Head } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { formatRupiah } from '@/lib/format';

interface PendapatanRow {
    gedung_id: number;
    kode_gedung: string;
    nama_gedung: string;
    nama_pemilik: string;
    total_kamar: number;
    jumlah_tagihan: number;
    total_tagihan: number;
    total_pendapatan_terbayar: number;
    total_piutang: number;
    peringkat_pendapatan: number;
}

interface Props {
    rows: PendapatanRow[];
}

export default function PendapatanLaporan({ rows }: Props) {
    const maxPendapatan = Math.max(...rows.map((r) => Number(r.total_pendapatan_terbayar ?? 0)), 1);

    return (
        <AppLayout
            title="Peringkat pendapatan properti"
            subtitle="Peringkat gedung berdasarkan total pendapatan terbayar dari vw_peringkat_pendapatan_properti (koneksi kos_laporan)."
        >
            <Head title="Peringkat pendapatan properti" />

            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-[#e4e4e7] bg-[#fafafa] text-xs font-medium text-[#52525b]">
                                <th className="px-3 py-3">Peringkat</th>
                                <th className="px-3 py-3">Gedung</th>
                                <th className="px-3 py-3">Pemilik</th>
                                <th className="px-3 py-3 text-right">Kamar</th>
                                <th className="px-3 py-3 text-right">Total tagihan</th>
                                <th className="px-3 py-3 text-right">Pendapatan terbayar</th>
                                <th className="px-3 py-3 text-right">Sisa piutang</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e4e4e7]">
                            {rows.map((row) => {
                                const terbayar = Number(row.total_pendapatan_terbayar ?? 0);
                                const barPct = Math.round((terbayar / maxPendapatan) * 100);
                                return (
                                    <tr key={row.gedung_id} className="hover:bg-[#fafafa]">
                                        <td className="px-3 py-3 font-mono-num font-semibold text-[#000000]">
                                            #{row.peringkat_pendapatan}
                                        </td>
                                        <td className="px-3 py-3">
                                            <p className="font-medium text-[#000000]">{row.nama_gedung}</p>
                                            <p className="font-mono-num text-xs text-[#8e8ea0]">{row.kode_gedung}</p>
                                        </td>
                                        <td className="px-3 py-3 text-[#52525b]">{row.nama_pemilik}</td>
                                        <td className="px-3 py-3 text-right font-mono-num">{row.total_kamar}</td>
                                        <td className="px-3 py-3 text-right font-mono-num text-[#52525b]">
                                            {formatRupiah(row.total_tagihan)}
                                        </td>
                                        <td className="px-3 py-3 text-right">
                                            <div className="inline-flex flex-col items-end gap-1">
                                                <span className="font-mono-num font-semibold text-[#000000]">
                                                    {formatRupiah(terbayar)}
                                                </span>
                                                <div className="h-1.5 w-28 overflow-hidden rounded-[5px] bg-[#f4f4f6]">
                                                    <div
                                                        className="h-full bg-[#8e8ea0]"
                                                        style={{ width: `${barPct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-3 py-3 text-right font-mono-num text-[#52525b]">
                                            {formatRupiah(row.total_piutang)}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="space-y-3 md:hidden">
                    {rows.map((row) => (
                        <div key={row.gedung_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">
                                        Peringkat #{row.peringkat_pendapatan} · {row.kode_gedung}
                                    </p>
                                    <p className="font-medium text-[#000000]">{row.nama_gedung}</p>
                                </div>
                                <span className="font-mono-num text-xs text-[#52525b]">{row.total_kamar} kamar</span>
                            </div>
                            <div className="mt-3 flex justify-between text-xs">
                                <span className="text-[#52525b]">Pendapatan terbayar</span>
                                <span className="font-mono-num font-semibold text-[#000000]">
                                    {formatRupiah(row.total_pendapatan_terbayar)}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
