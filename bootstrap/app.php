<?php

use App\Http\Middleware\EnsureUserRole;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\PreventBackHistory;
use App\Services\DatabaseProcedureService;
use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            HandleInertiaRequests::class,
            PreventBackHistory::class,
        ]);

        $middleware->alias([
            'role' => EnsureUserRole::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->render(function (UniqueConstraintViolationException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return null;
            }

            $raw = $e->getMessage();
            $message = match (true) {
                str_contains($raw, 'uq_akun_email') => 'Email sudah terdaftar. Gunakan email lain.',
                str_contains($raw, 'uq_akun_username') => 'Username sudah digunakan. Pilih username lain.',
                str_contains($raw, 'uq_penyewa_nik') => 'NIK penyewa sudah terdaftar.',
                str_contains($raw, 'uq_pemilik_kode') => 'Kode pemilik sudah digunakan.',
                str_contains($raw, 'uq_pemilik_nik') => 'NIK pemilik sudah terdaftar.',
                str_contains($raw, 'uq_unit_kode') => 'Kode unit sudah digunakan.',
                str_contains($raw, 'uq_fasilitas_kode') => 'Kode fasilitas sudah digunakan.',
                str_contains($raw, 'uq_kontrak_nomor') => 'Nomor kontrak sudah digunakan.',
                str_contains($raw, 'uq_pembayaran_kode') => 'Kode pembayaran sudah pernah digunakan (duplikat).',
                str_contains($raw, 'uq_pengajuan_kode') => 'Kode pengajuan pembayaran duplikat.',
                str_contains($raw, 'uq_pengajuan_sewa_kode') => 'Kode pengajuan sewa duplikat.',
                str_contains($raw, 'uq_meter_unit_periode') => 'Meter listrik untuk kamar dan periode tersebut sudah dicatat.',
                default => 'Data atau kode yang dimasukkan sudah terdaftar (duplikat).',
            };

            return back()
                ->withInput($request->except(['password', 'password_confirmation', 'current_password']))
                ->withErrors(['database' => $message])
                ->with('error', $message);
        });

        $exceptions->render(function (QueryException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return null;
            }

            $message = app(DatabaseProcedureService::class)->extractSqlState45000Message($e);
            if ($message === null || $message === '') {
                return null;
            }

            return back()
                ->withInput($request->except(['password', 'password_confirmation', 'current_password']))
                ->withErrors(['database' => $message])
                ->with('error', $message);
        });

        $exceptions->respond(function (Response $response, \Throwable $exception, Request $request) {
            $status = $response->getStatusCode();

            if ($request->is('api/*') || $request->expectsJson()) {
                return $response;
            }

            $handledStatuses = config('app.debug')
                ? [403, 404, 419, 503]
                : [403, 404, 419, 500, 503];

            if (in_array($status, $handledStatuses, true)) {
                return Inertia::render('Errors/Error', [
                    'status' => $status,
                    'homeUrl' => $request->user()?->homeRoute() ?? route('home'),
                    'isAuthenticated' => (bool) $request->user(),
                ])
                    ->toResponse($request)
                    ->setStatusCode($status);
            }

            return $response;
        });
    })->create();
