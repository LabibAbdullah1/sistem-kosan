<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Penyewa extends Model
{
    protected $connection = 'mariadb';

    protected $table = 'penyewa';

    protected $primaryKey = 'penyewa_id';

    public $timestamps = false;

    protected $fillable = [
        'akun_id',
        'nik',
        'nama_lengkap',
        'jenis_kelamin',
        'no_hp',
        'email',
        'pekerjaan',
        'kontak_darurat_nama',
        'kontak_darurat_hp',
        'alamat_asal',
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

    public function kontrak(): HasMany
    {
        return $this->hasMany(KontrakSewa::class, 'penyewa_id', 'penyewa_id');
    }
}
