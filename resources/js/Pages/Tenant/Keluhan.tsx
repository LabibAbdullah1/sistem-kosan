import { type FormEvent } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Pagination from '@/Components/Pagination';
import StatusBadge from '@/Components/StatusBadge';
import { formatTanggal } from '@/lib/format';
import type { Paginated } from '@/types';

interface KeluhanRow {
    keluhan_id: number;
    kode_tiket: string;
    kategori_keluhan: string;
    judul_keluhan: string;
    deskripsi_keluhan: string;
    prioritas: string;
    status_keluhan: string;
    catatan_penanganan: string | null;
    dibuat_pada: string;
    kontrak?: { nomor_kontrak: string; unit?: { kode_unit: string } };
}

interface Props {
    keluhan: Paginated<KeluhanRow>;
    kontrakOptions: Array<{
        kontrak_id: number;
        nomor_kontrak: string;
        status_kontrak: string;
        unit: { kode_unit: string; nama_unit: string };
    }>;
}

export default function TenantKeluhan({ keluhan, kontrakOptions }: Props) {
    const form = useForm({
        kontrak_id: kontrakOptions[0]?.kontrak_id ? String(kontrakOptions[0].kontrak_id) : '',
        kategori_keluhan: 'AC_ELEKTRONIK',
        judul_keluhan: '',
        deskripsi_keluhan: '',
        prioritas: 'SEDANG',
    });

    const dbError = (form.errors as Record<string, string>).database;

    function submitKeluhan(e: FormEvent) {
        e.preventDefault();
        form.post('/tenant/keluhan', {
            onSuccess: () => form.reset('judul_keluhan', 'deskripsi_keluhan'),
        });
    }

    return (
        <AppLayout
            title="Tiket keluhan & perbaikan"
            subtitle="Ajukan kendala fasilitas kamar melalui sp_penyewa_ajukan_keluhan."
        >
            <Head title="Keluhan penghuni" />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                    <h2 className="mb-4 text-base font-semibold">Buat tiket keluhan</h2>

                    {dbError ? (
                        <div className="mb-4 rounded-[5px] border border-rose-300 bg-rose-50 p-3 text-sm text-rose-800">
                            {dbError}
                        </div>
                    ) : null}

                    <form onSubmit={submitKeluhan} className="space-y-4">
                        <div>
                            <label className="mb-1 block text-sm font-medium">Kontrak & kamar</label>
                            <select
                                value={form.data.kontrak_id}
                                onChange={(e) => form.setData('kontrak_id', e.target.value)}
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                            >
                                {kontrakOptions.map((k) => (
                                    <option key={k.kontrak_id} value={k.kontrak_id}>
                                        {k.unit.kode_unit} · {k.nomor_kontrak} ({k.status_kontrak})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Kategori</label>
                                <select
                                    value={form.data.kategori_keluhan}
                                    onChange={(e) => form.setData('kategori_keluhan', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                >
                                    <option value="LISTRIK_AIR">Listrik & air</option>
                                    <option value="AC_ELEKTRONIK">AC & elektronik</option>
                                    <option value="FURNITUR_BANGUNAN">Furnitur & bangunan</option>
                                    <option value="KEBERSIHAN_KEAMANAN">Kebersihan & keamanan</option>
                                    <option value="LAINNYA">Lainnya</option>
                                </select>
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium">Prioritas</label>
                                <select
                                    value={form.data.prioritas}
                                    onChange={(e) => form.setData('prioritas', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                >
                                    <option value="RENDAH">Rendah</option>
                                    <option value="SEDANG">Sedang</option>
                                    <option value="TINGGI">Tinggi</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Judul keluhan</label>
                            <input
                                type="text"
                                value={form.data.judul_keluhan}
                                onChange={(e) => form.setData('judul_keluhan', e.target.value)}
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Deskripsi</label>
                            <textarea
                                rows={3}
                                value={form.data.deskripsi_keluhan}
                                onChange={(e) => form.setData('deskripsi_keluhan', e.target.value)}
                                className="w-full rounded-[5px] border border-[#e4e4e7] p-3 text-sm"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="min-h-[44px] w-full rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                        >
                            {form.processing ? 'Mengirim...' : 'Kirim keluhan'}
                        </button>
                    </form>
                </div>

                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6 lg:col-span-2">
                    <h2 className="mb-4 text-base font-semibold">Riwayat tiket saya</h2>
                    <div className="space-y-3">
                        {keluhan.data.map((row) => (
                            <div key={row.keluhan_id} className="rounded-[5px] border border-[#e4e4e7] p-4">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                        <p className="font-mono-num text-xs text-[#8e8ea0]">
                                            {row.kode_tiket} · {formatTanggal(row.dibuat_pada)}
                                        </p>
                                        <p className="font-medium text-[#000000]">{row.judul_keluhan}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <StatusBadge status={row.prioritas} />
                                        <StatusBadge status={row.status_keluhan} />
                                    </div>
                                </div>
                                <p className="mt-2 text-sm text-[#52525b]">{row.deskripsi_keluhan}</p>
                                {row.catatan_penanganan ? (
                                    <p className="mt-2 rounded-[5px] bg-[#fafafa] p-2 text-xs text-[#000000]">
                                        Catatan petugas: {row.catatan_penanganan}
                                    </p>
                                ) : null}
                            </div>
                        ))}
                        {keluhan.data.length === 0 ? (
                            <p className="text-sm text-[#8e8ea0]">Belum ada tiket keluhan.</p>
                        ) : null}
                    </div>
                    <div className="mt-4">
                        <Pagination links={keluhan.links} total={keluhan.total} />
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
