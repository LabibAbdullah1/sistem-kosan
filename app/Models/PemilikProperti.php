<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PemilikProperti extends Model
{
    protected $connection = 'mariadb';

    protected $table = 'pemilik_properti';

    protected $primaryKey = 'pemilik_id';

    public $timestamps = false;

    protected $fillable = [
        'akun_id',
        'kode_pemilik',
        'nama_pemilik',
        'nik_pemilik',
        'no_telepon',
        'no_rekening',
        'nama_bank',
        'alamat_domisili',
    ];

    protected function casts(): array
    {
        return [
            'dibuat_pada' => 'datetime',
        ];
    }

    public function akun(): BelongsTo
    {
        return $this->belongsTo(AkunPengguna::class, 'akun_id', 'akun_id');
    }

    public function units(): HasMany
    {
        return $this->hasMany(UnitProperti::class, 'pemilik_id', 'pemilik_id');
    }
}
