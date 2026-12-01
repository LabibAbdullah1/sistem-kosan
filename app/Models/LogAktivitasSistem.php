<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LogAktivitasSistem extends Model
{
    protected $connection = 'mariadb';

    protected $table = 'log_aktivitas_sistem';

    protected $primaryKey = 'log_id';

    public $timestamps = false;

    protected $fillable = [
        'waktu_kejadian',
        'akun_id',
        'nama_tabel',
        'aksi',
        'id_referensi',
        'nilai_lama',
        'nilai_baru',
    ];

    protected function casts(): array
    {
        return [
            'waktu_kejadian' => 'datetime',
        ];
    }

    public function akun(): BelongsTo
    {
        return $this->belongsTo(AkunPengguna::class, 'akun_id', 'akun_id');
    }
}
