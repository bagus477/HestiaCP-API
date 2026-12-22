<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\DnsZone;
use App\Models\User;
use App\Models\Website;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Process;
use Illuminate\Validation\Rule;

class WebsiteController extends Controller
{
    use ApiResponse;

    private const TYPES = [
        'wordpress' => 'Wordpress',
        'laravel'   => 'Laravel',
        'joomla'    => 'Joomla',
        'html'      => 'HTML Statis',
        'other'     => 'Lainnya',
    ];

    private const PHP_VERSIONS = ['7.4', '8.0', '8.1', '8.2', '8.3'];

    private const DOMAIN_RULE = '/^(?!-)([a-z0-9-]{1,63}\.)+[a-z]{2,}$/i';
    private const REPO_RULE   = '/^https:\/\/[A-Za-z0-9._~:\/@\-]+$/';
    private const BRANCH_RULE = '/^[A-Za-z0-9._\/\-]+$/';

    // Admin melihat semua, user biasa hanya miliknya
    private function scoped(Request $request)
    {
        $q = Website::query();

        return $request->user()->role === 'admin'
            ? $q
            : $q->where('user_id', $request->user()->id);
    }

    // Website orang lain dibalas 404 (bukan 403), supaya keberadaannya tidak bocor
    private function findOrFail(Request $request, int $id): Website
    {
        return $this->scoped($request)->with('user')->findOrFail($id);
    }

    // GET /api/v1/websites?search=&status=&type=&per_page=
    public function index(Request $request)
    {
        $request->validate([
            'search'   => ['nullable', 'string', 'max:100'],
            'status'   => ['nullable', 'in:active,inactive'],
            'type'     => ['nullable', Rule::in(array_keys(self::TYPES))],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $admin = $request->user()->role === 'admin';
        $base  = $this->scoped($request);

        $query = (clone $base)->with('user')->latest('id');

        if ($s = $request->query('search')) {
            $query->where('domain', 'like', "%{$s}%");
        }
        if ($st = $request->query('status')) {
            $query->where('status', $st);
        }
        if ($t = $request->query('type')) {
            $query->where('type', $t);
        }

        $sites = $query->paginate((int) $request->query('per_page', 10));
        $sites->setCollection($sites->getCollection()->map(fn ($w) => $this->format($w, $admin)));

        return $this->success([
            'stats' => [
                'domain_aktif'  => $admin ? DnsZone::where('status', 'active')->count() : DnsZone::where('user_id', $request->user()->id)->where('status', 'active')->count(),
                'website_aktif' => (clone $base)->where('status', 'active')->count(),
                'ssl_aktif'     => (clone $base)->where('ssl_active', true)->count(),
            ],
            'websites' => $sites,
        ]);
    }

    // GET /api/v1/websites/options  (isi dropdown di form)
    public function options(Request $request)
    {
        $data = [
            'types'        => collect(self::TYPES)->map(fn ($label, $key) => ['value' => $key, 'label' => $label])->values(),
            'php_versions' => self::PHP_VERSIONS,
        ];

        if ($request->user()->role === 'admin') {
            $data['owners'] = User::orderBy('username')->get(['id', 'username']);
        }

        return $this->success($data);
    }

    // POST /api/v1/websites
    public function store(Request $request)
    {
        $request->merge(['domain' => strtolower(trim((string) $request->input('domain')))]);
        $this->normalizeType($request);

        $data = $request->validate([
            'domain'      => ['required', 'string', 'max:253', 'regex:' . self::DOMAIN_RULE, 'unique:websites,domain'],
            'type'        => ['nullable', Rule::in(array_keys(self::TYPES))],
            'php_version' => ['nullable', Rule::in(self::PHP_VERSIONS)],
            'git_repo'    => ['nullable', 'string', 'max:255', 'regex:' . self::REPO_RULE],
            'git_branch'  => ['nullable', 'string', 'max:100', 'regex:' . self::BRANCH_RULE],
            'user_id'     => ['nullable', 'exists:users,id'],
        ]);

        $admin = $request->user()->role === 'admin';

        // User biasa selalu jadi pemilik sendiri, user_id dari request diabaikan
        $ownerId = $admin ? ($data['user_id'] ?? $request->user()->id) : $request->user()->id;

        $site = Website::create([
            'user_id'     => $ownerId,
            'domain'      => $data['domain'],
            'type'        => $data['type'] ?? 'wordpress',
            'php_version' => $data['php_version'] ?? '8.2',
            'ssl_active'  => false,
            'git_repo'    => $data['git_repo'] ?? null,
            'git_branch'  => $data['git_branch'] ?? 'main',
            'status'      => 'active',
        ]);

        ActivityLog::record($request->user()->id, 'website.created', "Website {$site->domain} ditambahkan");

        return $this->success($this->format($site->load('user'), $admin), 'Website berhasil ditambahkan', 201);
    }

    // GET /api/v1/websites/{id}   (tombol Kelola)
    public function show(Request $request, int $id)
    {
        $site = $this->findOrFail($request, $id);

        return $this->success($this->format($site, $request->user()->role === 'admin'));
    }

    // PUT /api/v1/websites/{id}
    public function update(Request $request, int $id)
    {
        $site = $this->findOrFail($request, $id);

        if ($request->has('domain')) {
            $request->merge(['domain' => strtolower(trim((string) $request->input('domain')))]);
        }

        $this->normalizeType($request);

        $data = $request->validate([
            'domain'      => ['sometimes', 'string', 'max:253', 'regex:' . self::DOMAIN_RULE, Rule::unique('websites', 'domain')->ignore($site->id)],
            'type'        => ['sometimes', Rule::in(array_keys(self::TYPES))],
            'php_version' => ['sometimes', Rule::in(self::PHP_VERSIONS)],
            'git_repo'    => ['sometimes', 'nullable', 'string', 'max:255', 'regex:' . self::REPO_RULE],
            'git_branch'  => ['sometimes', 'string', 'max:100', 'regex:' . self::BRANCH_RULE],
            'status'      => ['sometimes', 'in:active,inactive'],
        ]);

        $site->update($data);

        ActivityLog::record($request->user()->id, 'website.updated', "Pengaturan website {$site->domain} diperbarui");

        return $this->success($this->format($site->fresh('user'), $request->user()->role === 'admin'), 'Website berhasil diperbarui');
    }

    // PATCH /api/v1/websites/{id}/status
    public function updateStatus(Request $request, int $id)
    {
        $site = $this->findOrFail($request, $id);
        $data = $request->validate(['status' => ['required', 'in:active,inactive']]);

        $site->update($data);

        $label = $data['status'] === 'active' ? 'diaktifkan' : 'dinonaktifkan';
        ActivityLog::record($request->user()->id, 'website.status', "Website {$site->domain} {$label}");

        return $this->success($this->format($site->fresh('user'), $request->user()->role === 'admin'), "Website berhasil {$label}");
    }

    // PATCH /api/v1/websites/{id}/ssl
    public function updateSsl(Request $request, int $id)
    {
        $site = $this->findOrFail($request, $id);
        $data = $request->validate(['ssl_active' => ['required', 'boolean']]);

        $site->update(['ssl_active' => $data['ssl_active']]);

        $label = $data['ssl_active'] ? 'diaktifkan' : 'dimatikan';
        ActivityLog::record($request->user()->id, 'website.ssl', "SSL website {$site->domain} {$label}");

        return $this->success($this->format($site->fresh('user'), $request->user()->role === 'admin'), "SSL berhasil {$label}");
    }

    // GET /api/v1/websites/{id}/branches
    public function branches(Request $request, int $id)
    {
        $site = $this->findOrFail($request, $id);

        if (! $site->git_repo) {
            return $this->error('Website ini belum punya repository Git', 422);
        }

        try {
            // Perintah dikirim sebagai array (bukan string shell), jadi tidak bisa disisipi perintah lain
            $result = Process::timeout(15)
                ->env(['GIT_TERMINAL_PROMPT' => '0'])
                ->run(['git', 'ls-remote', '--heads', $site->git_repo]);
        } catch (\Throwable $e) {
            return $this->error('Gagal menghubungi repository (timeout atau git tidak terpasang)', 502);
        }

        if ($result->failed()) {
            return $this->error('Repository tidak bisa diakses. Pastikan URL benar dan repository publik', 502);
        }

        $branches = collect(explode("\n", trim($result->output())))
            ->map(fn ($line) => preg_match('#refs/heads/(.+)$#', trim($line), $m) ? $m[1] : null)
            ->filter()->values();

        return $this->success([
            'current'  => $site->git_branch,
            'branches' => $branches,
        ]);
    }

    // POST /api/v1/websites/{id}/deploy   body: { "branch": "main" }
    public function deploy(Request $request, int $id)
    {
        $site = $this->findOrFail($request, $id);

        $data = $request->validate([
            'branch' => ['nullable', 'string', 'max:100', 'regex:' . self::BRANCH_RULE],
        ]);

        if (! $site->git_repo) {
            return $this->error('Website ini belum punya repository Git', 422);
        }
        if ($site->status !== 'active') {
            return $this->error('Website tidak aktif. Aktifkan dulu sebelum deploy', 422);
        }

        $branch = $data['branch'] ?? $site->git_branch;

        $site->update(['git_branch' => $branch, 'last_deployed_at' => now()]);

        ActivityLog::record($request->user()->id, 'website.deployed', "Website {$site->domain} di-deploy dari branch {$branch}");

        return $this->success($this->format($site->fresh('user'), $request->user()->role === 'admin'), "Deploy dari branch {$branch} berhasil dicatat");
    }

    // DELETE /api/v1/websites/{id}
    public function destroy(Request $request, int $id)
    {
        $site   = $this->findOrFail($request, $id);
        $domain = $site->domain;

        $site->delete();

        ActivityLog::record($request->user()->id, 'website.deleted', "Website {$domain} dihapus");

        return $this->success(null, 'Website berhasil dihapus');
    }


    // "WordPress" -> "wordpress", "HTML Statis" -> "html"
    private function normalizeType(Request $request): void
    {
        if (! $request->filled('type')) {
            return;
        }

        $raw = strtolower(trim((string) $request->input('type')));

        foreach (self::TYPES as $key => $label) {
            if ($raw === $key || $raw === strtolower($label)) {
                $raw = $key;
                break;
            }
        }

        $request->merge(['type' => $raw]);
    }

    // Bentuk data satu baris tabel
    private function format(Website $w, bool $admin): array
    {
        return [
            'id'               => $w->id,
            'domain'           => $w->domain,
            'status'           => $w->status,
            'type'             => $w->type,
            'type_label'       => self::TYPES[$w->type] ?? $w->type,
            'php_version'      => $w->php_version,
            'ssl_active'       => (bool) $w->ssl_active,
            'git_repo'         => $w->git_repo,
            'git_branch'       => $w->git_branch,
            'last_deployed_at' => $w->last_deployed_at?->format('d/m/Y, H:i:s'),
            'user_id'          => $w->user_id,
            'owner'            => $admin ? $w->user?->username : null,
            'owner_username'   => $w->user?->username,
            'status_label'     => $w->status === 'active' ? 'Aktif' : 'Tidak Aktif',
            'dibuat'           => $w->created_at?->format('d/m/y'),
        ];
    }
}
