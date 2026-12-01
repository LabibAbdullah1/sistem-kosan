<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class AkunPengguna extends Authenticatable
{
    use Notifiable;

    protected $connection = 'mariadb';

    protected $table = 'akun_pengguna';

    protected $primaryKey = 'akun_id';

    public const CREATED_AT = 'dibuat_pada';

    public const UPDATED_AT = 'diperbarui_pada';

    protected $fillable = [
        'nama_lengkap',
        'username',
        'email',
        'password_hash',
        'peran',
        'status_aktif',
    ];

    protected $hidden = [
        'password_hash',
    ];

    protected function casts(): array
    {
        return [
            'status_aktif' => 'boolean',
            'dibuat_pada' => 'datetime',
            'diperbarui_pada' => 'datetime',
        ];
    }

    public function getAuthPassword(): string
    {
        return $this->password_hash;
    }

    public function pemilik(): HasOne
    {
        return $this->hasOne(PemilikProperti::class, 'akun_id', 'akun_id');
    }

    public function penyewa(): HasOne
    {
        return $this->hasOne(Penyewa::class, 'akun_id', 'akun_id');
    }

    public function homeRoute(): string
    {
        return match ($this->peran) {
            'ADMIN', 'OPERATOR' => route('admin.dashboard'),
            'PEMILIK' => route('owner.dashboard'),
            'PENYEWA' => route('tenant.dashboard'),
            default => route('login'),
        };
    }
}
