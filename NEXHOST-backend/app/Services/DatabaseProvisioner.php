<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Process;

class DatabaseProvisioner
{
    public function enabled(): bool
    {
        return (bool) config('nexhost.db_provision');
    }

    private function conn()
    {
        $a = config('nexhost.db_admin');

        config(['database.connections.provision' => [
            'driver'   => 'mariadb',
            'host'     => $a['host'],
            'port'     => $a['port'],
            'database' => 'information_schema',
            'username' => $a['username'],
            'password' => $a['password'],
            'charset'  => 'utf8mb4',
        ]]);

        return DB::connection('provision');
    }

    // Nama dan user SUDAH divalidasi regex ketat di controller. Password di-escape lewat PDO::quote.
    public function create(string $db, string $user, string $host, string $password, bool $userExists): void
    {
        $c   = $this->conn();
        $pdo = $c->getPdo();
        $u   = $pdo->quote($user);
        $h   = $pdo->quote($host);
        $p   = $pdo->quote($password);
        $grantDb = str_replace('_', '\\_', $db); // "_" adalah wildcard di GRANT

        $c->unprepared("CREATE DATABASE `{$db}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

        try {
            if (! $userExists) {
                $c->unprepared("CREATE USER {$u}@{$h} IDENTIFIED BY {$p}");
            }
            $c->unprepared("GRANT ALL PRIVILEGES ON `{$grantDb}`.* TO {$u}@{$h}");
        } catch (\Throwable $e) {
            $c->unprepared("DROP DATABASE IF EXISTS `{$db}`"); // batalkan, jangan setengah jadi
            throw $e;
        }
    }

    public function drop(string $db, string $user, string $host, bool $dropUser): void
    {
        $c   = $this->conn();
        $pdo = $c->getPdo();

        $c->unprepared("DROP DATABASE IF EXISTS `{$db}`");
        if ($dropUser) {
            $c->unprepared('DROP USER IF EXISTS ' . $pdo->quote($user) . '@' . $pdo->quote($host));
        }
    }

    public function exists(string $db): bool
    {
        return (bool) $this->conn()->selectOne(
            'SELECT 1 AS x FROM information_schema.schemata WHERE schema_name = ?', [$db]
        );
    }

    public function sizeMb(string $db): int
    {
        $row = $this->conn()->selectOne(
            'SELECT COALESCE(SUM(data_length + index_length), 0) AS b FROM information_schema.tables WHERE table_schema = ?',
            [$db]
        );

        return (int) ceil(((float) $row->b) / 1048576);
    }

    public function dump(string $db): string
    {
        $a = config('nexhost.db_admin');

        foreach (['mariadb-dump', 'mysqldump'] as $bin) {
            $r = Process::timeout(120)->env(['MYSQL_PWD' => $a['password']])->run([
                $bin, '--single-transaction', '--routines',
                '--host=' . $a['host'], '--port=' . $a['port'], '--user=' . $a['username'], $db,
            ]);
            if ($r->successful()) {
                return $r->output();
            }
        }

        throw new \RuntimeException('Dump gagal');
    }
}
