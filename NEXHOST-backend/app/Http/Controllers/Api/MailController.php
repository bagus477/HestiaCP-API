<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\MailAccount;
use App\Models\MailDomain;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class MailController extends Controller
{
    use ApiResponse;

    private const DOMAIN_RULE = '/^(?!-)([a-z0-9-]{1,63}\.)+[a-z]{2,}$/i';
    private const LOCAL_RULE  = '/^[a-z0-9]([a-z0-9._-]{0,62}[a-z0-9])?$/i';

    private function scoped(Request $request)
    {
        $q = MailDomain::query();

        return $request->user()->role === 'admin' ? $q : $q->where('user_id', $request->user()->id);
    }

    // Domain orang lain dibalas 404, supaya keberadaannya tidak bocor
    private function domain(Request $request, int $id): MailDomain
    {
        return $this->scoped($request)->with('user')->withCount('accounts')->findOrFail($id);
    }

    // GET /api/v1/mail/domains?search=&status=&per_page=
    public function index(Request $request)
    {
        $request->validate([
            'search'   => ['nullable', 'string', 'max:100'],
            'status'   => ['nullable', 'in:active,inactive'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $base  = $this->scoped($request);
        $query = (clone $base)->with('user')->withCount('accounts')->orderBy('id');

        if ($s = $request->query('search')) {
            $query->where('domain', 'like', "%{$s}%");
        }
        if ($st = $request->query('status')) {
            $query->where('status', $st);
        }

        $domains = $query->paginate((int) $request->query('per_page', 10));
        $domains->setCollection($domains->getCollection()->map(fn ($d) => $this->formatDomain($d)));

        return $this->success([
            'stats' => [
                'total_domain' => (clone $base)->count(),
                'total_akun'   => MailAccount::whereIn('mail_domain_id', (clone $base)->select('id'))->count(),
            ],
            'badge'   => (clone $base)->count() . ' Domain',
            'domains' => $domains,
        ]);
    }

    // GET /api/v1/mail/options  (isi form Tambah Domain Email)
    public function options(Request $request)
    {
        $data = [
            'defaults' => ['ssl_active' => true, 'dkim_active' => true],
            'settings' => [
                ['key' => 'ssl_active',  'label' => 'Aktifkan SSL',  'description' => 'Mengamankan koneksi layanan email.'],
                ['key' => 'dkim_active', 'label' => 'Aktifkan DKIM', 'description' => 'Mengaktifkan autentikasi email.'],
            ],
            'default_quota_mb' => 1024,
        ];

        if ($request->user()->role === 'admin') {
            $data['owners'] = User::orderBy('username')->get(['id', 'username', 'name']);
        }

        return $this->success($data);
    }

    // POST /api/v1/mail/domains   (tombol Tambah Domain)
    public function store(Request $request)
    {
        $request->merge(['domain' => strtolower(trim((string) $request->input('domain')))]);

        $data = $request->validate([
            'domain'      => ['required', 'string', 'max:253', 'regex:' . self::DOMAIN_RULE, 'unique:mail_domains,domain'],
            'user_id'     => ['nullable', 'exists:users,id'],
            'ssl_active'  => ['nullable', 'boolean'],
            'dkim_active' => ['nullable', 'boolean'],
        ]);

        $admin   = $request->user()->role === 'admin';
        $ownerId = $admin ? ($data['user_id'] ?? $request->user()->id) : $request->user()->id;

        $domain = MailDomain::create([
            'user_id'     => $ownerId,
            'domain'      => $data['domain'],
            'ssl_active'  => $data['ssl_active'] ?? true,
            'dkim_active' => $data['dkim_active'] ?? true,
            'status'      => 'active',
        ]);

        ActivityLog::record($request->user()->id, 'mail.created', 'Domain email ditambahkan', "Domain {$domain->domain} ditambahkan");

        return $this->success($this->formatDomain($this->domain($request, $domain->id)), 'Domain email berhasil ditambahkan', 201);
    }

    // GET /api/v1/mail/domains/{id}   (tombol Kelola)
    public function show(Request $request, int $id)
    {
        $d = $this->domain($request, $id);

        return $this->success($this->formatDomain($d) + [
            'accounts' => $d->accounts()->orderBy('id')->get()->values()->map(fn ($a, $i) => $this->formatAccount($a) + ['no' => $i + 1]),
        ]);
    }

    // PUT /api/v1/mail/domains/{id}   (SSL, DKIM; nama domain tidak bisa diubah)
    public function update(Request $request, int $id)
    {
        $d = $this->domain($request, $id);

        $data = $request->validate([
            'ssl_active'  => ['sometimes', 'boolean'],
            'dkim_active' => ['sometimes', 'boolean'],
            'status'      => ['sometimes', 'in:active,inactive'],
        ]);

        $d->update($data);

        ActivityLog::record($request->user()->id, 'mail.updated', 'Pengaturan domain email diperbarui', "Domain {$d->domain} diperbarui");

        return $this->success($this->formatDomain($this->domain($request, $id)), 'Domain email berhasil diperbarui');
    }

    // PATCH /api/v1/mail/domains/{id}/status
    public function updateStatus(Request $request, int $id)
    {
        $d    = $this->domain($request, $id);
        $data = $request->validate(['status' => ['required', 'in:active,inactive']]);

        $d->update($data);

        $label = $data['status'] === 'active' ? 'diaktifkan' : 'dinonaktifkan';
        ActivityLog::record($request->user()->id, 'mail.status', "Domain email {$label}", "Domain {$d->domain} {$label}");

        return $this->success($this->formatDomain($this->domain($request, $id)), "Domain email berhasil {$label}");
    }

    // DELETE /api/v1/mail/domains/{id}
    public function destroy(Request $request, int $id)
    {
        $d    = $this->domain($request, $id);
        $name = $d->domain;

        $d->delete(); // akun email ikut terhapus (cascade)

        ActivityLog::record($request->user()->id, 'mail.deleted', 'Domain email dihapus', "Domain {$name} dihapus");

        return $this->success(null, 'Domain email berhasil dihapus');
    }

    // GET /api/v1/mail/domains/{id}/accounts
    public function accounts(Request $request, int $id)
    {
        $d = $this->domain($request, $id);

        return $this->success([
            'domain'   => $this->formatDomain($d),
            'accounts' => $d->accounts()->orderBy('id')->get()->values()->map(fn ($a, $i) => $this->formatAccount($a) + ['no' => $i + 1]),
        ]);
    }

    // POST /api/v1/mail/domains/{id}/accounts   body: { name, password, quota_mb }
    public function storeAccount(Request $request, int $id)
    {
        $d = $this->domain($request, $id);
        $request->merge(['name' => strtolower(trim((string) $request->input('name')))]);

        $data = $request->validate([
            'name'     => ['required', 'string', 'max:64', 'regex:' . self::LOCAL_RULE],
            'password' => ['required', 'string', 'min:8'],
            'quota_mb' => ['nullable', 'integer', 'between:50,10240'],
        ]);

        $email = "{$data['name']}@{$d->domain}";

        if (MailAccount::where('email', $email)->exists()) {
            return $this->error('Akun email sudah ada', 422, ['name' => ['Akun email sudah ada']]);
        }

        $acc = MailAccount::create([
            'user_id'        => $d->user_id,
            'mail_domain_id' => $d->id,
            'email'          => $email,
            'password'       => Hash::make($data['password']),
            'quota_mb'       => $data['quota_mb'] ?? 1024,
        ]);

        ActivityLog::record($request->user()->id, 'mail.account', 'Akun email dibuat', "Akun {$email} dibuat");

        return $this->success($this->formatAccount($acc), 'Akun email berhasil dibuat', 201);
    }

    // PUT /api/v1/mail/domains/{id}/accounts/{accountId}   (ubah kuota)
    public function updateAccount(Request $request, int $id, int $accountId)
    {
        $d   = $this->domain($request, $id);
        $acc = $d->accounts()->findOrFail($accountId);

        $data = $request->validate(['quota_mb' => ['required', 'integer', 'between:50,10240']]);
        $acc->update($data);

        ActivityLog::record($request->user()->id, 'mail.account', 'Akun email diperbarui', "Kuota {$acc->email} diubah");

        return $this->success($this->formatAccount($acc->fresh()), 'Akun email berhasil diperbarui');
    }

    // PATCH /api/v1/mail/domains/{id}/accounts/{accountId}/password
    public function resetPassword(Request $request, int $id, int $accountId)
    {
        $d    = $this->domain($request, $id);
        $acc  = $d->accounts()->findOrFail($accountId);
        $data = $request->validate(['password' => ['required', 'string', 'min:8']]);

        $acc->update(['password' => Hash::make($data['password'])]);

        ActivityLog::record($request->user()->id, 'mail.account', 'Password akun email direset', "Password {$acc->email} direset");

        return $this->success(null, 'Password akun email berhasil direset');
    }

    // DELETE /api/v1/mail/domains/{id}/accounts/{accountId}
    public function destroyAccount(Request $request, int $id, int $accountId)
    {
        $d     = $this->domain($request, $id);
        $acc   = $d->accounts()->findOrFail($accountId);
        $email = $acc->email;

        $acc->delete();

        ActivityLog::record($request->user()->id, 'mail.account', 'Akun email dihapus', "Akun {$email} dihapus");

        return $this->success(null, 'Akun email berhasil dihapus');
    }

    private function formatDomain(MailDomain $d): array
    {
        $n = (int) ($d->accounts_count ?? $d->accounts()->count());

        return [
            'id'             => $d->id,
            'domain'         => $d->domain,
            'status'         => $d->status,
            'status_label'   => $d->status === 'active' ? 'Aktif' : 'Tidak Aktif',
            'ssl_active'     => (bool) $d->ssl_active,
            'ssl_label'      => $d->ssl_active ? 'SSL Aktif' : 'SSL Tidak Aktif',
            'ssl_status_label'  => $d->ssl_active ? 'Aktif' : 'Tidak Aktif',
            'dkim_active'    => (bool) $d->dkim_active,
            'dkim_label'     => $d->dkim_active ? 'DKIM Aktif' : 'DKIM Tidak Aktif',
            'dkim_status_label' => $d->dkim_active ? 'Aktif' : 'Tidak Aktif',
            'accounts_count' => $n,
            'accounts_label' => "{$n} Akun Email",
            'owner'          => $d->user?->name,
            'owner_username' => $d->user?->username,
            'user_id'        => $d->user_id,
            'dibuat'         => $d->created_at?->format('d/m/y'),
        ];
    }

    private function formatAccount(MailAccount $a): array
    {
        return [
            'id'       => $a->id,
            'email'    => $a->email,
            'quota_mb' => $a->quota_mb,
            'dibuat'   => $a->created_at?->format('d/m/y'),
        ];
    }
}
