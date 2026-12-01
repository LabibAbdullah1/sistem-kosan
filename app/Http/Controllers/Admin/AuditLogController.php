<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\LogAktivitasSistem;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController extends Controller
{
    public function index(Request $request): Response
    {
        $namaTabel = (string) $request->query('nama_tabel', '');
        $aksi = (string) $request->query('aksi', '');
        $search = trim((string) $request->query('search', ''));

        $logs = LogAktivitasSistem::query()
            ->with(['akun:akun_id,username,nama_lengkap,peran'])
            ->when($namaTabel !== '', fn ($q) => $q->where('nama_tabel', $namaTabel))
            ->when($aksi !== '', fn ($q) => $q->where('aksi', $aksi))
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('id_referensi', 'like', "%{$search}%")
                        ->orWhere('nilai_baru', 'like', "%{$search}%")
                        ->orWhere('nilai_lama', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('waktu_kejadian')
            ->orderByDesc('log_id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Admin/AuditLogs/Index', [
            'logs' => $logs,
            'filters' => [
                'nama_tabel' => $namaTabel,
                'aksi' => $aksi,
                'search' => $search,
            ],
        ]);
    }
}
