<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UnitProperti extends Model
{
    protected $connection = 'mariadb';

    protected $table = 'unit_properti';

    protected $primaryKey = 'unit_id';

    public const CREATED_AT = 'dibuat_pada';

    public const UPDATED_AT = 'diperbarui_pada';

    protected $fillable = [
        'pemilik_id',
        'induk_unit_id',
        'kode_unit',
        'nama_unit',
        'tipe_unit',
        'tarif_kwh',
        'harga_sewa_bulanan',
        'luas_m2',
        'status_unit',
        'alamat_lengkap',
    ];

    protected function casts(): array
    {
        return [
            'tarif_kwh' => 'float',
            'harga_sewa_bulanan' => 'float',
            'luas_m2' => 'float',
            'dibuat_pada' => 'datetime',
            'diperbarui_pada' => 'datetime',
        ];
    }

    public function pemilik(): BelongsTo
    {
        return $this->belongsTo(PemilikProperti::class, 'pemilik_id', 'pemilik_id');
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'induk_unit_id', 'unit_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'induk_unit_id', 'unit_id');
    }

    public function fasilitas(): BelongsToMany
    {
        return $this->belongsToMany(
            MasterFasilitas::class,
            'unit_fasilitas',
            'unit_id',
            'fasilitas_id'
        )->withPivot(['unit_fasilitas_id', 'jumlah', 'keterangan']);
    }

    public function kontrak(): HasMany
    {
        return $this->hasMany(KontrakSewa::class, 'unit_id', 'unit_id');
    }

    public function meterListrik(): HasMany
    {
        return $this->hasMany(PencatatanMeterListrik::class, 'unit_id', 'unit_id');
    }
}
