import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import type { ComponentType } from 'react';

window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        window.location.reload();
    }
});

const pages = import.meta.glob<{ default: ComponentType<Record<string, unknown>> }>(
    './Pages/**/*.tsx',
    { eager: true }
);

createInertiaApp({
    title: (title) => (title ? `${title} - Sistem Kosan` : 'Sistem Kosan'),
    resolve: (name) => {
        const page = pages[`./Pages/${name}.tsx`];
        if (!page) {
            throw new Error(`Halaman Inertia tidak ditemukan: ${name}`);
        }
        return page.default;
    },
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
});
