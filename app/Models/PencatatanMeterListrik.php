<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PencatatanMeterListrik extends Model
{
    protected $connection = 'mariadb';

    protected $table = 'pencatatan_meter_listrik';

    protected $primaryKey = 'meter_id';

    public $timestamps = false;

    protected $fillable = [
        'unit_id',
        'periode_bulan',
        'meter_awal',
        'meter_akhir',
        'tanggal_catat',
        'dicatat_oleh',
    ];

    protected function casts(): array
    {
        return [
            'meter_awal' => 'float',
            'meter_akhir' => 'float',
            'pemakaian_kwh' => 'float',
            'tanggal_catat' => 'date:Y-m-d',
        ];
    }

    public function unit(): BelongsTo
    {
        return $this->belongsTo(UnitProperti::class, 'unit_id', 'unit_id');
    }

    public function pencatat(): BelongsTo
    {
        return $this->belongsTo(AkunPengguna::class, 'dicatat_oleh', 'akun_id');
    }
}
