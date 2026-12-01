import { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import type { PageProps } from '@/types';

interface ToastItem {
    id: number;
    type: 'success' | 'error';
    message: string;
}

export default function ToastContainer() {
    const { flash, errors } = usePage<PageProps>().props;
    const [toasts, setToasts] = useState<ToastItem[]>([]);

    useEffect(() => {
        const next: ToastItem[] = [];
        if (flash?.success) {
            next.push({ id: Date.now() + 1, type: 'success', message: flash.success });
        }
        if (flash?.error) {
            next.push({ id: Date.now() + 2, type: 'error', message: flash.error });
        }
        if (errors?.database) {
            next.push({ id: Date.now() + 3, type: 'error', message: errors.database });
        }

        if (next.length === 0) return;

        setToasts((prev) => [...prev, ...next]);

        const timer = window.setTimeout(() => {
            const ids = new Set(next.map((t) => t.id));
            setToasts((prev) => prev.filter((t) => !ids.has(t.id)));
        }, 5000);

        return () => window.clearTimeout(timer);
    }, [flash?.success, flash?.error, errors?.database]);

    if (toasts.length === 0) return null;

    return (
        <div
            aria-live="polite"
            className="fixed top-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
        >
            {toasts.map((toast) => (
                <div
                    key={toast.id}
                    role="status"
                    className="flex items-start gap-3 rounded-[5px] border border-[#e4e4e7] bg-[#ffffff] p-4 text-sm text-[#000000]"
                >
                    {toast.type === 'success' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" strokeWidth={1.5} />
                    ) : (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" strokeWidth={1.5} />
                    )}
                    <div className="min-w-0 flex-1">
                        <p className="font-medium text-[#000000]">
                            {toast.type === 'success' ? 'Berhasil' : 'Transaksi ditolak'}
                        </p>
                        <p className="mt-0.5 text-sm text-[#52525b]">{toast.message}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                        aria-label="Tutup notifikasi"
                        className="flex min-h-[44px] min-w-[44px] -m-2 items-center justify-center rounded-[5px] text-[#8e8ea0] hover:text-[#000000]"
                    >
                        <X className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                </div>
            ))}
        </div>
    );
}
