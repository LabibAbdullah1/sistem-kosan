<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PengajuanSewa extends Model
{
    protected $connection = 'mariadb';

    protected $table = 'pengajuan_sewa';

    protected $primaryKey = 'pengajuan_sewa_id';

    public $timestamps = false;

    protected $fillable = [
        'kode_pengajuan',
        'unit_id',
        'penyewa_id',
        'tanggal_mulai',
        'tanggal_selesai',
        'nominal_bayar_awal',
        'metode_bayar',
        'referensi_bukti',
        'bukti_bayar_path',
        'catatan_penyewa',
        'status_pengajuan',
        'diproses_oleh',
        'catatan_admin',
        'diproses_pada',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_mulai' => 'date:Y-m-d',
            'tanggal_selesai' => 'date:Y-m-d',
            'nominal_bayar_awal' => 'float',
            'dibuat_pada' => 'datetime',
            'diproses_pada' => 'datetime',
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

    public function pemroses(): BelongsTo
    {
        return $this->belongsTo(AkunPengguna::class, 'diproses_oleh', 'akun_id');
    }
}
