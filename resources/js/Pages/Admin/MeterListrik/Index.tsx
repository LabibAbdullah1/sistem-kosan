import { useEffect, useState, type FormEvent } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import { formatAngka, formatRupiah, formatTanggal } from '@/lib/format';
import type { Paginated } from '@/types';

interface MeterRow {
    meter_id: number;
    periode_bulan: string;
    meter_awal: number;
    meter_akhir: number;
    pemakaian_kwh: number;
    tanggal_catat: string;
    unit?: { kode_unit: string; nama_unit: string; tarif_kwh: number };
    pencatat?: { nama_lengkap: string };
}

interface Props {
    meters: Paginated<MeterRow>;
    kamarOptions: Array<{ unit_id: number; kode_unit: string; nama_unit: string; tarif_kwh: number }>;
    lastMeters: Record<number, { periode_bulan: string; meter_akhir: number }>;
    filters: { periode_bulan: string };
}

export default function MeterListrikIndex({ meters, kamarOptions, lastMeters, filters }: Props) {
    const [periodeFilter, setPeriodeFilter] = useState(filters.periode_bulan ?? '');
    const initialUnitId = kamarOptions[0]?.unit_id ? String(kamarOptions[0].unit_id) : '';

    const form = useForm({
        unit_id: initialUnitId,
        periode_bulan: new Date().toISOString().slice(0, 7),
        meter_awal: initialUnitId && lastMeters[Number(initialUnitId)] ? String(lastMeters[Number(initialUnitId)].meter_akhir) : '0',
        meter_akhir: '',
        tanggal_catat: new Date().toISOString().slice(0, 10),
    });

    const dbError = (form.errors as Record<string, string>).database;
    const selectedKamar = kamarOptions.find((u) => String(u.unit_id) === form.data.unit_id);
    const prevReading = form.data.unit_id ? lastMeters[Number(form.data.unit_id)] : undefined;

    useEffect(() => {
        if (!form.data.unit_id) return;
        const last = lastMeters[Number(form.data.unit_id)];
        form.setData('meter_awal', last ? String(last.meter_akhir) : '0');
    }, [form.data.unit_id]);

    const awalNum = Number(form.data.meter_awal || 0);
    const akhirNum = Number(form.data.meter_akhir || 0);
    const pemakaianPreview = form.data.meter_akhir !== '' && akhirNum >= awalNum ? akhirNum - awalNum : null;
    const estimasiBiaya = pemakaianPreview !== null && selectedKamar ? pemakaianPreview * selectedKamar.tarif_kwh : null;

    function submitMeter(e: FormEvent) {
        e.preventDefault();
        form.post('/admin/meter-listrik', {
            onSuccess: () => form.reset('meter_akhir'),
        });
    }

    function applyFilter(e: FormEvent) {
        e.preventDefault();
        router.get('/admin/meter-listrik', { periode_bulan: periodeFilter }, { preserveState: true, replace: true });
    }

    return (
        <AppLayout
            title="Meter listrik bulanan"
            subtitle="Catat angka meteran kWh kamar setiap bulan untuk menghitung tagihan listrik otomatis."
        >
            <Head title="Meter listrik" />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                    <h2 className="mb-1 text-base font-semibold text-[#000000]">Catat meter baru</h2>
                    <p className="mb-4 text-xs text-[#52525b]">
                        Masukkan angka yang tertera pada kWh-meter kamar bulan ini. Pemakaian dihitung dari selisih meter akhir dikurangi meter awal.
                    </p>

                    {dbError ? (
                        <div className="mb-4 rounded-[5px] border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
                            {dbError}
                        </div>
                    ) : null}

                    <form onSubmit={submitMeter} className="space-y-4">
                        <div>
                            <label className="mb-1 block text-sm font-medium">Kamar</label>
                            <select
                                value={form.data.unit_id}
                                onChange={(e) => form.setData('unit_id', e.target.value)}
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                            >
                                {kamarOptions.map((u) => (
                                    <option key={u.unit_id} value={u.unit_id}>
                                        {u.kode_unit} - {u.nama_unit}
                                    </option>
                                ))}
                            </select>
                            {prevReading ? (
                                <p className="mt-1 font-mono-num text-xs text-[#52525b]">
                                    Catatan terakhir ({prevReading.periode_bulan}): {formatAngka(prevReading.meter_akhir)} kWh
                                </p>
                            ) : (
                                <p className="mt-1 text-xs text-[#8e8ea0]">Belum ada riwayat meter sebelumnya.</p>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Periode tagih</label>
                                <input
                                    type="month"
                                    value={form.data.periode_bulan}
                                    onChange={(e) => form.setData('periode_bulan', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                />
                                {form.errors.periode_bulan ? (
                                    <p className="mt-1 text-xs text-rose-700">{form.errors.periode_bulan}</p>
                                ) : null}
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium">Tanggal catat</label>
                                <input
                                    type="date"
                                    value={form.data.tanggal_catat}
                                    onChange={(e) => form.setData('tanggal_catat', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Meter awal (kWh)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={form.data.meter_awal}
                                    onChange={(e) => form.setData('meter_awal', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                />
                                <p className="mt-1 text-[11px] text-[#8e8ea0]">Otomatis dari meter akhir lalu</p>
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium">Meter akhir (kWh)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={form.data.meter_akhir}
                                    onChange={(e) => form.setData('meter_akhir', e.target.value)}
                                    placeholder="Angka di meteran"
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                />
                                <p className="mt-1 text-[11px] text-[#8e8ea0]">Tidak boleh &lt; meter awal</p>
                            </div>
                        </div>

                        {pemakaianPreview !== null && estimasiBiaya !== null ? (
                            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#fafafa] p-3 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-[#52525b]">Pemakaian bulan ini</span>
                                    <span className="font-mono-num font-semibold text-[#000000]">
                                        {formatAngka(pemakaianPreview)} kWh
                                    </span>
                                </div>
                                <div className="mt-1 flex justify-between">
                                    <span className="text-[#52525b]">
                                        Estimasi biaya ({formatRupiah(selectedKamar?.tarif_kwh ?? 0)}/kWh)
                                    </span>
                                    <span className="font-mono-num font-semibold text-[#000000]">
                                        {formatRupiah(estimasiBiaya)}
                                    </span>
                                </div>
                            </div>
                        ) : null}

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="min-h-[44px] w-full rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                        >
                            {form.processing ? 'Menyimpan...' : 'Simpan pencatatan'}
                        </button>
                    </form>
                </div>

                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6 lg:col-span-2">
                    <form onSubmit={applyFilter} className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <h2 className="text-base font-semibold text-[#000000]">Riwayat pencatatan</h2>
                        <div className="flex gap-2">
                            <input
                                type="month"
                                value={periodeFilter}
                                onChange={(e) => setPeriodeFilter(e.target.value)}
                                className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                            />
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
                                    <th className="px-3 py-3">Periode</th>
                                    <th className="px-3 py-3">Kamar</th>
                                    <th className="px-3 py-3 text-right">Awal</th>
                                    <th className="px-3 py-3 text-right">Akhir</th>
                                    <th className="px-3 py-3 text-right">Pemakaian</th>
                                    <th className="px-3 py-3 text-right">Estimasi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#e4e4e7]">
                                {meters.data.map((row) => (
                                    <tr key={row.meter_id} className="hover:bg-[#fafafa]">
                                        <td className="px-3 py-3 font-mono-num">{row.periode_bulan}</td>
                                        <td className="px-3 py-3">
                                            <p className="font-mono-num font-medium">{row.unit?.kode_unit}</p>
                                            <p className="text-xs text-[#52525b]">{formatTanggal(row.tanggal_catat)}</p>
                                        </td>
                                        <td className="px-3 py-3 text-right font-mono-num">{formatAngka(row.meter_awal)}</td>
                                        <td className="px-3 py-3 text-right font-mono-num">{formatAngka(row.meter_akhir)}</td>
                                        <td className="px-3 py-3 text-right font-mono-num font-medium">
                                            {formatAngka(row.pemakaian_kwh)} kWh
                                        </td>
                                        <td className="px-3 py-3 text-right font-mono-num text-[#52525b]">
                                            {formatRupiah((row.pemakaian_kwh ?? 0) * (row.unit?.tarif_kwh ?? 0))}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="space-y-3 md:hidden">
                        {meters.data.map((row) => (
                            <div key={row.meter_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                                <div className="flex items-center justify-between">
                                    <span className="font-mono-num font-medium">{row.unit?.kode_unit}</span>
                                    <span className="font-mono-num text-xs text-[#8e8ea0]">{row.periode_bulan}</span>
                                </div>
                                <div className="mt-2 flex justify-between text-xs text-[#52525b]">
                                    <span className="font-mono-num">
                                        {formatAngka(row.meter_awal)} -&gt; {formatAngka(row.meter_akhir)}
                                    </span>
                                    <span className="font-mono-num font-medium text-[#000000]">
                                        {formatAngka(row.pemakaian_kwh)} kWh
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-4">
                        <Pagination links={meters.links} total={meters.total} />
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
