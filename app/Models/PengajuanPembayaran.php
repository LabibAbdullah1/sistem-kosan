<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PengajuanPembayaran extends Model
{
    protected $connection = 'mariadb';

    protected $table = 'pengajuan_pembayaran';

    protected $primaryKey = 'pengajuan_id';

    public $timestamps = false;

    protected $fillable = [
        'kode_pengajuan',
        'tagihan_id',
        'akun_id',
        'jumlah_bayar',
        'metode_bayar',
        'referensi_bukti',
        'bukti_path',
        'status_pengajuan',
        'dikonfirmasi_oleh',
        'catatan_admin',
        'dikonfirmasi_pada',
    ];

    protected function casts(): array
    {
        return [
            'jumlah_bayar' => 'float',
            'dibuat_pada' => 'datetime',
            'dikonfirmasi_pada' => 'datetime',
        ];
    }

    public function tagihan(): BelongsTo
    {
        return $this->belongsTo(TagihanBulanan::class, 'tagihan_id', 'tagihan_id');
    }

    public function akun(): BelongsTo
    {
        return $this->belongsTo(AkunPengguna::class, 'akun_id', 'akun_id');
    }

    public function konfirmator(): BelongsTo
    {
        return $this->belongsTo(AkunPengguna::class, 'dikonfirmasi_oleh', 'akun_id');
    }
}
