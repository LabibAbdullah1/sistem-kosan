<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MasterFasilitas extends Model
{
    protected $connection = 'mariadb';

    protected $table = 'master_fasilitas';

    protected $primaryKey = 'fasilitas_id';

    public $timestamps = false;

    protected $fillable = [
        'kode_fasilitas',
        'nama_fasilitas',
        'biaya_bulanan_default',
        'satuan',
        'status_tersedia',
    ];

    protected function casts(): array
    {
        return [
            'biaya_bulanan_default' => 'float',
            'status_tersedia' => 'boolean',
        ];
    }
}
