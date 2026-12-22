<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\HostingPackage;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    use ApiResponse;

    private const DOMAIN_RULE = '/^(?!-)([a-z0-9-]{1,63}\.)+[a-z]{2,}$/i';

    // GET /api/v1/users?search=&status=&per_page=
    public function index(Request $request)
    {
        $request->validate([
            'search'   => ['nullable', 'string', 'max:50'],
            'status'   => ['nullable', 'in:active,suspended'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = User::with('package')->latest('id');

        if ($search = $request->query('search')) {
            $query->where('username', 'like', "%{$search}%");
        }
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $users = $query->paginate((int) $request->query('per_page', 10));
        $users->setCollection($users->getCollection()->map(fn ($u) => $this->format($u)));

        return $this->success([
            'stats' => [
                'total_pengguna' => User::count(),
                'pengguna_aktif' => User::where('status', 'active')->count(),
                'ditangguhkan'   => User::where('status', 'suspended')->count(),
                'paket_hosting'  => User::whereNotNull('package_id')->count(),
            ],
            'users' => $users,
        ]);
    }

    // GET /api/v1/packages  (isi dropdown Paket Hosting + nilai awal Disc Space & Bandwidth)
    public function packages()
    {
        return $this->success(
            HostingPackage::orderBy('disk_quota_mb')->get()->map(fn ($p) => [
                'id'            => $p->id,
                'name'          => $p->name,
                'disk_quota_mb' => $p->disk_quota_mb,
                'disk_quota_gb' => round($p->disk_quota_mb / 1024, 1),
                'bandwidth_gb'  => $p->bandwidth_gb,
            ])
        );
    }

    // POST /api/v1/users   (tombol Simpan Pengguna)
    public function store(Request $request)
    {
        $this->normalize($request);

        $data = $request->validate([
            'username'      => ['required', 'string', 'alpha_dash', 'min:3', 'max:30', 'unique:users,username'],
            'email'         => ['required', 'email', 'max:255', 'unique:users,email'],
            'name'          => ['nullable', 'string', 'max:255'],
            'password'      => ['required', 'string', 'min:8'],
            'package_id'    => ['nullable', 'exists:hosting_packages,id'],
            'main_domain'   => ['nullable', 'string', 'max:253', 'regex:' . self::DOMAIN_RULE, 'unique:users,main_domain'],
            'disk_quota_gb' => ['nullable', 'numeric', 'min:1', 'max:1000'],
            'bandwidth_gb'  => ['nullable', 'integer', 'min:1', 'max:100000'],
            'status'        => ['nullable', 'in:active,suspended'],
            'role'          => ['nullable', 'in:admin,user'],
        ]);

        $user = User::create([
            'username'      => $data['username'],
            'email'         => $data['email'],
            'name'          => $data['name'] ?? $data['username'],
            'password'      => $data['password'], // di-hash otomatis oleh cast
            'package_id'    => $data['package_id'] ?? null,
            'main_domain'   => $data['main_domain'] ?? null,
            'disk_quota_mb' => isset($data['disk_quota_gb']) ? (int) round($data['disk_quota_gb'] * 1024) : null,
            'bandwidth_gb'  => $data['bandwidth_gb'] ?? null,
            'role'          => $data['role'] ?? 'user',
            'status'        => $data['status'] ?? 'active',
        ]);

        ActivityLog::record(
            $request->user()->id,
            'user.created',
            'Pengguna baru ditambahkan',
            "{$request->user()->name} menambahkan pengguna {$user->username}"
        );

        return $this->success($this->format($user->load('package')), 'Pengguna berhasil ditambahkan', 201);
    }

    // GET /api/v1/users/{user}
    public function show(User $user)
    {
        return $this->success($this->format($user->load('package')));
    }

    // PUT /api/v1/users/{user}
    public function update(Request $request, User $user)
    {
        $this->normalize($request);

        $data = $request->validate([
            'username'      => ['sometimes', 'string', 'alpha_dash', 'min:3', 'max:30', 'unique:users,username,' . $user->id],
            'email'         => ['sometimes', 'email', 'max:255', 'unique:users,email,' . $user->id],
            'name'          => ['sometimes', 'string', 'max:255'],
            'password'      => ['sometimes', 'string', 'min:8'],
            'package_id'    => ['sometimes', 'nullable', 'exists:hosting_packages,id'],
            'main_domain'   => ['sometimes', 'nullable', 'string', 'max:253', 'regex:' . self::DOMAIN_RULE, 'unique:users,main_domain,' . $user->id],
            'disk_quota_gb' => ['sometimes', 'nullable', 'numeric', 'min:1', 'max:1000'],
            'bandwidth_gb'  => ['sometimes', 'nullable', 'integer', 'min:1', 'max:100000'],
            'disk_used_mb'  => ['sometimes', 'integer', 'min:0'],
            'role'          => ['sometimes', 'in:admin,user'],
            'status'        => ['sometimes', 'in:active,suspended'],
        ]);

        $isSelf = $user->id === $request->user()->id;

        if ($isSelf && (($data['status'] ?? 'active') === 'suspended' || ($data['role'] ?? 'admin') !== 'admin')) {
            return $this->error('Anda tidak bisa menonaktifkan atau menurunkan role akun sendiri', 422);
        }

        if (array_key_exists('disk_quota_gb', $data)) {
            $data['disk_quota_mb'] = $data['disk_quota_gb'] === null ? null : (int) round($data['disk_quota_gb'] * 1024);
            unset($data['disk_quota_gb']);
        }

        $user->update($data);

        if (($data['status'] ?? null) === 'suspended') {
            $user->tokens()->delete(); // langsung ter-logout
        }

        ActivityLog::record($request->user()->id, 'user.updated', "Data pengguna {$user->username} diperbarui");

        return $this->success($this->format($user->fresh('package')), 'Pengguna berhasil diperbarui');
    }

    // PATCH /api/v1/users/{user}/status
    public function updateStatus(Request $request, User $user)
    {
        $data = $request->validate(['status' => ['required', 'in:active,suspended']]);

        if ($user->id === $request->user()->id && $data['status'] === 'suspended') {
            return $this->error('Anda tidak bisa menangguhkan akun sendiri', 422);
        }

        $user->update(['status' => $data['status']]);

        if ($data['status'] === 'suspended') {
            $user->tokens()->delete();
        }

        $label = $data['status'] === 'suspended' ? 'ditangguhkan' : 'diaktifkan kembali';
        ActivityLog::record($request->user()->id, 'user.status', "Pengguna {$user->username} {$label}");

        return $this->success($this->format($user->load('package')), "Pengguna berhasil {$label}");
    }

    // DELETE /api/v1/users/{user}
    public function destroy(Request $request, User $user)
    {
        if ($user->id === $request->user()->id) {
            return $this->error('Anda tidak bisa menghapus akun sendiri', 422);
        }

        $username = $user->username;
        $user->tokens()->delete();
        $user->delete();

        ActivityLog::record($request->user()->id, 'user.deleted', "Pengguna {$username} dihapus");

        return $this->success(null, 'Pengguna berhasil dihapus');
    }

    // Domain huruf kecil, string kosong dianggap tidak diisi
    private function normalize(Request $request): void
    {
        foreach (['main_domain', 'disk_quota_gb', 'bandwidth_gb', 'package_id'] as $f) {
            if ($request->has($f) && trim((string) $request->input($f)) === '') {
                $request->merge([$f => null]);
            }
        }
        if ($request->filled('main_domain')) {
            $request->merge(['main_domain' => strtolower(trim((string) $request->input('main_domain')))]);
        }
    }

    // Bentuk data satu baris tabel / isi form edit
    private function format(User $u): array
    {
        // Kuota per user menimpa kuota paket
        $quota = $u->disk_quota_mb ?? $u->package?->disk_quota_mb;
        $bw    = $u->bandwidth_gb ?? $u->package?->bandwidth_gb;

        return [
            'id'            => $u->id,
            'name'          => $u->name,
            'username'      => $u->username,
            'email'         => $u->email,
            'role'          => $u->role,
            'status'        => $u->status,
            'package'       => $u->package?->name,
            'package_id'    => $u->package_id,
            'main_domain'   => $u->main_domain,
            'disk_used_mb'  => (int) $u->disk_used_mb,
            'disk_quota_mb' => $quota,
            'disk_quota_gb' => $quota ? round($quota / 1024, 1) : null,
            'bandwidth_gb'  => $bw,
            'disk_label'    => $this->mb($u->disk_used_mb) . ' / ' . ($quota ? $this->mb($quota) : '-'),
            'dibuat'        => $u->created_at?->format('d/m/y'),
            'created_at'    => $u->created_at?->toISOString(),
        ];
    }

    // 2560 -> "2.5 GB", 350 -> "350 MB", 10240 -> "10 GB"
    private function mb(?int $mb): string
    {
        $mb ??= 0;

        if ($mb < 1024) {
            return $mb . ' MB';
        }

        return rtrim(rtrim(number_format($mb / 1024, 1, '.', ''), '0'), '.') . ' GB';
    }
}
