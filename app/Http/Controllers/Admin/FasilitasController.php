<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MasterFasilitas;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FasilitasController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        $fasilitas = MasterFasilitas::query()
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('kode_fasilitas', 'like', "%{$search}%")
                        ->orWhere('nama_fasilitas', 'like', "%{$search}%");
                });
            })
            ->orderBy('kode_fasilitas')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Admin/Master/Fasilitas/Index', [
            'fasilitas' => $fasilitas,
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'kode_fasilitas' => ['required', 'string', 'max:20', 'unique:mariadb.master_fasilitas,kode_fasilitas'],
            'nama_fasilitas' => ['required', 'string', 'max:80'],
            'biaya_bulanan_default' => ['required', 'numeric', 'min:0'],
            'satuan' => ['required', 'string', 'max:30'],
            'status_tersedia' => ['boolean'],
        ]);

        MasterFasilitas::create([
            'kode_fasilitas' => $validated['kode_fasilitas'],
            'nama_fasilitas' => $validated['nama_fasilitas'],
            'biaya_bulanan_default' => $validated['biaya_bulanan_default'],
            'satuan' => $validated['satuan'],
            'status_tersedia' => $validated['status_tersedia'] ?? true,
        ]);

        return back()->with('success', 'Master fasilitas berhasil ditambahkan.');
    }

    public function update(Request $request, int $fasilitasId): RedirectResponse
    {
        $fasilitas = MasterFasilitas::findOrFail($fasilitasId);

        $validated = $request->validate([
            'kode_fasilitas' => ['required', 'string', 'max:20', "unique:mariadb.master_fasilitas,kode_fasilitas,{$fasilitasId},fasilitas_id"],
            'nama_fasilitas' => ['required', 'string', 'max:80'],
            'biaya_bulanan_default' => ['required', 'numeric', 'min:0'],
            'satuan' => ['required', 'string', 'max:30'],
            'status_tersedia' => ['boolean'],
        ]);

        $fasilitas->update($validated);

        return back()->with('success', 'Master fasilitas berhasil diperbarui.');
    }

    public function destroy(int $fasilitasId): RedirectResponse
    {
        $fasilitas = MasterFasilitas::findOrFail($fasilitasId);

        try {
            $fasilitas->delete();
        } catch (QueryException) {
            return back()->with('error', 'Fasilitas tidak dapat dihapus karena masih digunakan pada unit atau kontrak.');
        }

        return back()->with('success', 'Master fasilitas berhasil dihapus.');
    }
}
