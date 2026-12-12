import { useState, type ReactNode } from 'react';
import { Link, usePage } from '@inertiajs/react';
import {
    Building2,
    FileText,
    Home,
    KeyRound,
    LogOut,
    Menu,
    MessageSquareWarning,
    Receipt,
    ScrollText,
    Users,
    UserCheck,
    Wifi,
    X,
    Zap,
    BarChart3,
} from 'lucide-react';
import ToastContainer from '@/Components/ToastContainer';
import type { PageProps, Peran } from '@/types';

interface NavItem {
    label: string;
    href: string;
    icon: typeof Home;
    matchPrefix: string;
}

interface NavGroup {
    title: string;
    items: NavItem[];
}

function getNavGroups(peran: Peran): NavGroup[] {
    if (peran === 'PENYEWA') {
        return [
            {
                title: 'Portal penghuni',
                items: [
                    { label: 'Ringkasan kamar', href: '/tenant/dashboard', icon: Home, matchPrefix: '/tenant/dashboard' },
                    { label: 'Tagihan & cicilan', href: '/tenant/tagihan', icon: Receipt, matchPrefix: '/tenant/tagihan' },
                    { label: 'Tiket keluhan', href: '/tenant/keluhan', icon: MessageSquareWarning, matchPrefix: '/tenant/keluhan' },
                    { label: 'Pengaturan akun', href: '/tenant/pengaturan', icon: KeyRound, matchPrefix: '/tenant/pengaturan' },
                ],
            },
        ];
    }

    if (peran === 'PEMILIK') {
        return [
            {
                title: 'Portal pemilik',
                items: [
                    { label: 'Ringkasan properti', href: '/owner/dashboard', icon: Home, matchPrefix: '/owner/dashboard' },
                ],
            },
        ];
    }

    const groups: NavGroup[] = [
        {
            title: 'Operasional',
            items: [
                { label: 'Ringkasan', href: '/admin/dashboard', icon: Home, matchPrefix: '/admin/dashboard' },
                { label: 'Kontrak sewa', href: '/admin/kontrak', icon: FileText, matchPrefix: '/admin/kontrak' },
                { label: 'Pemesanan kamar', href: '/admin/pemesanan-kamar', icon: Building2, matchPrefix: '/admin/pemesanan-kamar' },
                { label: 'Meter listrik', href: '/admin/meter-listrik', icon: Zap, matchPrefix: '/admin/meter-listrik' },
                { label: 'Tagihan & bayar', href: '/admin/tagihan', icon: Receipt, matchPrefix: '/admin/tagihan' },
                { label: 'Konfirmasi bayar', href: '/admin/konfirmasi-pembayaran', icon: UserCheck, matchPrefix: '/admin/konfirmasi-pembayaran' },
                { label: 'Keluhan penghuni', href: '/admin/keluhan', icon: MessageSquareWarning, matchPrefix: '/admin/keluhan' },
            ],
        },
        {
            title: 'Master data',
            items: [
                { label: 'Pemilik properti', href: '/admin/pemilik', icon: KeyRound, matchPrefix: '/admin/pemilik' },
                { label: 'Unit properti', href: '/admin/unit', icon: Building2, matchPrefix: '/admin/unit' },
                { label: 'Fasilitas', href: '/admin/fasilitas', icon: Wifi, matchPrefix: '/admin/fasilitas' },
                { label: 'Data penyewa', href: '/admin/penyewa', icon: Users, matchPrefix: '/admin/penyewa' },
            ],
        },
        {
            title: 'Laporan',
            items: [
                { label: 'Okupansi properti', href: '/admin/laporan/okupansi', icon: BarChart3, matchPrefix: '/admin/laporan/okupansi' },
                { label: 'Pendapatan properti', href: '/admin/laporan/pendapatan', icon: BarChart3, matchPrefix: '/admin/laporan/pendapatan' },
                { label: 'Umur piutang', href: '/admin/laporan/piutang', icon: Receipt, matchPrefix: '/admin/laporan/piutang' },
                { label: 'Pemakaian listrik', href: '/admin/laporan/listrik', icon: Zap, matchPrefix: '/admin/laporan/listrik' },
                { label: 'Penyewa tersamar', href: '/admin/laporan/penyewa', icon: UserCheck, matchPrefix: '/admin/laporan/penyewa' },
            ],
        },
    ];

    if (peran === 'ADMIN') {
        groups.push({
            title: 'Sistem',
            items: [
                { label: 'Akun operator', href: '/admin/operator', icon: Users, matchPrefix: '/admin/operator' },
                { label: 'Audit log', href: '/admin/audit-logs', icon: ScrollText, matchPrefix: '/admin/audit-logs' },
            ],
        });
    }

    return groups;
}

interface AppLayoutProps {
    title: string;
    subtitle?: string;
    actions?: ReactNode;
    children: ReactNode;
}

export default function AppLayout({ title, subtitle, actions, children }: AppLayoutProps) {
    const { auth } = usePage<PageProps>().props;
    const user = auth.user;
    const currentUrl = typeof window !== 'undefined' ? window.location.pathname : '';
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    if (!user) {
        return (
            <div className="min-h-screen bg-[#fafafa] text-[#000000]">
                <ToastContainer />
                {children}
            </div>
        );
    }

    const navGroups = getNavGroups(user.peran);

    const sidebarContent = (
        <div className="flex h-full flex-col justify-between bg-[#ffffff] p-4">
            <div>
                <div className="mb-6 flex items-center justify-between border-b border-[#e4e4e7] pb-4">
                    <div>
                        <p className="text-base font-semibold text-[#000000]">Sistem Kosan</p>
                        <p className="font-mono-num text-xs text-[#8e8ea0]">db_kos_properti</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen(false)}
                        aria-label="Tutup menu"
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] text-[#52525b] hover:bg-[#f4f4f6] hover:text-[#000000] lg:hidden"
                    >
                        <X className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                </div>

                <nav aria-label="Navigasi utama" className="space-y-6">
                    {navGroups.map((group) => (
                        <div key={group.title}>
                            <p className="mb-2 px-2 text-xs font-medium text-[#8e8ea0]">{group.title}</p>
                            <ul className="space-y-1">
                                {group.items.map((item) => {
                                    const Icon = item.icon;
                                    const active = currentUrl.startsWith(item.matchPrefix);

                                    return (
                                        <li key={item.href}>
                                            <Link
                                                href={item.href}
                                                onClick={() => setMobileMenuOpen(false)}
                                                className={`flex min-h-[44px] items-center gap-3 rounded-[5px] px-2 text-sm font-medium lg:min-h-[36px] ${
                                                    active
                                                        ? 'bg-[#8e8ea0] text-[#ffffff]'
                                                        : 'text-[#000000] hover:bg-[#f4f4f6]'
                                                }`}
                                            >
                                                <Icon
                                                    className={`h-4 w-4 shrink-0 ${
                                                        active ? 'text-[#ffffff]' : 'text-[#52525b]'
                                                    }`}
                                                    strokeWidth={1.5}
                                                />
                                                <span className="truncate">{item.label}</span>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </nav>
            </div>

            <div className="mt-6 border-t border-[#e4e4e7] pt-4">
                <div className="mb-3 px-2">
                    <p className="truncate text-sm font-medium text-[#000000]">{user.nama_lengkap}</p>
                    <p className="font-mono-num text-xs text-[#8e8ea0]">{user.peran}</p>
                </div>
                <Link
                    href="/logout"
                    method="post"
                    as="button"
                    className="flex min-h-[44px] w-full items-center gap-3 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm font-medium text-[#000000] hover:bg-[#f4f4f6] lg:min-h-[36px]"
                >
                    <LogOut className="h-4 w-4 shrink-0 text-[#52525b]" strokeWidth={1.5} />
                    <span>Keluar</span>
                </Link>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#fafafa] text-[#000000]">
            <ToastContainer />

            <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#e4e4e7] bg-[#ffffff] px-4 py-2 lg:hidden">
                <button
                    type="button"
                    onClick={() => setMobileMenuOpen(true)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] px-3 text-sm font-medium text-[#000000] hover:bg-[#f4f4f6]"
                >
                    <Menu className="h-4 w-4 text-[#52525b]" strokeWidth={1.5} />
                    <span>Menu</span>
                </button>
                <div className="text-right">
                    <p className="text-sm font-semibold text-[#000000]">Sistem Kosan</p>
                    <p className="font-mono-num text-xs text-[#8e8ea0]">{user.peran}</p>
                </div>
            </header>

            {mobileMenuOpen ? (
                <div className="fixed inset-0 z-40 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-black/30"
                        onClick={() => setMobileMenuOpen(false)}
                        aria-hidden="true"
                    />
                    <aside className="relative z-50 w-72 max-w-[85vw] border-r border-[#e4e4e7] bg-[#ffffff]">
                        {sidebarContent}
                    </aside>
                </div>
            ) : null}

            <div className="mx-auto flex max-w-[1440px]">
                <aside className="sticky top-0 hidden h-screen w-64 shrink-0 overflow-y-auto border-r border-[#e4e4e7] bg-[#ffffff] lg:block">
                    {sidebarContent}
                </aside>

                <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
                    <div className="mb-6 flex flex-col gap-4 border-b border-[#e4e4e7] pb-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                            <h1 className="text-2xl font-semibold text-[#000000] sm:text-[32px] sm:leading-[1.3]">
                                {title}
                            </h1>
                            {subtitle ? (
                                <p className="mt-1 text-sm text-[#52525b] sm:text-base">{subtitle}</p>
                            ) : null}
                        </div>
                        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
                    </div>

                    {children}
                </main>
            </div>
        </div>
    );
}
