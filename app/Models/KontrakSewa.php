<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class KontrakSewa extends Model
{
    protected $connection = 'mariadb';

    protected $table = 'kontrak_sewa';

    protected $primaryKey = 'kontrak_id';

    public const CREATED_AT = 'dibuat_pada';

    public const UPDATED_AT = 'diperbarui_pada';

    protected $fillable = [
        'nomor_kontrak',
        'unit_id',
        'penyewa_id',
        'dibuat_oleh',
        'tanggal_mulai',
        'tanggal_selesai',
        'harga_sewa_disepakati',
        'tanggal_tagih_rutin',
        'status_kontrak',
        'catatan',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_mulai' => 'date:Y-m-d',
            'tanggal_selesai' => 'date:Y-m-d',
            'harga_sewa_disepakati' => 'float',
            'tanggal_tagih_rutin' => 'integer',
            'dibuat_pada' => 'datetime',
            'diperbarui_pada' => 'datetime',
        ];
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(UnitProperti::class, 'unit_id', 'unit_id');
    }

    public function penyewa(): BelongsTo
    {
        return $this->belongsTo(Penyewa::class, 'penyewa_id', 'penyewa_id');
    }

    public function pembuat(): BelongsTo
    {
        return $this->belongsTo(AkunPengguna::class, 'dibuat_oleh', 'akun_id');
    }

    public function deposit(): HasOne
    {
        return $this->hasOne(DepositKontrak::class, 'kontrak_id', 'kontrak_id');
    }

    public function fasilitas(): BelongsToMany
    {
        return $this->belongsToMany(
            MasterFasilitas::class,
            'kontrak_fasilitas',
            'kontrak_id',
            'fasilitas_id'
        )->withPivot(['kontrak_fasilitas_id', 'biaya_bulanan_disepakati', 'status_aktif']);
    }

    public function tagihan(): HasMany
    {
        return $this->hasMany(TagihanBulanan::class, 'kontrak_id', 'kontrak_id');
    }

    public function keluhan(): HasMany
    {
        return $this->hasMany(KeluhanPenyewa::class, 'kontrak_id', 'kontrak_id');
    }
}
