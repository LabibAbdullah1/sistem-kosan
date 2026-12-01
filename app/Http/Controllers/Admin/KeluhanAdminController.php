<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\KeluhanPenyewa;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class KeluhanAdminController extends Controller
{
    public function index(Request $request): Response
    {
        $status = (string) $request->query('status_keluhan', '');

        $keluhan = KeluhanPenyewa::query()
            ->with([
                'kontrak:kontrak_id,nomor_kontrak,unit_id,penyewa_id',
                'kontrak.unit:unit_id,kode_unit,nama_unit',
                'kontrak.penyewa:penyewa_id,nama_lengkap,no_hp',
                'petugas:akun_id,nama_lengkap',
            ])
            ->when($status !== '', fn ($q) => $q->where('status_keluhan', $status))
            ->orderByDesc('keluhan_id')
            ->paginate(12)
            ->withQueryString();

        return Inertia::render('Admin/Keluhan/Index', [
            'keluhan' => $keluhan,
            'filters' => ['status_keluhan' => $status],
        ]);
    }

    public function update(Request $request, int $keluhanId): RedirectResponse
    {
        $validated = $request->validate([
            'status_keluhan' => ['required', 'in:DIAJUKAN,DIPROSES,SELESAI,DITOLAK'],
            'catatan_penanganan' => ['nullable', 'string'],
        ]);

        $keluhan = KeluhanPenyewa::findOrFail($keluhanId);

        $keluhan->update([
            'status_keluhan' => $validated['status_keluhan'],
            'catatan_penanganan' => $validated['catatan_penanganan'] ?? null,
            'ditangani_oleh' => $request->user()->akun_id,
            'selesai_pada' => in_array($validated['status_keluhan'], ['SELESAI', 'DITOLAK'], true) ? now() : null,
        ]);

        return back()->with('success', "Tiket {$keluhan->kode_tiket} diperbarui menjadi {$validated['status_keluhan']}.");
    }
}
