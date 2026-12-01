import { type FormEvent } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import PasswordInput from '@/Components/PasswordInput';
import PasswordMatchIndicator from '@/Components/PasswordMatchIndicator';

function onlyDigits(val: string): string {
    return val.replace(/\D/g, '');
}

interface Props {
    akun: {
        akun_id: number;
        username: string;
        email: string;
        nama_lengkap: string;
    };
    penyewa: {
        nik: string;
        nama_lengkap: string;
        jenis_kelamin: 'L' | 'P';
        no_hp: string;
        email: string | null;
        pekerjaan: string;
        kontak_darurat_nama: string;
        kontak_darurat_hp: string;
        alamat_asal: string;
    };
}

export default function TenantPengaturan({ akun, penyewa }: Props) {
    const profileForm = useForm({
        nama_lengkap: penyewa.nama_lengkap,
        email: akun.email,
        nik: penyewa.nik,
        jenis_kelamin: penyewa.jenis_kelamin,
        no_hp: penyewa.no_hp,
        pekerjaan: penyewa.pekerjaan,
        kontak_darurat_nama: penyewa.kontak_darurat_nama,
        kontak_darurat_hp: penyewa.kontak_darurat_hp,
        alamat_asal: penyewa.alamat_asal,
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    function submitProfile(e: FormEvent) {
        e.preventDefault();
        profileForm.put('/tenant/pengaturan/profil');
    }

    function submitPassword(e: FormEvent) {
        e.preventDefault();
        passwordForm.put('/tenant/pengaturan/password', {
            onSuccess: () => passwordForm.reset(),
        });
    }

    return (
        <AppLayout
            title="Pengaturan akun"
            subtitle={`Username: ${akun.username} · Perbarui identitas dan kata sandi Anda.`}
        >
            <Head title="Pengaturan akun" />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6 lg:col-span-2">
                    <h2 className="mb-4 border-b border-[#e4e4e7] pb-3 text-base font-semibold text-[#000000]">
                        Profil &amp; identitas penyewa
                    </h2>

                    <form onSubmit={submitProfile} className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Nama lengkap</label>
                                <input
                                    type="text"
                                    value={profileForm.data.nama_lengkap}
                                    onChange={(e) => profileForm.setData('nama_lengkap', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                                {profileForm.errors.nama_lengkap ? (
                                    <p className="mt-1 text-xs text-rose-700">{profileForm.errors.nama_lengkap}</p>
                                ) : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">NIK (16 digit angka)</label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={16}
                                    value={profileForm.data.nik}
                                    onChange={(e) => profileForm.setData('nik', onlyDigits(e.target.value))}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                />
                                {profileForm.errors.nik ? (
                                    <p className="mt-1 text-xs text-rose-700">{profileForm.errors.nik}</p>
                                ) : null}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Email</label>
                                <input
                                    type="email"
                                    value={profileForm.data.email}
                                    onChange={(e) => profileForm.setData('email', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                                {profileForm.errors.email ? (
                                    <p className="mt-1 text-xs text-rose-700">{profileForm.errors.email}</p>
                                ) : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">No. HP (angka)</label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={20}
                                    value={profileForm.data.no_hp}
                                    onChange={(e) => profileForm.setData('no_hp', onlyDigits(e.target.value))}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                />
                                {profileForm.errors.no_hp ? (
                                    <p className="mt-1 text-xs text-rose-700">{profileForm.errors.no_hp}</p>
                                ) : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Jenis kelamin</label>
                                <select
                                    value={profileForm.data.jenis_kelamin}
                                    onChange={(e) => profileForm.setData('jenis_kelamin', e.target.value as 'L' | 'P')}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm"
                                >
                                    <option value="L">Laki-laki</option>
                                    <option value="P">Perempuan</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Pekerjaan</label>
                            <input
                                type="text"
                                value={profileForm.data.pekerjaan}
                                onChange={(e) => profileForm.setData('pekerjaan', e.target.value)}
                                className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                            />
                            {profileForm.errors.pekerjaan ? (
                                <p className="mt-1 text-xs text-rose-700">{profileForm.errors.pekerjaan}</p>
                            ) : null}
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-sm font-medium">Nama kontak darurat</label>
                                <input
                                    type="text"
                                    value={profileForm.data.kontak_darurat_nama}
                                    onChange={(e) => profileForm.setData('kontak_darurat_nama', e.target.value)}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 text-sm"
                                />
                                {profileForm.errors.kontak_darurat_nama ? (
                                    <p className="mt-1 text-xs text-rose-700">{profileForm.errors.kontak_darurat_nama}</p>
                                ) : null}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">HP kontak darurat (angka)</label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={20}
                                    value={profileForm.data.kontak_darurat_hp}
                                    onChange={(e) => profileForm.setData('kontak_darurat_hp', onlyDigits(e.target.value))}
                                    className="min-h-[44px] w-full rounded-[5px] border border-[#e4e4e7] px-3 font-mono-num text-sm"
                                />
                                {profileForm.errors.kontak_darurat_hp ? (
                                    <p className="mt-1 text-xs text-rose-700">{profileForm.errors.kontak_darurat_hp}</p>
                                ) : null}
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Alamat asal</label>
                            <textarea
                                rows={2}
                                value={profileForm.data.alamat_asal}
                                onChange={(e) => profileForm.setData('alamat_asal', e.target.value)}
                                className="w-full rounded-[5px] border border-[#e4e4e7] p-3 text-sm"
                            />
                            {profileForm.errors.alamat_asal ? (
                                <p className="mt-1 text-xs text-rose-700">{profileForm.errors.alamat_asal}</p>
                            ) : null}
                        </div>

                        <div className="flex justify-end pt-2">
                            <button
                                type="submit"
                                disabled={profileForm.processing}
                                className="min-h-[44px] rounded-[5px] bg-[#8e8ea0] px-5 text-sm font-medium text-[#ffffff] hover:bg-[#747488] disabled:opacity-50"
                            >
                                {profileForm.processing ? 'Menyimpan...' : 'Simpan perubahan profil'}
                            </button>
                        </div>
                    </form>
                </div>

                <div className="rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 sm:p-6">
                    <h2 className="mb-4 border-b border-[#e4e4e7] pb-3 text-base font-semibold text-[#000000]">
                        Ubah kata sandi
                    </h2>

                    <form onSubmit={submitPassword} className="space-y-4">
                        <div>
                            <label className="mb-1 block text-sm font-medium">Kata sandi saat ini</label>
                            <PasswordInput
                                value={passwordForm.data.current_password}
                                onValueChange={(val) => passwordForm.setData('current_password', val)}
                                autoComplete="current-password"
                            />
                            {passwordForm.errors.current_password ? (
                                <p className="mt-1 text-xs text-rose-700">{passwordForm.errors.current_password}</p>
                            ) : null}
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Kata sandi baru (min. 6 karakter)</label>
                            <PasswordInput
                                value={passwordForm.data.password}
                                onValueChange={(val) => passwordForm.setData('password', val)}
                                autoComplete="new-password"
                            />
                            {passwordForm.errors.password ? (
                                <p className="mt-1 text-xs text-rose-700">{passwordForm.errors.password}</p>
                            ) : null}
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Konfirmasi kata sandi baru</label>
                            <PasswordInput
                                value={passwordForm.data.password_confirmation}
                                onValueChange={(val) => passwordForm.setData('password_confirmation', val)}
                                autoComplete="new-password"
                            />
                        </div>

                        <PasswordMatchIndicator
                            password={passwordForm.data.password}
                            confirmation={passwordForm.data.password_confirmation}
                        />

                        <button
                            type="submit"
                            disabled={passwordForm.processing}
                            className="min-h-[44px] w-full rounded-[5px] bg-[#8e8ea0] px-4 text-sm font-medium text-[#ffffff] hover:bg-[#747488] disabled:opacity-50"
                        >
                            {passwordForm.processing ? 'Memperbarui...' : 'Perbarui kata sandi'}
                        </button>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
