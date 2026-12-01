<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class TagihanBulanan extends Model
{
    protected $connection = 'mariadb';

    protected $table = 'tagihan_bulanan';

    protected $primaryKey = 'tagihan_id';

    public const CREATED_AT = 'dibuat_pada';

    public const UPDATED_AT = 'diperbarui_pada';

    protected $fillable = [
        'nomor_tagihan',
        'kontrak_id',
        'periode_bulan',
        'tanggal_terbit',
        'tanggal_jatuh_tempo',
        'biaya_sewa',
        'biaya_listrik',
        'biaya_fasilitas',
        'total_tagihan',
        'total_terbayar',
        'sisa_tagihan',
        'status_tagihan',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_terbit' => 'date:Y-m-d',
            'tanggal_jatuh_tempo' => 'date:Y-m-d',
            'biaya_sewa' => 'float',
            'biaya_listrik' => 'float',
            'biaya_fasilitas' => 'float',
            'total_tagihan' => 'float',
            'total_terbayar' => 'float',
            'sisa_tagihan' => 'float',
            'dibuat_pada' => 'datetime',
            'diperbarui_pada' => 'datetime',
        ];
    }

    public function kontrak(): BelongsTo
    {
        return $this->belongsTo(KontrakSewa::class, 'kontrak_id', 'kontrak_id');
    }

    public function pembayaran(): HasMany
    {
        return $this->hasMany(PembayaranTagihan::class, 'tagihan_id', 'tagihan_id');
    }
}
