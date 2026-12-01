<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MasterFasilitas;
use App\Models\PemilikProperti;
use App\Models\UnitProperti;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class UnitPropertiController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $tipe = (string) $request->query('tipe_unit', '');
        $status = (string) $request->query('status_unit', '');

        $units = UnitProperti::query()
            ->with(['pemilik:pemilik_id,nama_pemilik', 'parent:unit_id,kode_unit,nama_unit', 'fasilitas:fasilitas_id,nama_fasilitas'])
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('kode_unit', 'like', "%{$search}%")
                        ->orWhere('nama_unit', 'like', "%{$search}%");
                });
            })
            ->when($tipe !== '', fn ($q) => $q->where('tipe_unit', $tipe))
            ->when($status !== '', fn ($q) => $q->where('status_unit', $status))
            ->orderBy('pemilik_id')
            ->orderByRaw("FIELD(tipe_unit, 'GEDUNG', 'LANTAI', 'KAMAR')")
            ->orderBy('kode_unit')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Master/UnitProperti/Index', [
            'units' => $units,
            'pemilikOptions' => PemilikProperti::orderBy('nama_pemilik')->get(['pemilik_id', 'nama_pemilik']),
            'indukOptions' => UnitProperti::whereIn('tipe_unit', ['GEDUNG', 'LANTAI'])
                ->orderBy('kode_unit')
                ->get(['unit_id', 'kode_unit', 'nama_unit', 'tipe_unit', 'pemilik_id']),
            'fasilitasOptions' => MasterFasilitas::where('status_tersedia', 1)->orderBy('nama_fasilitas')->get(['fasilitas_id', 'nama_fasilitas']),
            'filters' => [
                'search' => $search,
                'tipe_unit' => $tipe,
                'status_unit' => $status,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'pemilik_id' => ['required', 'integer', 'exists:mariadb.pemilik_properti,pemilik_id'],
            'induk_unit_id' => ['nullable', 'integer', 'exists:mariadb.unit_properti,unit_id'],
            'kode_unit' => ['required', 'string', 'max:30', 'unique:mariadb.unit_properti,kode_unit'],
            'nama_unit' => ['required', 'string', 'max:100'],
            'tipe_unit' => ['required', 'in:GEDUNG,LANTAI,KAMAR'],
            'tarif_kwh' => ['required', 'numeric', 'min:0'],
            'harga_sewa_bulanan' => ['required', 'numeric', 'min:0'],
            'luas_m2' => ['nullable', 'numeric', 'min:0'],
            'status_unit' => ['required', 'in:TERSEDIA,TERISI,PERBAIKAN,NONAKTIF'],
            'alamat_lengkap' => ['nullable', 'string'],
            'fasilitas_ids' => ['array'],
            'fasilitas_ids.*' => ['integer', 'exists:mariadb.master_fasilitas,fasilitas_id'],
        ]);

        DB::connection('mariadb')->transaction(function () use ($validated) {
            $unit = UnitProperti::create([
                'pemilik_id' => $validated['pemilik_id'],
                'induk_unit_id' => $validated['tipe_unit'] === 'GEDUNG' ? null : ($validated['induk_unit_id'] ?? null),
                'kode_unit' => $validated['kode_unit'],
                'nama_unit' => $validated['nama_unit'],
                'tipe_unit' => $validated['tipe_unit'],
                'tarif_kwh' => $validated['tarif_kwh'],
                'harga_sewa_bulanan' => $validated['harga_sewa_bulanan'],
                'luas_m2' => $validated['luas_m2'] ?? null,
                'status_unit' => $validated['status_unit'],
                'alamat_lengkap' => $validated['alamat_lengkap'] ?? null,
            ]);

            if (! empty($validated['fasilitas_ids']) && $validated['tipe_unit'] === 'KAMAR') {
                $sync = [];
                foreach ($validated['fasilitas_ids'] as $fid) {
                    $sync[$fid] = ['jumlah' => 1];
                }
                $unit->fasilitas()->sync($sync);
            }
        });

        return back()->with('success', 'Unit properti berhasil ditambahkan.');
    }

    public function update(Request $request, int $unitId): RedirectResponse
    {
        $unit = UnitProperti::findOrFail($unitId);

        $validated = $request->validate([
            'pemilik_id' => ['required', 'integer', 'exists:mariadb.pemilik_properti,pemilik_id'],
            'induk_unit_id' => ['nullable', 'integer', 'exists:mariadb.unit_properti,unit_id'],
            'kode_unit' => ['required', 'string', 'max:30', "unique:mariadb.unit_properti,kode_unit,{$unitId},unit_id"],
            'nama_unit' => ['required', 'string', 'max:100'],
            'tipe_unit' => ['required', 'in:GEDUNG,LANTAI,KAMAR'],
            'tarif_kwh' => ['required', 'numeric', 'min:0'],
            'harga_sewa_bulanan' => ['required', 'numeric', 'min:0'],
            'luas_m2' => ['nullable', 'numeric', 'min:0'],
            'status_unit' => ['required', 'in:TERSEDIA,TERISI,PERBAIKAN,NONAKTIF'],
            'alamat_lengkap' => ['nullable', 'string'],
            'fasilitas_ids' => ['array'],
            'fasilitas_ids.*' => ['integer', 'exists:mariadb.master_fasilitas,fasilitas_id'],
        ]);

        DB::connection('mariadb')->transaction(function () use ($unit, $validated) {
            $unit->update([
                'pemilik_id' => $validated['pemilik_id'],
                'induk_unit_id' => $validated['tipe_unit'] === 'GEDUNG' ? null : ($validated['induk_unit_id'] ?? null),
                'kode_unit' => $validated['kode_unit'],
                'nama_unit' => $validated['nama_unit'],
                'tipe_unit' => $validated['tipe_unit'],
                'tarif_kwh' => $validated['tarif_kwh'],
                'harga_sewa_bulanan' => $validated['harga_sewa_bulanan'],
                'luas_m2' => $validated['luas_m2'] ?? null,
                'status_unit' => $validated['status_unit'],
                'alamat_lengkap' => $validated['alamat_lengkap'] ?? null,
            ]);

            if ($validated['tipe_unit'] === 'KAMAR') {
                $sync = [];
                foreach ($validated['fasilitas_ids'] ?? [] as $fid) {
                    $sync[$fid] = ['jumlah' => 1];
                }
                $unit->fasilitas()->sync($sync);
            }
        });

        return back()->with('success', 'Unit properti berhasil diperbarui.');
    }

    public function destroy(int $unitId): RedirectResponse
    {
        $unit = UnitProperti::findOrFail($unitId);

        try {
            $unit->delete();
        } catch (QueryException) {
            return back()->with('error', 'Unit tidak dapat dihapus karena masih memiliki sub-unit, kontrak, atau meter listrik.');
        }

        return back()->with('success', 'Unit properti berhasil dihapus.');
    }
}
