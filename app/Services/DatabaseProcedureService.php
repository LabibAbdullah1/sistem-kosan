<?php

namespace App\Services;

use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DatabaseProcedureService
{
    /**
     * Execute a MariaDB stored procedure and convert SQLSTATE 45000 into a validation error.
     *
     * @param  array<int, mixed>  $bindings
     */
    public function call(string $procedure, array $bindings = []): void
    {
        $placeholders = implode(', ', array_fill(0, count($bindings), '?'));
        $sql = "CALL {$procedure}({$placeholders})";

        try {
            DB::connection('mariadb')->statement($sql, $bindings);
        } catch (QueryException $e) {
            $this->rethrowIfUserDefinedSignal($e);
            throw $e;
        }
    }

    /**
     * Wrap direct writes guarded by MariaDB BEFORE/AFTER triggers (e.g. meter readings).
     *
     * @template TReturn
     * @param  callable(): TReturn  $callback
     * @return TReturn
     */
    public function runGuardedWrite(callable $callback): mixed
    {
        try {
            return $callback();
        } catch (QueryException $e) {
            $this->rethrowIfUserDefinedSignal($e);
            throw $e;
        }
    }

    public function extractSqlState45000Message(QueryException $e): ?string
    {
        $sqlState = (string) ($e->errorInfo[0] ?? $e->getCode());
        $driverCode = (int) ($e->errorInfo[1] ?? 0);

        if ($sqlState === '23000' && $driverCode === 1062) {
            return 'GAGAL: Data atau kode transaksi sudah pernah digunakan (duplikat).';
        }

        if ($sqlState !== '45000' && $driverCode !== 1644) {
            return null;
        }

        $rawMessage = (string) ($e->errorInfo[2] ?? $e->getMessage());

        return trim(preg_replace('/^1644\s+/', '', $rawMessage) ?? $rawMessage);
    }

    private function rethrowIfUserDefinedSignal(QueryException $e): void
    {
        $message = $this->extractSqlState45000Message($e);

        if ($message !== null && $message !== '') {
            throw ValidationException::withMessages([
                'database' => $message,
            ]);
        }
    }
}
