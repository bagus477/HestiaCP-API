<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\HostingDatabase;
use App\Models\User;
use App\Services\DatabaseProvisioner;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DatabaseController extends Controller
{
    use ApiResponse;

    private const TYPES = ['mariadb' => 'MariaDB', 'mysql' => 'MySQL'];

    private const NAME_RULE = '/^[a-z][a-z0-9_]{2,63}$/';
    private const USER_RULE = '/^[a-z][a-z0-9_]{2,31}$/';
    private const HOST_RULE = '/^(localhost|%|(\d{1,3}\.){3}\d{1,3}|[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?)$/';

    private const RESERVED_DB   = ['mysql', 'information_schema', 'performance_schema', 'sys', 'test', 'nexhost'];
    private const RESERVED_USER = ['root', 'mysql', 'mariadb', 'nexhost', 'admin'];

    private function scoped(Request $request)
    {
        $q = HostingDatabase::query();

        return $request->user()->role === 'admin' ? $q : $q->where('user_id', $request->user()->id);
    }

    // Database orang lain dibalas 404, supaya keberadaannya tidak bocor
    private function find(Request $request, int $id): HostingDatabase
    {
        return $this->scoped($request)->with('user')->findOrFail($id);
    }

    // GET /api/v1/databases?search=&status=&per_page=
    public function index(Request $request)
    {
        $request->validate([
            'search'   => ['nullable', 'string', 'max:100'],
            'status'   => ['nullable', 'in:active,suspended'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $base  = $this->scoped($request);
        $query = (clone $base)->with('user')->orderBy('id');

        if ($s = $request->query('search')) {
            $query->where(fn ($w) => $w->where('db_name', 'like', "%{$s}%")->orWhere('db_user', 'like', "%{$s}%"));
        }
        if ($st = $request->query('status')) {
            $query->where('status', $st);
        }

        $page = $query->paginate((int) $request->query('per_page', 10));
        $page->setCollection($page->getCollection()->map(fn ($d) => $this->format($d)));

        $storage = (int) (clone $base)->sum('size_mb');

        return $this->success([
            'stats' => [
                'total_database'   => (clone $base)->count(),
                'total_db_user'    => (clone $base)->distinct()->count('db_user'),
                'total_storage'    => $this->mb($storage),
                'total_storage_mb' => $storage,
            ],
            'databases' => $page,
        ]);
    }

    // GET /api/v1/databases/options  (isi form Tambah Database)
    public function options(Request $request)
    {
        $data = [
            'types'        => collect(self::TYPES)->map(fn ($l, $k) => ['value' => $k, 'label' => $l])->values(),
            'default_type' => 'mariadb',
            'default_host' => 'localhost',
        ];

        if ($request->user()->role === 'admin') {
            $data['owners'] = User::orderBy('username')->get(['id', 'username', 'name']);
        }

        return $this->success($data);
    }

    // POST /api/v1/databases   (tombol Simpan Database)
    public function store(Request $request, DatabaseProvisioner $prov)
    {
        $this->normalize($request);

        $appUser = (string) config('database.connections.' . config('database.default') . '.username');
        $appDb   = (string) config('database.connections.' . config('database.default') . '.database');

        $data = $request->validate([
            'db_name'  => ['required', 'string', 'regex:' . self::NAME_RULE, 'unique:hosting_databases,db_name',
                           Rule::notIn(array_merge(self::RESERVED_DB, [$appDb]))],
            'db_user'  => ['required', 'string', 'regex:' . self::USER_RULE,
                           Rule::notIn(array_merge(self::RESERVED_USER, [$appUser]))],
            'password' => ['required', 'string', 'min:8', 'max:100', 'confirmed'],
            'db_type'  => ['required', Rule::in(array_keys(self::TYPES))],
            'host'     => ['required', 'string', 'max:253', 'regex:' . self::HOST_RULE],
            'user_id'  => ['nullable', 'exists:users,id'],
        ]);

        $admin   = $request->user()->role === 'admin';
        $ownerId = (int) ($admin ? ($data['user_id'] ?? $request->user()->id) : $request->user()->id);

        // Username yang sama boleh dipakai beberapa database, tapi hanya oleh pemilik dan host yang sama
        $existing = HostingDatabase::where('db_user', $data['db_user'])->first();
        if ($existing && (int) $existing->user_id !== $ownerId) {
            return $this->error('Data tidak valid', 422, ['db_user' => ['Username database sudah dipakai pengguna lain']]);
        }
        if ($existing && $existing->host !== $data['host']) {
            return $this->error('Data tidak valid', 422, ['host' => ["Username ini sudah terdaftar dengan host {$existing->host}"]]);
        }

        if ($prov->enabled()) {
            try {
                $prov->create($data['db_name'], $data['db_user'], $data['host'], $data['password'], (bool) $existing);
            } catch (\Throwable $e) {
                report($e);
                return $this->error('Gagal membuat database di server', 502);
            }
        }

        $db = HostingDatabase::create([
            'user_id' => $ownerId,
            'db_name' => $data['db_name'],
            'db_user' => $data['db_user'],
            'db_type' => $data['db_type'],
            'host'    => $data['host'],
            'size_mb' => 0,
            'status'  => 'active',
        ]);

        ActivityLog::record($request->user()->id, 'database.created', 'Database dibuat', "Database {$db->db_name} berhasil dibuat");

        return $this->success($this->format($db->load('user')), 'Database berhasil dibuat', 201);
    }

    // GET /api/v1/databases/{id}   (ikon mata + isi dialog hapus)
    public function show(Request $request, int $id, DatabaseProvisioner $prov)
    {
        $d = $this->find($request, $id);

        if ($prov->enabled()) {
            try {
                if ($prov->exists($d->db_name)) {
                    $d->update(['size_mb' => $prov->sizeMb($d->db_name)]);
                }
            } catch (\Throwable $e) {
                report($e); // ukuran lama tetap dipakai
            }
        }

        $f = $this->format($d);

        return $this->success($f + [
            'detail' => [
                'nama_file'      => $d->db_name,
                'nama_user'      => $d->db_user,
                'jenis_database' => $f['type_label'],
                'jenis_host'     => $d->host,
                'ukuran_file'    => $f['size_label'],
            ],
        ]);
    }

    // PATCH /api/v1/databases/{id}/status   (badge Aktif / Ditangguhkan)
    public function updateStatus(Request $request, int $id)
    {
        $d    = $this->find($request, $id);
        $data = $request->validate(['status' => ['required', 'in:active,suspended']]);

        $d->update($data);

        $label = $data['status'] === 'active' ? 'diaktifkan' : 'ditangguhkan';
        ActivityLog::record($request->user()->id, 'database.status', "Database {$label}", "Database {$d->db_name} {$label}");

        return $this->success($this->format($d->fresh('user')), "Database berhasil {$label}");
    }

    // GET /api/v1/databases/{id}/download   (ikon unduh)
    public function download(Request $request, int $id, DatabaseProvisioner $prov)
    {
        $d = $this->find($request, $id);

        if ($prov->enabled() && $this->onServer($prov, $d->db_name)) {
            try {
                $sql = $prov->dump($d->db_name);
            } catch (\Throwable $e) {
                report($e);
                return $this->error('Gagal membuat file backup', 502);
            }
        } else {
            $sql = "-- NexHost: mode pencatatan (provisioning nonaktif).\n"
                 . "-- Database {$d->db_name} belum ada di server, jadi file ini hanya kerangka.\n"
                 . "CREATE DATABASE IF NOT EXISTS `{$d->db_name}`;\n";
        }

        ActivityLog::record($request->user()->id, 'database.download', "Download file {$d->db_name}", "Database {$d->db_name} diunduh");

        return response($sql, 200, [
            'Content-Type'        => 'application/sql',
            'Content-Disposition' => 'attachment; filename="' . $d->db_name . '.sql"',
        ]);
    }

    // DELETE /api/v1/databases/{id}   (tombol di dialog "Hapus Database?")
    public function destroy(Request $request, int $id, DatabaseProvisioner $prov)
    {
        $d = $this->find($request, $id);

        // User server ikut dihapus hanya kalau tidak dipakai database lain
        $dropUser = ! HostingDatabase::where('db_user', $d->db_user)->where('id', '!=', $d->id)->exists();

        if ($prov->enabled()) {
            try {
                $prov->drop($d->db_name, $d->db_user, $d->host, $dropUser);
            } catch (\Throwable $e) {
                report($e);
                return $this->error('Gagal menghapus database di server', 502);
            }
        }

        $name = $d->db_name;
        $d->delete();

        ActivityLog::record($request->user()->id, 'database.deleted', 'Database dihapus', "Database {$name} dihapus");

        return $this->success(null, 'Database berhasil dihapus');
    }

    private function onServer(DatabaseProvisioner $prov, string $db): bool
    {
        try {
            return $prov->exists($db);
        } catch (\Throwable $e) {
            report($e);
            return false;
        }
    }

    // Huruf kecil, host kosong = localhost, tipe diterima dengan atau tanpa huruf besar
    private function normalize(Request $request): void
    {
        $request->merge([
            'db_name' => strtolower(trim((string) $request->input('db_name'))),
            'db_user' => strtolower(trim((string) $request->input('db_user'))),
            'host'    => strtolower(trim((string) $request->input('host'))) ?: 'localhost',
            'db_type' => strtolower(trim((string) $request->input('db_type'))) ?: 'mariadb',
        ]);
    }

    private function format(HostingDatabase $d): array
    {
        $size = $this->mb($d->size_mb);

        return [
            'id'             => $d->id,
            'db_name'        => $d->db_name,
            'db_user'        => $d->db_user,
            'host'           => $d->host,
            'db_type'        => $d->db_type,
            'type_label'     => self::TYPES[$d->db_type] ?? $d->db_type,
            'size_mb'        => (int) $d->size_mb,
            'size_label'     => $size,
            'status'         => $d->status,
            'status_label'   => $d->status === 'active' ? 'Aktif' : 'Ditangguhkan',
            'confirm_label'  => "Pengguna: {$d->db_user} · Ukuran: {$size}",
            'user_id'        => $d->user_id,
            'owner_username' => $d->user?->username,
            'dibuat'         => $d->created_at?->format('d/m/y'),
        ];
    }

    // 248 -> "248 MB", 1024 -> "1 GB", 1912 -> "1.9 GB"
    private function mb(?int $mb): string
    {
        $mb ??= 0;

        if ($mb < 1024) {
            return $mb . ' MB';
        }

        return rtrim(rtrim(number_format($mb / 1024, 1, '.', ''), '0'), '.') . ' GB';
    }
}
