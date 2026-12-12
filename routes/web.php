<?php

use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\FasilitasController;
use App\Http\Controllers\Admin\KeluhanAdminController;
use App\Http\Controllers\Admin\KonfirmasiPembayaranController;
use App\Http\Controllers\Admin\KontrakSewaController;
use App\Http\Controllers\Admin\LaporanController;
use App\Http\Controllers\Admin\MeterListrikController;
use App\Http\Controllers\Admin\OperatorController;
use App\Http\Controllers\Admin\PembayaranController;
use App\Http\Controllers\Admin\PemilikController;
use App\Http\Controllers\Admin\PengajuanSewaAdminController;
use App\Http\Controllers\Admin\PenyewaController;
use App\Http\Controllers\Admin\TagihanController;
use App\Http\Controllers\Admin\UnitPropertiController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\RegisteredUserController;
use App\Http\Controllers\LandingController;
use App\Http\Controllers\Owner\OwnerPortalController;
use App\Http\Controllers\Tenant\TenantBookingController;
use App\Http\Controllers\Tenant\TenantDashboardController;
use App\Http\Controllers\Tenant\TenantKeluhanController;
use App\Http\Controllers\Tenant\TenantPembayaranController;
use App\Http\Controllers\Tenant\TenantProfileController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', [LandingController::class, 'index'])->name('home');

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthenticatedSessionController::class, 'create'])->name('login');
    Route::post('/login', [AuthenticatedSessionController::class, 'store']);
    Route::get('/register', [RegisteredUserController::class, 'create'])->name('register');
    Route::post('/register', [RegisteredUserController::class, 'store']);
});

Route::post('/logout', [AuthenticatedSessionController::class, 'destroy'])
    ->middleware('auth')
    ->name('logout');

Route::prefix('admin')
    ->middleware(['auth', 'role:ADMIN,OPERATOR'])
    ->name('admin.')
    ->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

        Route::get('/pemilik', [PemilikController::class, 'index'])->name('pemilik.index');
        Route::post('/pemilik', [PemilikController::class, 'store'])->name('pemilik.store');
        Route::put('/pemilik/{pemilikId}', [PemilikController::class, 'update'])->name('pemilik.update');
        Route::delete('/pemilik/{pemilikId}', [PemilikController::class, 'destroy'])->name('pemilik.destroy');

        Route::get('/unit', [UnitPropertiController::class, 'index'])->name('unit.index');
        Route::post('/unit', [UnitPropertiController::class, 'store'])->name('unit.store');
        Route::put('/unit/{unitId}', [UnitPropertiController::class, 'update'])->name('unit.update');
        Route::delete('/unit/{unitId}', [UnitPropertiController::class, 'destroy'])->name('unit.destroy');

        Route::get('/fasilitas', [FasilitasController::class, 'index'])->name('fasilitas.index');
        Route::post('/fasilitas', [FasilitasController::class, 'store'])->name('fasilitas.store');
        Route::put('/fasilitas/{fasilitasId}', [FasilitasController::class, 'update'])->name('fasilitas.update');
        Route::delete('/fasilitas/{fasilitasId}', [FasilitasController::class, 'destroy'])->name('fasilitas.destroy');

        Route::get('/penyewa', [PenyewaController::class, 'index'])->name('penyewa.index');
        Route::post('/penyewa', [PenyewaController::class, 'store'])->name('penyewa.store');
        Route::post('/penyewa/{penyewaId}/reset-password', [PenyewaController::class, 'resetPassword'])->name('penyewa.reset-password');
        Route::delete('/penyewa/{penyewaId}', [PenyewaController::class, 'destroy'])->name('penyewa.destroy');

        Route::get('/kontrak', [KontrakSewaController::class, 'index'])->name('kontrak.index');
        Route::post('/kontrak', [KontrakSewaController::class, 'store'])->name('kontrak.store');
        Route::patch('/kontrak/{kontrakId}/status', [KontrakSewaController::class, 'updateStatus'])->name('kontrak.status');

        Route::get('/pemesanan-kamar', [PengajuanSewaAdminController::class, 'index'])->name('pemesanan.index');
        Route::post('/pemesanan-kamar/{pengajuanSewaId}/approve', [PengajuanSewaAdminController::class, 'approve'])->name('pemesanan.approve');
        Route::post('/pemesanan-kamar/{pengajuanSewaId}/reject', [PengajuanSewaAdminController::class, 'reject'])->name('pemesanan.reject');
        Route::get('/pemesanan-kamar/{pengajuanSewaId}/bukti', [PengajuanSewaAdminController::class, 'bukti'])->name('pemesanan.bukti');

        Route::get('/meter-listrik', [MeterListrikController::class, 'index'])->name('meter.index');
        Route::post('/meter-listrik', [MeterListrikController::class, 'store'])->name('meter.store');

        Route::get('/tagihan', [TagihanController::class, 'index'])->name('tagihan.index');
        Route::post('/tagihan/generate', [TagihanController::class, 'generate'])->name('tagihan.generate');
        Route::get('/tagihan/{tagihanId}', [TagihanController::class, 'show'])->name('tagihan.show');
        Route::get('/tagihan/{tagihanId}/cetak', [TagihanController::class, 'print'])->name('tagihan.print');
        Route::post('/tagihan/{tagihanId}/bayar', [PembayaranController::class, 'store'])->name('tagihan.bayar');

        Route::get('/konfirmasi-pembayaran', [KonfirmasiPembayaranController::class, 'index'])->name('konfirmasi.index');
        Route::post('/konfirmasi-pembayaran/{pengajuanId}/approve', [KonfirmasiPembayaranController::class, 'approve'])->name('konfirmasi.approve');
        Route::post('/konfirmasi-pembayaran/{pengajuanId}/reject', [KonfirmasiPembayaranController::class, 'reject'])->name('konfirmasi.reject');
        Route::get('/konfirmasi-pembayaran/{pengajuanId}/bukti', [KonfirmasiPembayaranController::class, 'bukti'])->name('konfirmasi.bukti');

        Route::get('/keluhan', [KeluhanAdminController::class, 'index'])->name('keluhan.index');
        Route::patch('/keluhan/{keluhanId}', [KeluhanAdminController::class, 'update'])->name('keluhan.update');

        Route::get('/laporan/okupansi', [LaporanController::class, 'okupansi'])->name('laporan.okupansi');
        Route::get('/laporan/piutang', [LaporanController::class, 'piutang'])->name('laporan.piutang');
        Route::get('/laporan/listrik', [LaporanController::class, 'listrik'])->name('laporan.listrik');
        Route::get('/laporan/pendapatan', [LaporanController::class, 'pendapatan'])->name('laporan.pendapatan');
        Route::get('/laporan/penyewa', [LaporanController::class, 'penyewa'])->name('laporan.penyewa');

        Route::get('/audit-logs', [AuditLogController::class, 'index'])
            ->middleware('role:ADMIN')
            ->name('audit-logs.index');

        Route::middleware('role:ADMIN')->group(function () {
            Route::get('/operator', [OperatorController::class, 'index'])->name('operator.index');
            Route::post('/operator', [OperatorController::class, 'store'])->name('operator.store');
            Route::put('/operator/{akunId}', [OperatorController::class, 'update'])->name('operator.update');
            Route::patch('/operator/{akunId}/status', [OperatorController::class, 'toggleStatus'])->name('operator.toggle-status');
            Route::delete('/operator/{akunId}', [OperatorController::class, 'destroy'])->name('operator.destroy');
        });
    });

Route::prefix('owner')
    ->middleware(['auth', 'role:PEMILIK'])
    ->name('owner.')
    ->group(function () {
        Route::get('/dashboard', [OwnerPortalController::class, 'dashboard'])->name('dashboard');
    });

Route::prefix('tenant')
    ->middleware(['auth', 'role:PENYEWA'])
    ->name('tenant.')
    ->group(function () {
        Route::get('/dashboard', [TenantDashboardController::class, 'index'])->name('dashboard');
        Route::post('/pemesanan-kamar', [TenantBookingController::class, 'store'])->name('pemesanan.store');
        Route::get('/pemesanan-kamar/{pengajuanSewaId}/bukti', [TenantBookingController::class, 'bukti'])->name('pemesanan.bukti');
        Route::get('/tagihan', [TenantPembayaranController::class, 'index'])->name('tagihan.index');
        Route::post('/tagihan/{tagihanId}/bayar', [TenantPembayaranController::class, 'store'])->name('tagihan.bayar');
        Route::get('/pengajuan-pembayaran/{pengajuanId}/bukti', [TenantPembayaranController::class, 'bukti'])->name('pengajuan.bukti');
        Route::get('/tagihan/{tagihanId}/cetak', [TenantPembayaranController::class, 'print'])->name('tagihan.print');
        Route::get('/keluhan', [TenantKeluhanController::class, 'index'])->name('keluhan.index');
        Route::post('/keluhan', [TenantKeluhanController::class, 'store'])->name('keluhan.store');
        Route::get('/pengaturan', [TenantProfileController::class, 'edit'])->name('pengaturan.edit');
        Route::put('/pengaturan/profil', [TenantProfileController::class, 'updateProfile'])->name('pengaturan.profil');
        Route::put('/pengaturan/password', [TenantProfileController::class, 'updatePassword'])->name('pengaturan.password');
    });
