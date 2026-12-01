import { Head, Link, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';
import ToastContainer from '@/Components/ToastContainer';

const DEMO_ACCOUNTS = [
    { label: 'Admin', login: 'cron@kosproperti.id', password: 'password123', role: 'ADMIN' },
    { label: 'Operator', login: 'rizky@kosproperti.id', password: 'password123', role: 'OPERATOR' },
    { label: 'Pemilik', login: 'hendra@kosproperti.id', password: 'password123', role: 'PEMILIK' },
    { label: 'Penyewa', login: 'fauzan@email.com', password: 'password123', role: 'PENYEWA' },
];

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        login: '',
        password: '',
        remember: false,
    });

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        post('/login');
    }

    function fillDemo(login: string, password: string) {
        setData((prev) => ({ ...prev, login, password }));
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#fafafa] p-4 sm:p-8">
            <Head title="Masuk" />
            <ToastContainer />

            <div className="w-full max-w-md rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6 sm:p-8">
                <div className="mb-6 border-b border-[#e4e4e7] pb-4">
                    <h1 className="text-2xl font-semibold text-[#000000]">Masuk ke Sistem Kosan</h1>
                    <p className="mt-1 text-sm text-[#52525b]">
                        Gunakan email atau username akun Anda untuk mengakses portal.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="login" className="mb-2 block text-sm font-medium text-[#000000]">
                            Email atau username
                        </label>
                        <input
                            id="login"
                            type="text"
                            value={data.login}
                            onChange={(e) => setData('login', e.target.value)}
                            autoComplete="username"
                            placeholder="rizky@kosproperti.id"
                            className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-base text-[#000000] placeholder:text-[#8e8ea0]"
                        />
                        {errors.login ? (
                            <p className="mt-1 text-sm text-rose-700">{errors.login}</p>
                        ) : null}
                    </div>

                    <div>
                        <label htmlFor="password" className="mb-2 block text-sm font-medium text-[#000000]">
                            Kata sandi
                        </label>
                        <input
                            id="password"
                            type="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            autoComplete="current-password"
                            className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-base text-[#000000]"
                        />
                        {errors.password ? (
                            <p className="mt-1 text-sm text-rose-700">{errors.password}</p>
                        ) : null}
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            id="remember"
                            type="checkbox"
                            checked={data.remember}
                            onChange={(e) => setData('remember', e.target.checked)}
                            className="h-4 w-4 rounded-[5px] border border-[#e4e4e7]"
                        />
                        <label htmlFor="remember" className="text-sm text-[#52525b]">
                            Pertahankan sesi masuk
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="min-h-[44px] w-full rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488] disabled:opacity-50"
                    >
                        {processing ? 'Memproses...' : 'Masuk'}
                    </button>

                    <p className="text-center text-sm text-[#52525b]">
                        Belum punya akun penyewa?{' '}
                        <Link href="/register" className="font-medium text-[#000000] underline">
                            Daftar di sini
                        </Link>
                    </p>
                </form>

                <div className="mt-6 border-t border-[#e4e4e7] pt-4">
                    <p className="mb-2 text-xs font-medium text-[#52525b]">Isi cepat akun uji coba</p>
                    <div className="grid grid-cols-2 gap-2">
                        {DEMO_ACCOUNTS.map((acc) => (
                            <button
                                key={acc.role}
                                type="button"
                                onClick={() => fillDemo(acc.login, acc.password)}
                                className="flex min-h-[44px] flex-col items-start justify-center rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 py-2 text-left hover:bg-[#f4f4f6]"
                            >
                                <span className="text-sm font-medium text-[#000000]">{acc.label}</span>
                                <span className="font-mono-num text-xs text-[#8e8ea0]">{acc.role}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
