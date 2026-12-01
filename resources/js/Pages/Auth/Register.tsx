import { Head, Link, useForm } from '@inertiajs/react';
import { type FormEvent } from 'react';
import PasswordInput from '@/Components/PasswordInput';
import PasswordMatchIndicator from '@/Components/PasswordMatchIndicator';
import ToastContainer from '@/Components/ToastContainer';

function onlyDigits(val: string): string {
    return val.replace(/\D/g, '');
}

export default function Register() {
    const { data, setData, post, processing, errors } = useForm({
        nama_lengkap: '',
        username: '',
        email: '',
        password: '',
        password_confirmation: '',
        nik: '',
        jenis_kelamin: 'L' as 'L' | 'P',
        no_hp: '',
        pekerjaan: '',
        kontak_darurat_nama: '',
        kontak_darurat_hp: '',
        alamat_asal: '',
    });

    function handleSubmit(e: FormEvent) {
        e.preventDefault();
        post('/register');
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#fafafa] p-4 sm:p-8">
            <Head title="Registrasi penyewa" />
            <ToastContainer />

            <div className="w-full max-w-2xl rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-6 sm:p-8">
                <div className="mb-6 flex flex-col gap-2 border-b border-[#e4e4e7] pb-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold text-[#000000]">Registrasi akun penyewa</h1>
                        <p className="mt-1 text-sm text-[#52525b]">
                            Lengkapi data identitas untuk membuat akun portal penghuni.
                        </p>
                    </div>
                    <Link href="/login" className="text-sm font-medium text-[#52525b] hover:text-[#000000]">
                        Sudah punya akun? Masuk
                    </Link>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="nama_lengkap" className="mb-1 block text-sm font-medium text-[#000000]">
                                Nama lengkap
                            </label>
                            <input
                                id="nama_lengkap"
                                type="text"
                                value={data.nama_lengkap}
                                onChange={(e) => setData('nama_lengkap', e.target.value)}
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                            />
                            {errors.nama_lengkap ? <p className="mt-1 text-xs text-rose-700">{errors.nama_lengkap}</p> : null}
                        </div>

                        <div>
                            <label htmlFor="nik" className="mb-1 block text-sm font-medium text-[#000000]">
                                NIK (16 digit angka)
                            </label>
                            <input
                                id="nik"
                                type="text"
                                inputMode="numeric"
                                maxLength={16}
                                value={data.nik}
                                onChange={(e) => setData('nik', onlyDigits(e.target.value))}
                                placeholder="1471010101010001"
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                            />
                            {errors.nik ? <p className="mt-1 text-xs text-rose-700">{errors.nik}</p> : null}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="username" className="mb-1 block text-sm font-medium text-[#000000]">
                                Username
                            </label>
                            <input
                                id="username"
                                type="text"
                                value={data.username}
                                onChange={(e) => setData('username', e.target.value)}
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                            />
                            {errors.username ? <p className="mt-1 text-xs text-rose-700">{errors.username}</p> : null}
                        </div>

                        <div>
                            <label htmlFor="email" className="mb-1 block text-sm font-medium text-[#000000]">
                                Email
                            </label>
                            <input
                                id="email"
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                            />
                            {errors.email ? <p className="mt-1 text-xs text-rose-700">{errors.email}</p> : null}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="password" className="mb-1 block text-sm font-medium text-[#000000]">
                                Kata sandi (minimal 6 karakter)
                            </label>
                            <PasswordInput
                                id="password"
                                value={data.password}
                                onValueChange={(val) => setData('password', val)}
                                autoComplete="new-password"
                            />
                            {errors.password ? <p className="mt-1 text-xs text-rose-700">{errors.password}</p> : null}
                        </div>

                        <div>
                            <label htmlFor="password_confirmation" className="mb-1 block text-sm font-medium text-[#000000]">
                                Konfirmasi kata sandi
                            </label>
                            <PasswordInput
                                id="password_confirmation"
                                value={data.password_confirmation}
                                onValueChange={(val) => setData('password_confirmation', val)}
                                autoComplete="new-password"
                            />
                        </div>
                    </div>

                    <PasswordMatchIndicator password={data.password} confirmation={data.password_confirmation} />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                            <label htmlFor="jenis_kelamin" className="mb-1 block text-sm font-medium text-[#000000]">
                                Jenis kelamin
                            </label>
                            <select
                                id="jenis_kelamin"
                                value={data.jenis_kelamin}
                                onChange={(e) => setData('jenis_kelamin', e.target.value as 'L' | 'P')}
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                            >
                                <option value="L">Laki-laki</option>
                                <option value="P">Perempuan</option>
                            </select>
                        </div>

                        <div>
                            <label htmlFor="no_hp" className="mb-1 block text-sm font-medium text-[#000000]">
                                No. HP (angka)
                            </label>
                            <input
                                id="no_hp"
                                type="text"
                                inputMode="numeric"
                                maxLength={20}
                                value={data.no_hp}
                                onChange={(e) => setData('no_hp', onlyDigits(e.target.value))}
                                placeholder="081234567890"
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                            />
                            {errors.no_hp ? <p className="mt-1 text-xs text-rose-700">{errors.no_hp}</p> : null}
                        </div>

                        <div>
                            <label htmlFor="pekerjaan" className="mb-1 block text-sm font-medium text-[#000000]">
                                Pekerjaan
                            </label>
                            <input
                                id="pekerjaan"
                                type="text"
                                value={data.pekerjaan}
                                onChange={(e) => setData('pekerjaan', e.target.value)}
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                            />
                            {errors.pekerjaan ? <p className="mt-1 text-xs text-rose-700">{errors.pekerjaan}</p> : null}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="kontak_darurat_nama" className="mb-1 block text-sm font-medium text-[#000000]">
                                Nama kontak darurat
                            </label>
                            <input
                                id="kontak_darurat_nama"
                                type="text"
                                value={data.kontak_darurat_nama}
                                onChange={(e) => setData('kontak_darurat_nama', e.target.value)}
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                            />
                            {errors.kontak_darurat_nama ? (
                                <p className="mt-1 text-xs text-rose-700">{errors.kontak_darurat_nama}</p>
                            ) : null}
                        </div>

                        <div>
                            <label htmlFor="kontak_darurat_hp" className="mb-1 block text-sm font-medium text-[#000000]">
                                HP kontak darurat (angka)
                            </label>
                            <input
                                id="kontak_darurat_hp"
                                type="text"
                                inputMode="numeric"
                                maxLength={20}
                                value={data.kontak_darurat_hp}
                                onChange={(e) => setData('kontak_darurat_hp', onlyDigits(e.target.value))}
                                placeholder="081298765432"
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                            />
                            {errors.kontak_darurat_hp ? (
                                <p className="mt-1 text-xs text-rose-700">{errors.kontak_darurat_hp}</p>
                            ) : null}
                        </div>
                    </div>

                    <div>
                        <label htmlFor="alamat_asal" className="mb-1 block text-sm font-medium text-[#000000]">
                            Alamat asal
                        </label>
                        <textarea
                            id="alamat_asal"
                            rows={2}
                            value={data.alamat_asal}
                            onChange={(e) => setData('alamat_asal', e.target.value)}
                            className="w-full rounded-[5px] border border-[#e4e4e7] p-3 text-sm"
                        />
                        {errors.alamat_asal ? <p className="mt-1 text-xs text-rose-700">{errors.alamat_asal}</p> : null}
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="min-h-[44px] w-full rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488] disabled:opacity-50"
                    >
                        {processing ? 'Mendaftarkan...' : 'Daftar akun penyewa'}
                    </button>
                </form>
            </div>
        </div>
    );
}
