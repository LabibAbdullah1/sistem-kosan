<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PembayaranTagihan extends Model
{
    protected $connection = 'mariadb';

    protected $table = 'pembayaran_tagihan';

    protected $primaryKey = 'pembayaran_id';

    public $timestamps = false;

    protected $fillable = [
        'kode_pembayaran',
        'tagihan_id',
        'tanggal_bayar',
        'jumlah_bayar',
        'metode_bayar',
        'referensi_bukti',
        'diinput_oleh',
        'catatan',
    ];

    protected function casts(): array
    {
        return [
            'tanggal_bayar' => 'datetime',
            'jumlah_bayar' => 'float',
        ];
    }

    public function tagihan(): BelongsTo
    {
        return $this->belongsTo(TagihanBulanan::class, 'tagihan_id', 'tagihan_id');
    }

    public function penginput(): BelongsTo
    {
        return $this->belongsTo(AkunPengguna::class, 'diinput_oleh', 'akun_id');
    }
}
