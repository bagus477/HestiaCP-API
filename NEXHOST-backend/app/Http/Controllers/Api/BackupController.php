<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Backup;
use App\Models\User;
use App\Services\BackupBuilder;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class BackupController extends Controller
{
    use ApiResponse;

    private const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

    private function scoped(Request $request)
    {
        $q = Backup::query();

        return $request->user()->role === 'admin' ? $q : $q->where('user_id', $request->user()->id);
    }

    // Backup orang lain dibalas 404, supaya keberadaannya tidak bocor
    private function find(Request $request, int $id): Backup
    {
        return $this->scoped($request)->with('user')->findOrFail($id);
    }

    // GET /api/v1/backups?search=&per_page=
    public function index(Request $request)
    {
        $request->validate([
            'search'   => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $base  = $this->scoped($request);
        $query = (clone $base)->with('user')->orderByDesc('created_at')->orderByDesc('id');

        if ($s = $request->query('search')) {
            $query->where(fn ($w) => $w->where('filename', 'like', "%{$s}%")
                ->orWhereHas('user', fn ($u) => $u->where('username', 'like', "%{$s}%")));
        }

        $page = $query->paginate((int) $request->query('per_page', 10));
        $page->setCollection($page->getCollection()->map(fn ($b) => $this->format($b)));

        $bytes = (int) (clone $base)->sum('size_bytes');

        return $this->success([
            'stats' => [
                'total_backup'       => (clone $base)->count(),
                'total_ukuran'       => $this->size($bytes),
                'total_ukuran_bytes' => $bytes,
            ],
            'backups' => $page,
        ]);
    }

    // GET /api/v1/backups/options   (isi form Buat Backup Baru)
    public function options(Request $request)
    {
        $admin = $request->user()->role === 'admin';

        $owners = $admin
            ? User::where('role', 'user')->orderBy('id')->get(['id', 'username', 'name'])
            : User::where('id', $request->user()->id)->get(['id', 'username', 'name']);

        return $this->success([
            'owners' => $owners,
            'types'  => [[
                'value'       => 'full',
                'label'       => 'Full Backup',
                'description' => 'Mencadangkan seluruh data akun pengguna dalam satu arsip.',
                'selected'    => true,
            ]],
            'components' => collect(BackupBuilder::COMPONENTS)
                ->map(fn ($c, $k) => ['value' => $k, 'label' => $c['label'], 'description' => $c['description'], 'checked' => true])
                ->values(),
            'locations' => [[
                'value'       => 'local',
                'label'       => 'Penyimpanan Lokal (Server)',
                'description' => 'Backup akan disimpan pada penyimpanan server.',
            ]],
        ]);
    }

    // POST /api/v1/backups   (tombol Generate Backup)
    public function store(Request $request, BackupBuilder $builder)
    {
        $admin = $request->user()->role === 'admin';

        $data = $request->validate([
            'user_id'      => $admin ? ['required', 'exists:users,id'] : ['nullable'],
            'backup_type'  => ['nullable', Rule::in(['full'])],
            'components'   => ['nullable', 'array', 'min:1'],
            'components.*' => ['string', Rule::in(array_keys(BackupBuilder::COMPONENTS))],
            'location'     => ['nullable', Rule::in(['local'])],
        ]);

        // User biasa selalu mencadangkan dirinya sendiri, user_id dari request diabaikan
        $owner      = $admin ? User::findOrFail($data['user_id']) : $request->user();
        $components = array_values(array_unique($data['components'] ?? array_keys(BackupBuilder::COMPONENTS)));
        $filename   = $this->uniqueName($owner->username);
        $path       = $builder->dir() . '/' . $filename;

        try {
            $builder->build($owner, $components, $path);
        } catch (\Throwable $e) {
            report($e);
            @unlink($path);

            return $this->error('Gagal membuat file backup', 502);
        }

        $b = Backup::create([
            'user_id'     => $owner->id,
            'filename'    => $filename,
            'backup_type' => 'full',
            'components'  => $components,
            'format'      => 'tar',
            'location'    => 'local',
            'file_path'   => 'backups/' . $filename,
            'size_bytes'  => filesize($path),
            'type'        => 'manual',
            'status'      => 'done',
        ]);

        ActivityLog::record($request->user()->id, 'backup.created', 'Backup berhasil dibuat', "Backup {$filename} untuk {$owner->username} berhasil dibuat");

        return $this->success($this->format($b->load('user')), 'Backup berhasil dibuat', 201);
    }

    // GET /api/v1/backups/{id}   (ikon mata)
    public function show(Request $request, int $id)
    {
        $b = $this->find($request, $id);
        $f = $this->format($b);

        return $this->success($f + [
            'detail' => [
                'nama_file_backup' => $b->filename,
                'nama_pengguna'    => $b->user?->username,
                'jenis_backup'     => 'Full Backup',
                'ukuran_file'      => $f['size_label'],
                'tanggal_dibuat'   => $f['tanggal'],
                'format_file'      => strtoupper($b->format),
            ],
            'components' => collect($b->components ?? [])
                ->map(fn ($k) => BackupBuilder::COMPONENTS[$k]['label'] ?? $k)->values(),
        ]);
    }

    // GET /api/v1/backups/{id}/download   (ikon unduh)
    public function download(Request $request, int $id, BackupBuilder $builder)
    {
        $b    = $this->find($request, $id);
        $path = $builder->dir() . '/' . $b->filename;
        $temp = false;

        if (! file_exists($path)) {
            $path = sys_get_temp_dir() . '/' . uniqid('bk_', true) . '.tar';
            $builder->placeholder($b, $path);
            $temp = true;
        }

        ActivityLog::record($request->user()->id, 'backup.download', 'Download file ' . ucfirst($b->filename), "Backup {$b->filename} diunduh");

        $resp = response()->download($path, $b->filename, ['Content-Type' => 'application/x-tar']);

        return $temp ? $resp->deleteFileAfterSend(true) : $resp;
    }

    // DELETE /api/v1/backups/{id}   (tombol di dialog "Hapus Backup?")
    public function destroy(Request $request, int $id, BackupBuilder $builder)
    {
        $b    = $this->find($request, $id);
        $name = $b->filename;

        @unlink($builder->dir() . '/' . $name);
        $b->delete();

        ActivityLog::record($request->user()->id, 'backup.deleted', 'Backup dihapus', "Backup {$name} dihapus");

        return $this->success(null, 'Backup berhasil dihapus');
    }

    private function uniqueName(string $username): string
    {
        $base = "backup_{$username}";
        $name = "{$base}.tar";

        if (Backup::where('filename', $name)->exists()) {
            $stamp = now()->format('Ymd_His');
            $name  = "{$base}_{$stamp}.tar";
            $i = 1;
            while (Backup::where('filename', $name)->exists()) {
                $name = "{$base}_{$stamp}_{$i}.tar";
                $i++;
            }
        }

        return $name;
    }

    private function format(Backup $b): array
    {
        $size    = $this->size((int) $b->size_bytes);
        $tanggal = $this->tanggal($b->created_at);
        $user    = $b->user?->username;

        return [
            'id'             => $b->id,
            'filename'       => $b->filename,
            'title_label'    => ucfirst($b->filename),
            'username'       => $user,
            'user_label'     => "Pengguna : {$user}",
            'status'         => $b->status,
            'status_label'   => ['done' => 'Tersedia', 'pending' => 'Diproses', 'failed' => 'Gagal'][$b->status] ?? $b->status,
            'size_bytes'     => (int) $b->size_bytes,
            'size_label'     => $size,
            'tanggal'        => $tanggal,
            'info_label'     => "Size {$size} - {$tanggal}",
            'confirm_label'  => "Pengguna: {$user} · Ukuran: {$size}",
            'backup_type'    => $b->backup_type,
            'format'         => strtoupper($b->format),
            'user_id'        => $b->user_id,
            'dibuat'         => $b->created_at?->format('d/m/y'),
        ];
    }

    // 1288490188 -> "1.2 GB", 891289600 -> "850 MB", 20480 -> "20 KB"
    private function size(int $bytes): string
    {
        if ($bytes < 1048576) {
            return ceil($bytes / 1024) . ' KB';
        }

        $mb = $bytes / 1048576;
        if ($mb < 1024) {
            return round($mb) . ' MB';
        }

        return rtrim(rtrim(number_format($mb / 1024, 1, '.', ''), '0'), '.') . ' GB';
    }

    // 28 Nov 2026
    private function tanggal($t): string
    {
        return $t->format('j') . ' ' . self::MONTHS[(int) $t->format('n') - 1] . ' ' . $t->format('Y');
    }
}
