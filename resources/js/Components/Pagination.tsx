import { Link } from '@inertiajs/react';

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginationProps {
    links: PaginationLink[];
    total?: number;
}

export default function Pagination({ links, total }: PaginationProps) {
    if (links.length <= 3) return null;

    return (
        <div className="flex flex-col gap-3 border-t border-[#e4e4e7] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#52525b]">
                {typeof total === 'number' ? (
                    <>
                        Total <span className="font-mono-num font-medium text-[#000000]">{total}</span> data
                    </>
                ) : null}
            </p>
            <nav aria-label="Navigasi halaman" className="flex flex-wrap items-center gap-2">
                {links.map((link, idx) => {
                    const cleanLabel = link.label
                        .replace('&laquo; Previous', 'Sebelumnya')
                        .replace('Next &raquo;', 'Berikutnya')
                        .replace('&laquo;', '')
                        .replace('&raquo;', '')
                        .trim();

                    if (!link.url) {
                        return (
                            <span
                                key={idx}
                                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] border border-[#e4e4e7] px-3 text-sm text-[#8e8ea0]"
                            >
                                {cleanLabel}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={idx}
                            href={link.url}
                            preserveScroll
                            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[5px] border px-3 text-sm font-medium ${
                                link.active
                                    ? 'border-[#8e8ea0] bg-[#8e8ea0] text-[#ffffff]'
                                    : 'border-[#e4e4e7] bg-[#ffffff] text-[#000000] hover:bg-[#f4f4f6]'
                            }`}
                        >
                            {cleanLabel}
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
