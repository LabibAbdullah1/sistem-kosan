<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DepositKontrak extends Model
{
    protected $connection = 'mariadb';

    protected $table = 'deposit_kontrak';

    protected $primaryKey = 'deposit_id';

    public $timestamps = false;

    protected $fillable = [
        'kontrak_id',
        'jumlah_deposit',
        'tanggal_setor',
        'status_deposit',
        'jumlah_dikembalikan',
        'tanggal_penyelesaian',
        'alasan_potongan',
    ];

    protected function casts(): array
    {
        return [
            'jumlah_deposit' => 'float',
            'jumlah_dikembalikan' => 'float',
            'tanggal_setor' => 'date:Y-m-d',
            'tanggal_penyelesaian' => 'date:Y-m-d',
        ];
    }

    public function kontrak(): BelongsTo
    {
        return $this->belongsTo(KontrakSewa::class, 'kontrak_id', 'kontrak_id');
    }
}
