import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { Building2, FileCheck2, Menu, Receipt, ShieldCheck, Users, X, Zap } from 'lucide-react';
import StatusBadge from '@/Components/StatusBadge';
import { formatRupiah } from '@/lib/format';

interface KamarItem {
    unit_id: number;
    kode_unit: string;
    nama_unit: string;
    harga_sewa_bulanan: number;
    tarif_kwh: number;
    luas_m2: number | null;
    status_unit: 'TERSEDIA' | 'TERISI' | 'PERBAIKAN' | 'NONAKTIF';
    parent?: {
        nama_unit: string;
        parent?: {
            nama_unit: string;
            alamat_lengkap: string | null;
        };
    };
    fasilitas?: Array<{ fasilitas_id: number; nama_fasilitas: string }>;
}

interface Props {
    statistik: {
        total_gedung: number;
        kamar_tersedia: number;
        total_kamar: number;
        kamar_terisi: number;
    };
    kamarUnggulan: KamarItem[];
    dashboardUrl: string | null;
}

const FITUR_INTI = [
    {
        icon: FileCheck2,
        judul: 'Kontrak bebas bentrok kamar',
        deskripsi:
            'Penguncian baris kamar saat pembuatan kontrak mencegah dua penyewa menempati kamar yang sama pada rentang tanggal yang bertabrakan.',
    },
    {
        icon: Zap,
        judul: 'Pencatatan meter listrik tervalidasi',
        deskripsi:
            'Angka meter akhir dan pemakaian kWh dihitung otomatis per periode bulanan dengan penolakan angka meter mundur.',
    },
    {
        icon: Receipt,
        judul: 'Tagihan prorata dan cicilan tercatat',
        deskripsi:
            'Sewa bulan pertama dihitung proporsional harian, digabung dengan listrik dan fasilitas, serta mendukung pembayaran cicilan hingga lunas.',
    },
    {
        icon: Users,
        judul: 'Portal terpisah untuk 4 peran',
        deskripsi:
            'Admin, operator, pemilik properti, dan penyewa masing-masing melihat data sesuai hak aksesnya tanpa kebocoran informasi.',
    },
];

const PERAN_PORTAL = [
    {
        peran: 'PENGELOLA & OPERATOR',
        judul: 'Operasional harian terpusat',
        poin: [
            'Kelola gedung, lantai, kamar, dan tarif kWh',
            'Terbitkan tagihan bulanan secara idempoten',
            'Terima pembayaran cicilan dan cetak kwitansi',
            'Tindak lanjuti tiket keluhan fasilitas kamar',
        ],
    },
    {
        peran: 'PEMILIK PROPERTI',
        judul: 'Pantau properti milik sendiri',
        poin: [
            'Lihat daftar penghuni khusus properti sendiri',
            'Pantau status kontrak aktif dan masa berlaku',
            'Data sensitif penyewa tersamar otomatis',
        ],
    },
    {
        peran: 'PENYEWA',
        judul: 'Layanan mandiri penghuni',
        poin: [
            'Cek rincian sewa, listrik, dan deposit jaminan',
            'Bayar tagihan atau cicilan langsung dari portal',
            'Ajukan keluhan perbaikan dan pantau progresnya',
        ],
    },
];

export default function LandingHome({ statistik, kamarUnggulan, dashboardUrl }: Props) {
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <div className="min-h-screen bg-[#fafafa] text-[#000000]">
            <Head title="Sistem Manajemen Kos & Properti Sewa" />

            <header className="sticky top-0 z-30 border-b border-[#e4e4e7] bg-[#ffffff]">
                <div className="mx-auto flex max-w-[1280px] items-center justify-between px-4 py-3 sm:px-8">
                    <Link href="/" className="flex items-center gap-2 text-base font-semibold text-[#000000]">
                        <Building2 className="h-5 w-5 text-[#52525b]" strokeWidth={1.5} />
                        <span>Sistem Kosan</span>
                    </Link>

                    <nav aria-label="Navigasi utama" className="hidden items-center gap-6 md:flex">
                        <a href="#fitur" className="text-sm text-[#52525b] hover:text-[#000000]">
                            Fitur sistem
                        </a>
                        <a href="#kamar" className="text-sm text-[#52525b] hover:text-[#000000]">
                            Daftar kamar
                        </a>
                        <a href="#portal" className="text-sm text-[#52525b] hover:text-[#000000]">
                            Portal peran
                        </a>
                    </nav>

                    <div className="hidden items-center gap-3 md:flex">
                        {!dashboardUrl ? (
                            <Link
                                href="/register"
                                className="inline-flex min-h-[44px] items-center rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-4 text-sm font-medium text-[#000000] hover:bg-[#f4f4f6]"
                            >
                                Daftar penyewa
                            </Link>
                        ) : null}
                        <Link
                            href={dashboardUrl ?? '/login'}
                            className="inline-flex min-h-[44px] items-center rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                        >
                            {dashboardUrl ? 'Buka dashboard' : 'Masuk portal'}
                        </Link>
                    </div>

                    <button
                        type="button"
                        onClick={() => setMenuOpen((prev) => !prev)}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] border border-[#e4e4e7] px-3 text-sm font-medium text-[#000000] md:hidden"
                    >
                        {menuOpen ? <X className="h-4 w-4" strokeWidth={1.5} /> : <Menu className="h-4 w-4" strokeWidth={1.5} />}
                        <span>Menu</span>
                    </button>
                </div>

                {menuOpen ? (
                    <div className="border-t border-[#e4e4e7] bg-[#ffffff] px-4 py-4 md:hidden">
                        <nav className="flex flex-col gap-2">
                            <a
                                href="#fitur"
                                onClick={() => setMenuOpen(false)}
                                className="flex min-h-[44px] items-center rounded-[5px] px-3 text-sm font-medium hover:bg-[#f4f4f6]"
                            >
                                Fitur sistem
                            </a>
                            <a
                                href="#kamar"
                                onClick={() => setMenuOpen(false)}
                                className="flex min-h-[44px] items-center rounded-[5px] px-3 text-sm font-medium hover:bg-[#f4f4f6]"
                            >
                                Daftar kamar
                            </a>
                            <a
                                href="#portal"
                                onClick={() => setMenuOpen(false)}
                                className="flex min-h-[44px] items-center rounded-[5px] px-3 text-sm font-medium hover:bg-[#f4f4f6]"
                            >
                                Portal peran
                            </a>
                            <Link
                                href={dashboardUrl ?? '/login'}
                                className="mt-2 flex min-h-[44px] items-center justify-center rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff]"
                            >
                                {dashboardUrl ? 'Buka dashboard' : 'Masuk portal'}
                            </Link>
                            {!dashboardUrl ? (
                                <Link
                                    href="/register"
                                    className="flex min-h-[44px] items-center justify-center rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-4 text-sm font-medium text-[#000000]"
                                >
                                    Daftar penyewa
                                </Link>
                            ) : null}
                        </nav>
                    </div>
                ) : null}
            </header>

            <main>
                <section className="border-b border-[#e4e4e7] bg-[#ffffff]">
                    <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-8 px-4 py-12 sm:px-8 md:py-16 lg:grid-cols-12 lg:gap-12 lg:py-20">
                        <div className="lg:col-span-6">
                            <p className="font-mono-num text-xs font-medium text-[#52525b]">
                                Manajemen properti kos multi-pemilik
                            </p>
                            <h1 className="mt-3 text-[clamp(2rem,4.5vw,3rem)] leading-[1.2] font-semibold tracking-tight text-[#000000]">
                                Kelola kontrak kamar, meter listrik, dan tagihan kos dalam satu sistem
                            </h1>
                            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#52525b]">
                                Dirancang untuk pengelola kos, pemilik gedung, dan penghuni. Setiap kontrak sewa,
                                pencatatan kWh bulanan, dan pembayaran cicilan tercatat rapi tanpa selisih saldo.
                            </p>

                            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                                <Link
                                    href={dashboardUrl ?? '/login'}
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-[5px] bg-[#8e8ea0] px-6 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                                >
                                    {dashboardUrl ? 'Buka dashboard' : 'Masuk ke aplikasi'}
                                </Link>
                                <a
                                    href="#kamar"
                                    className="inline-flex min-h-[44px] items-center justify-center rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-6 text-sm font-medium text-[#000000] hover:bg-[#f4f4f6]"
                                >
                                    Lihat kamar tersedia
                                </a>
                            </div>

                            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-[#e4e4e7] pt-6">
                                <div>
                                    <p className="font-mono-num text-2xl font-semibold text-[#000000]">
                                        {statistik.total_gedung}
                                    </p>
                                    <p className="text-xs text-[#52525b]">Gedung terdaftar</p>
                                </div>
                                <div>
                                    <p className="font-mono-num text-2xl font-semibold text-[#000000]">
                                        {statistik.kamar_tersedia}
                                    </p>
                                    <p className="text-xs text-[#52525b]">Kamar tersedia</p>
                                </div>
                                <div>
                                    <p className="font-mono-num text-2xl font-semibold text-[#000000]">
                                        {statistik.kamar_terisi}/{statistik.total_kamar}
                                    </p>
                                    <p className="text-xs text-[#52525b]">Kamar terisi</p>
                                </div>
                            </div>
                        </div>

                        <div className="lg:col-span-6">
                            <div className="rounded-[5px] border border-[#e4e4e7] bg-[#fafafa] p-4 sm:p-6">
                                <div className="mb-4 flex items-center justify-between border-b border-[#e4e4e7] pb-3">
                                    <div>
                                        <p className="text-sm font-semibold text-[#000000]">Status unit kamar terkini</p>
                                        <p className="font-mono-num text-xs text-[#52525b]">Data langsung dari db_kos_properti</p>
                                    </div>
                                    <span className="inline-flex items-center gap-2 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-2.5 py-1 font-mono-num text-xs text-[#000000]">
                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                                        Aktif
                                    </span>
                                </div>

                                <div className="space-y-2">
                                    {kamarUnggulan.slice(0, 4).map((kamar) => (
                                        <div
                                            key={kamar.unit_id}
                                            className="flex flex-col gap-2 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-3 sm:flex-row sm:items-center sm:justify-between"
                                        >
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono-num text-sm font-semibold text-[#000000]">
                                                        {kamar.kode_unit}
                                                    </span>
                                                    <span className="text-sm text-[#52525b]">{kamar.nama_unit}</span>
                                                </div>
                                                <p className="text-xs text-[#8e8ea0]">
                                                    {kamar.parent?.parent?.nama_unit ?? 'Properti Kos'}
                                                </p>
                                            </div>
                                            <div className="flex items-center justify-between gap-3 sm:justify-end">
                                                <span className="font-mono-num text-sm font-medium text-[#000000]">
                                                    {formatRupiah(kamar.harga_sewa_bulanan)}/bln
                                                </span>
                                                <StatusBadge status={kamar.status_unit} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="fitur" className="mx-auto max-w-[1280px] px-4 py-12 sm:px-8 md:py-16">
                    <div className="mb-8 max-w-2xl">
                        <h2 className="text-2xl font-semibold text-[#000000] sm:text-[32px] sm:leading-[1.3]">
                            Aturan bisnis dijaga langsung di level database
                        </h2>
                        <p className="mt-2 text-base text-[#52525b]">
                            Validasi bentrok kontrak, pemakaian kWh, hingga pembaruan sisa tagihan berjalan otomatis di MariaDB.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {FITUR_INTI.map((fitur) => {
                            const Icon = fitur.icon;
                            return (
                                <div
                                    key={fitur.judul}
                                    className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6"
                                >
                                    <Icon className="h-5 w-5 text-[#52525b]" strokeWidth={1.5} />
                                    <h3 className="mt-4 text-lg font-semibold text-[#000000]">{fitur.judul}</h3>
                                    <p className="mt-2 text-sm leading-relaxed text-[#52525b]">{fitur.deskripsi}</p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                <section id="kamar" className="border-y border-[#e4e4e7] bg-[#ffffff]">
                    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-8 md:py-16">
                        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <h2 className="text-2xl font-semibold text-[#000000] sm:text-[32px] sm:leading-[1.3]">
                                    Katalog kamar properti
                                </h2>
                                <p className="mt-1 text-base text-[#52525b]">
                                    Daftar kamar beserta tarif sewa bulanan dan tarif listrik per kWh.
                                </p>
                            </div>
                            <Link
                                href="/login"
                                className="inline-flex min-h-[44px] items-center justify-center rounded-[5px] border border-[#e4e4e7] px-4 text-sm font-medium text-[#000000] hover:bg-[#f4f4f6]"
                            >
                                Ajukan sewa via operator
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {kamarUnggulan.map((kamar) => (
                                <div
                                    key={kamar.unit_id}
                                    className="flex flex-col justify-between rounded-[5px] border border-[#e4e4e7] bg-[#fafafa] p-5"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <p className="font-mono-num text-xs text-[#8e8ea0]">{kamar.kode_unit}</p>
                                                <h3 className="mt-1 text-base font-semibold text-[#000000]">{kamar.nama_unit}</h3>
                                            </div>
                                            <StatusBadge status={kamar.status_unit} />
                                        </div>

                                        <p className="mt-2 text-xs text-[#52525b]">
                                            {kamar.parent?.parent?.nama_unit ?? '-'} · {kamar.parent?.nama_unit ?? '-'}
                                        </p>
                                        {kamar.parent?.parent?.alamat_lengkap ? (
                                            <p className="mt-1 text-xs text-[#8e8ea0]">
                                                {kamar.parent.parent.alamat_lengkap}
                                            </p>
                                        ) : null}

                                        {kamar.fasilitas && kamar.fasilitas.length > 0 ? (
                                            <div className="mt-3 flex flex-wrap gap-1.5">
                                                {kamar.fasilitas.map((f) => (
                                                    <span
                                                        key={f.fasilitas_id}
                                                        className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-2 py-0.5 text-xs text-[#52525b]"
                                                    >
                                                        {f.nama_fasilitas}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : null}
                                    </div>

                                    <div className="mt-5 flex items-end justify-between border-t border-[#e4e4e7] pt-4">
                                        <div>
                                            <p className="text-xs text-[#52525b]">Sewa bulanan</p>
                                            <p className="font-mono-num text-lg font-semibold text-[#000000]">
                                                {formatRupiah(kamar.harga_sewa_bulanan)}
                                            </p>
                                        </div>
                                        <div className="text-right font-mono-num text-xs text-[#52525b]">
                                            <p>{kamar.luas_m2 ? `${kamar.luas_m2} m2` : '-'}</p>
                                            <p>{formatRupiah(kamar.tarif_kwh)}/kWh</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="portal" className="mx-auto max-w-[1280px] px-4 py-12 sm:px-8 md:py-16">
                    <div className="mb-8 max-w-2xl">
                        <h2 className="text-2xl font-semibold text-[#000000] sm:text-[32px] sm:leading-[1.3]">
                            Akses sesuai peran pengguna
                        </h2>
                        <p className="mt-2 text-base text-[#52525b]">
                            Pemisahan koneksi database operasional dan laporan menjaga keamanan data setiap pihak.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                        {PERAN_PORTAL.map((item) => (
                            <div
                                key={item.peran}
                                className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6"
                            >
                                <div className="flex items-center gap-2 text-xs font-medium text-[#52525b]">
                                    <ShieldCheck className="h-4 w-4 text-[#52525b]" strokeWidth={1.5} />
                                    <span className="font-mono-num">{item.peran}</span>
                                </div>
                                <h3 className="mt-3 text-lg font-semibold text-[#000000]">{item.judul}</h3>
                                <ul className="mt-4 space-y-2 text-sm text-[#52525b]">
                                    {item.poin.map((p) => (
                                        <li key={p} className="flex items-start gap-2">
                                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8e8ea0]" aria-hidden="true" />
                                            <span>{p}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>

                    <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6 sm:flex-row sm:items-center sm:p-8">
                        <div>
                            <h3 className="text-lg font-semibold text-[#000000]">Siap mencoba portal operasional dan penghuni</h3>
                            <p className="mt-1 text-sm text-[#52525b]">
                                Gunakan akun uji coba Admin, Operator, Pemilik, atau Penyewa pada halaman masuk.
                            </p>
                        </div>
                        <Link
                            href={dashboardUrl ?? '/login'}
                            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[5px] bg-[#8e8ea0] px-6 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                        >
                            {dashboardUrl ? 'Buka dashboard' : 'Masuk portal'}
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="border-t border-[#e4e4e7] bg-[#ffffff] py-8">
                <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-4 text-sm text-[#52525b] sm:flex-row sm:items-center sm:px-8">
                    <p>Sistem Manajemen Kos &amp; Properti Sewa</p>
                    <p className="font-mono-num text-xs text-[#8e8ea0]">Laravel 13 · Inertia React · MariaDB</p>
                </div>
            </footer>
        </div>
    );
}
