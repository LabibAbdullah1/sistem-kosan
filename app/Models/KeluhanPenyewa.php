<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class KeluhanPenyewa extends Model
{
    protected $connection = 'mariadb';

    protected $table = 'keluhan_penyewa';

    protected $primaryKey = 'keluhan_id';

    public $timestamps = false;

    protected $fillable = [
        'kode_tiket',
        'kontrak_id',
        'kategori_keluhan',
        'judul_keluhan',
        'deskripsi_keluhan',
        'prioritas',
        'status_keluhan',
        'ditangani_oleh',
        'catatan_penanganan',
        'selesai_pada',
    ];

    protected function casts(): array
    {
        return [
            'dibuat_pada' => 'datetime',
            'selesai_pada' => 'datetime',
        ];
    }

    public function kontrak(): BelongsTo
    {
        return $this->belongsTo(KontrakSewa::class, 'kontrak_id', 'kontrak_id');
    }

    public function petugas(): BelongsTo
    {
        return $this->belongsTo(AkunPengguna::class, 'ditangani_oleh', 'akun_id');
    }
}
