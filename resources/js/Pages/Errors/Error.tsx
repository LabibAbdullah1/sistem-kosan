import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Clock, FileQuestion, Home, RotateCw, ServerCrash, ShieldAlert, Wrench } from 'lucide-react';

interface Props {
    status: number;
    homeUrl: string;
    isAuthenticated: boolean;
}

const ERROR_CONTENT: Record<
    number,
    {
        judul: string;
        deskripsi: string;
        saran: string;
        icon: typeof FileQuestion;
    }
> = {
    403: {
        judul: 'Akses ke halaman ini dibatasi',
        deskripsi: 'Peran akun Anda tidak memiliki izin untuk membuka halaman atau tindakan yang diminta.',
        saran: 'Periksa kembali portal peran Anda atau hubungi admin jika Anda memerlukan akses tambahan.',
        icon: ShieldAlert,
    },
    404: {
        judul: 'Halaman tidak ditemukan',
        deskripsi: 'Alamat URL yang Anda tuju tidak tersedia, salah ketik, atau datanya sudah dihapus.',
        saran: 'Gunakan tombol di bawah untuk kembali ke halaman utama atau halaman sebelumnya.',
        icon: FileQuestion,
    },
    419: {
        judul: 'Sesi halaman telah kedaluwarsa',
        deskripsi: 'Token keamanan formulir sudah habis masa berlakunya karena halaman terlalu lama terbuka.',
        saran: 'Muat ulang halaman untuk memperbarui sesi sebelum mengirim ulang data.',
        icon: Clock,
    },
    500: {
        judul: 'Terjadi gangguan pada server',
        deskripsi: 'Sistem mengalami kendala internal saat memproses permintaan Anda.',
        saran: 'Coba muat ulang beberapa saat lagi. Jika terus berulang, catat waktu kejadian untuk admin.',
        icon: ServerCrash,
    },
    503: {
        judul: 'Sistem sedang dalam pemeliharaan',
        deskripsi: 'Layanan sementara tidak dapat diakses karena pembaruan atau perawatan server.',
        saran: 'Silakan tunggu beberapa menit lalu muat ulang halaman ini.',
        icon: Wrench,
    },
};

export default function ErrorPage({ status, homeUrl, isAuthenticated }: Props) {
    const content = ERROR_CONTENT[status] ?? {
        judul: 'Permintaan tidak dapat diproses',
        deskripsi: 'Terjadi kesalahan yang tidak terduga saat memuat halaman ini.',
        saran: 'Kembali ke beranda atau muat ulang halaman.',
        icon: FileQuestion,
    };

    const Icon = content.icon;

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#fafafa] p-4 sm:p-8">
            <Head title={`${status} - ${content.judul}`} />

            <div className="w-full max-w-lg rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6 sm:p-8">
                <div className="flex items-center justify-between border-b border-[#e4e4e7] pb-4">
                    <div className="inline-flex items-center gap-2 rounded-[5px] border border-[#e4e4e7] bg-[#fafafa] px-3 py-1">
                        <Icon className="h-4 w-4 text-[#52525b]" strokeWidth={1.5} />
                        <span className="font-mono-num text-sm font-semibold text-[#000000]">HTTP {status}</span>
                    </div>
                    <span className="font-mono-num text-xs text-[#8e8ea0]">Sistem Kosan</span>
                </div>

                <h1 className="mt-6 text-2xl font-semibold text-[#000000]">{content.judul}</h1>
                <p className="mt-2 text-sm leading-relaxed text-[#52525b]">{content.deskripsi}</p>

                <div className="mt-4 rounded-[5px] border border-[#e4e4e7] bg-[#fafafa] p-3 text-xs text-[#52525b]">
                    {content.saran}
                </div>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <Link
                        href={homeUrl}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488]"
                    >
                        <Home className="h-4 w-4" strokeWidth={1.5} />
                        <span>{isAuthenticated ? 'Kembali ke dashboard' : 'Kembali ke beranda'}</span>
                    </Link>

                    {status === 419 ? (
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-4 text-sm font-medium text-[#000000] hover:bg-[#f4f4f6]"
                        >
                            <RotateCw className="h-4 w-4 text-[#52525b]" strokeWidth={1.5} />
                            <span>Muat ulang</span>
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => window.history.back()}
                            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-4 text-sm font-medium text-[#000000] hover:bg-[#f4f4f6]"
                        >
                            <ArrowLeft className="h-4 w-4 text-[#52525b]" strokeWidth={1.5} />
                            <span>Halaman sebelumnya</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
