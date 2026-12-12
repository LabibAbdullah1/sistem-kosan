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
    nominal_bayar_awal: number | null;
    metode_bayar: string | null;
    bukti_bayar_path: string | null;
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
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [imageModal, setImageModal] = useState<PengajuanSewaItem | null>(null);

    const form = useForm<{
        unit_id: string;
        tanggal_mulai: string;
        tanggal_selesai: string;
        nominal_bayar_awal: string;
        metode_bayar: string;
        referensi_bukti: string;
        bukti_gambar: File | null;
        catatan_penyewa: string;
    }>({
        unit_id: '',
        tanggal_mulai: new Date().toISOString().slice(0, 10),
        tanggal_selesai: new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10),
        nominal_bayar_awal: '',
        metode_bayar: 'QRIS',
        referensi_bukti: '',
        bukti_gambar: null,
        catatan_penyewa: '',
    });

    const hasPending = pengajuanSewa.some((p) => p.status_pengajuan === 'MENUNGGU_KONFIRMASI');
    const dbError = (form.errors as Record<string, string>).database;

    function openBooking(kamar: KamarTersediaItem) {
        setSelectedKamar(kamar);
        setPreviewUrl(null);
        form.setData((prev) => ({
            ...prev,
            unit_id: String(kamar.unit_id),
            nominal_bayar_awal: String(kamar.harga_sewa_bulanan),
            bukti_gambar: null,
        }));
        form.clearErrors();
    }

    function handleFileChange(file: File | null) {
        form.setData('bukti_gambar', file);
        setPreviewUrl(file ? URL.createObjectURL(file) : null);
    }

    function submitBooking(e: FormEvent) {
        e.preventDefault();
        form.post('/tenant/pemesanan-kamar', {
            forceFormData: true,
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
                                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="flex items-start gap-3">
                                    {item.bukti_bayar_path ? (
                                        <button
                                            type="button"
                                            onClick={() => setImageModal(item)}
                                            aria-label={`Perbesar bukti ${item.kode_pengajuan}`}
                                            className="shrink-0 overflow-hidden rounded-[5px] border border-[#e4e4e7] bg-[#fafafa]"
                                        >
                                            <img
                                                src={`/tenant/pemesanan-kamar/${item.pengajuan_sewa_id}/bukti`}
                                                alt={`Bukti ${item.kode_pengajuan}`}
                                                className="h-16 w-16 object-cover"
                                            />
                                        </button>
                                    ) : null}
                                    <div>
                                        <p className="font-mono-num text-xs text-[#8e8ea0]">{item.kode_pengajuan}</p>
                                        <p className="font-medium text-[#000000]">
                                            {item.unit?.kode_unit} - {item.unit?.nama_unit}
                                        </p>
                                        <p className="font-mono-num text-xs text-[#52525b]">
                                            {formatTanggal(item.tanggal_mulai)} - {formatTanggal(item.tanggal_selesai)}
                                            {item.nominal_bayar_awal ? ` · Bayar awal ${formatRupiah(item.nominal_bayar_awal)}` : ''}
                                        </p>
                                        {item.catatan_admin ? (
                                            <p className="mt-1 text-xs text-[#52525b]">Catatan admin: {item.catatan_admin}</p>
                                        ) : null}
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {item.bukti_bayar_path ? (
                                        <button
                                            type="button"
                                            onClick={() => setImageModal(item)}
                                            className="inline-flex min-h-[36px] items-center rounded-[5px] border border-[#e4e4e7] px-3 text-xs font-medium hover:bg-[#f4f4f6]"
                                        >
                                            Lihat gambar
                                        </button>
                                    ) : null}
                                    <StatusBadge status={item.status_pengajuan} />
                                </div>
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

            {imageModal ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-lg rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <div>
                                <h2 className="text-base font-semibold">Bukti bayar awal {imageModal.kode_pengajuan}</h2>
                                <p className="font-mono-num text-xs text-[#52525b]">
                                    {imageModal.unit?.kode_unit} · {formatRupiah(imageModal.nominal_bayar_awal ?? 0)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setImageModal(null)}
                                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] text-[#52525b] hover:bg-[#f4f4f6]"
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>
                        <img
                            src={`/tenant/pemesanan-kamar/${imageModal.pengajuan_sewa_id}/bukti`}
                            alt={`Bukti ${imageModal.kode_pengajuan}`}
                            className="max-h-[65vh] w-full rounded-[5px] border border-[#e4e4e7] object-contain"
                        />
                    </div>
                </div>
            ) : null}

            {selectedKamar ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
                    <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6">
                        <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                            <div>
                                <h2 className="text-lg font-semibold">Pesan kamar &amp; unggah bukti bayar</h2>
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

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Nominal bayar awal</label>
                                    <input
                                        type="number"
                                        value={form.data.nominal_bayar_awal}
                                        onChange={(e) => form.setData('nominal_bayar_awal', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                    />
                                    {form.errors.nominal_bayar_awal ? (
                                        <p className="mt-1 text-xs text-rose-700">{form.errors.nominal_bayar_awal}</p>
                                    ) : null}
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium">Metode bayar</label>
                                    <select
                                        value={form.data.metode_bayar}
                                        onChange={(e) => form.setData('metode_bayar', e.target.value)}
                                        className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                    >
                                        <option value="QRIS">QRIS</option>
                                        <option value="TRANSFER_BANK">Transfer bank</option>
                                        <option value="VIRTUAL_ACCOUNT">Virtual account</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Referensi / catatan transfer</label>
                                <input
                                    type="text"
                                    value={form.data.referensi_bukti}
                                    onChange={(e) => form.setData('referensi_bukti', e.target.value)}
                                    placeholder="DP Sewa Bulan Pertama"
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Foto / screenshot bukti pembayaran</label>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                                    className="block w-full rounded-[5px] border border-[#e4e4e7] p-2 text-sm"
                                />
                                {form.errors.bukti_gambar ? (
                                    <p className="mt-1 text-xs text-rose-700">{form.errors.bukti_gambar}</p>
                                ) : null}
                                {previewUrl ? (
                                    <img
                                        src={previewUrl}
                                        alt="Pratinjau bukti pembayaran awal"
                                        className="mt-3 max-h-40 w-full rounded-[5px] border border-[#e4e4e7] object-contain"
                                    />
                                ) : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Catatan untuk pengelola</label>
                                <textarea
                                    rows={2}
                                    value={form.data.catatan_penyewa}
                                    onChange={(e) => form.setData('catatan_penyewa', e.target.value)}
                                    placeholder="Rencana masuk tanggal 1"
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
                                    {form.processing ? 'Mengirim...' : 'Kirim pemesanan & bukti'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </AppLayout>
    );
}
