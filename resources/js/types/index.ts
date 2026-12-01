export type Peran = 'ADMIN' | 'OPERATOR' | 'PEMILIK' | 'PENYEWA';

export interface AuthUser {
    akun_id: number;
    nama_lengkap: string;
    username: string;
    email: string;
    peran: Peran;
}

export interface FlashMessages {
    success?: string | null;
    error?: string | null;
}

export interface PageProps {
    [key: string]: unknown;
    auth: {
        user: AuthUser | null;
    };
    flash: FlashMessages;
    errors: Record<string, string>;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: Array<{
        url: string | null;
        label: string;
        active: boolean;
    }>;
}
