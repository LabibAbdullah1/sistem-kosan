import { useState, type FormEvent } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { X } from 'lucide-react';
import AppLayout from '@/Layouts/AppLayout';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah, formatTanggal } from '@/lib/format';

interface KamarTersediaItem {
    unit_id: number;
    kode_unit: string;
    nama_unit: string;
    harga_sewa_bulanan: number;
    tarif_kwh: number;
    luas_m2: number | null;
    parent?: {
        nama_unit: string;
        parent?: { nama_unit: string };
    };
    fasilitas?: Array<{ fasilitas_id: number; nama_fasilitas: string }>;
}

interface PengajuanSewaItem {
    pengajuan_sewa_id: number;
    kode_pengajuan: string;
    tanggal_mulai: string;
    tanggal_selesai: string;
    status_pengajuan: 'MENUNGGU_KONFIRMASI' | 'DISETUJUI' | 'DITOLAK';
    catatan_admin: string | null;
    unit?: { kode_unit: string; nama_unit: string; harga_sewa_bulanan: number };
}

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
    kamarTersedia: KamarTersediaItem[];
    pengajuanSewa: PengajuanSewaItem[];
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

export default function TenantDashboard({
    penyewa,
    kontrakAktif,
    kamarTersedia,
    pengajuanSewa,
    tagihanTerbaru,
    totalBelumLunas,
}: Props) {
    const [selectedKamar, setSelectedKamar] = useState<KamarTersediaItem | null>(null);

    const form = useForm({
        unit_id: '',
        tanggal_mulai: new Date().toISOString().slice(0, 10),
        tanggal_selesai: new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10),
        catatan_penyewa: '',
    });

    const hasPending = pengajuanSewa.some((p) => p.status_pengajuan === 'MENUNGGU_KONFIRMASI');
    const dbError = (form.errors as Record<string, string>).database;

    function openBooking(kamar: KamarTersediaItem) {
        setSelectedKamar(kamar);
        form.setData((prev) => ({
            ...prev,
            unit_id: String(kamar.unit_id),
        }));
        form.clearErrors();
    }

    function submitBooking(e: FormEvent) {
        e.preventDefault();
        form.post('/tenant/pemesanan-kamar', {
            onSuccess: () => setSelectedKamar(null),
        });
    }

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
                            : 'Belum memiliki kontrak aktif'}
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
            ) : (
                <div className="mt-6 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                    <div className="mb-4 border-b border-[#e4e4e7] pb-3">
                        <h2 className="text-base font-semibold text-[#000000]">Pilih &amp; pesan kamar tersedia</h2>
                        <p className="mt-1 text-sm text-[#52525b]">
                            Satu akun hanya dapat menyewa satu kamar. Pengajuan Anda akan dikonfirmasi oleh admin sebelum kontrak aktif.
                        </p>
                    </div>

                    {kamarTersedia.length === 0 ? (
                        <p className="text-sm text-[#8e8ea0]">Saat ini belum ada kamar berstatus tersedia.</p>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {kamarTersedia.map((kamar) => (
                                <div
                                    key={kamar.unit_id}
                                    className="flex flex-col justify-between rounded-[5px] border border-[#e4e4e7] bg-[#fafafa] p-4"
                                >
                                    <div>
                                        <p className="font-mono-num text-xs text-[#8e8ea0]">{kamar.kode_unit}</p>
                                        <p className="mt-1 font-semibold text-[#000000]">{kamar.nama_unit}</p>
                                        <p className="mt-1 text-xs text-[#52525b]">
                                            {kamar.parent?.parent?.nama_unit ?? '-'} · {kamar.parent?.nama_unit ?? '-'}
                                        </p>
                                        <p className="mt-3 font-mono-num text-base font-semibold text-[#000000]">
                                            {formatRupiah(kamar.harga_sewa_bulanan)}/bln
                                        </p>
                                        <p className="font-mono-num text-xs text-[#52525b]">
                                            {kamar.luas_m2 ? `${kamar.luas_m2} m2 · ` : ''}
                                            {formatRupiah(kamar.tarif_kwh)}/kWh
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={hasPending}
                                        onClick={() => openBooking(kamar)}
                                        className="mt-4 min-h-[44px] w-full rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488] disabled:opacity-50"
                                    >
                                        {hasPending ? 'Menunggu konfirmasi' : 'Ajukan sewa kamar'}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {pengajuanSewa.length > 0 ? (
                <div className="mt-6 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                    <h2 className="mb-4 text-base font-semibold">Riwayat pengajuan pemesanan kamar</h2>
                    <div className="divide-y divide-[#e4e4e7]">
                        {pengajuanSewa.map((item) => (
                            <div
                                key={item.pengajuan_sewa_id}
                                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div>
                                    <p className="font-mono-num text-xs text-[#8e8ea0]">{item.kode_pengajuan}</p>
                                    <p className="font-medium text-[#000000]">
                                        {item.unit?.kode_unit} - {item.unit?.nama_unit}
                                    </p>
                                    <p className="font-mono-num text-xs text-[#52525b]">
                                        {formatTanggal(item.tanggal_mulai)} - {formatTanggal(item.tanggal_selesai)}
                                    </p>
                                    {item.catatan_admin ? (
                                        <p className="mt-1 text-xs text-[#52525b]">Catatan admin: {item.catatan_admin}</p>
                                    ) : null}
                                </div>
                                <StatusBadge status={item.status_pengajuan} />
                            </div>
                        ))}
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

            {selectedKamar ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="w-full max-w-md rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <div>
                                <h2 className="text-lg font-semibold">Ajukan sewa kamar</h2>
                                <p className="font-mono-num text-xs text-[#52525b]">
                                    {selectedKamar.kode_unit} · {formatRupiah(selectedKamar.harga_sewa_bulanan)}/bln
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedKamar(null)}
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

                        <form onSubmit={submitBooking} className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Tanggal mulai</label>
                                    <input
                                        type="date"
                                        value={form.data.tanggal_mulai}
                                        onChange={(e) => form.setData('tanggal_mulai', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Tanggal selesai</label>
                                    <input
                                        type="date"
                                        value={form.data.tanggal_selesai}
                                        onChange={(e) => form.setData('tanggal_selesai', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                    {form.errors.tanggal_selesai ? (
                                        <p className="mt-1 text-xs text-rose-700">{form.errors.tanggal_selesai}</p>
                                    ) : null}
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Catatan untuk pengelola</label>
                                <textarea
                                    rows={2}
                                    value={form.data.catatan_penyewa}
                                    onChange={(e) => form.setData('catatan_penyewa', e.target.value)}
                                    placeholder="Rencana masuk tanggal 1, butuh parkir motor"
                                    className="w-full rounded-[5px] border border-[#e4e4e7] p-3 text-sm"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setSelectedKamar(null)}
                                    className="min-h-[44px] rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="min-h-[44px] rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                                >
                                    {form.processing ? 'Mengirim...' : 'Kirim pengajuan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </AppLayout>
    );
}
