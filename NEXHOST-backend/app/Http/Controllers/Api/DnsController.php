<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\DnsRecord;
use App\Models\DnsZone;
use App\Models\User;
use App\Services\ServerMetrics;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class DnsController extends Controller
{
    use ApiResponse;

    private const TYPES = [
        'A'     => 'Menghubungkan domain ke IPv4.',
        'AAAA'  => 'Menghubungkan domain ke IPv6.',
        'CNAME' => 'Mengarahkan domain ke domain lain.',
        'MX'    => 'Menentukan server penerima email.',
        'TXT'   => 'Menyimpan informasi teks DNS.',
    ];

    private const DOMAIN_RULE = '/^(?!-)([a-z0-9-]{1,63}\.)+[a-z]{2,}$/i';
    private const NAME_RULE   = '/^(@|(\*\.)?[a-z0-9_][a-z0-9_.-]{0,251})$/i';

    private function scoped(Request $request)
    {
        $q = DnsZone::query();

        return $request->user()->role === 'admin' ? $q : $q->where('user_id', $request->user()->id);
    }

    // Zone orang lain dibalas 404, supaya keberadaannya tidak bocor
    private function zone(Request $request, int $id): DnsZone
    {
        return $this->scoped($request)->with('user')->withCount('records')->findOrFail($id);
    }

    // GET /api/v1/dns/zones?search=&status=&per_page=
    public function index(Request $request, ServerMetrics $metrics)
    {
        $request->validate([
            'search'   => ['nullable', 'string', 'max:100'],
            'status'   => ['nullable', 'in:active,inactive'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $base  = $this->scoped($request);
        $query = (clone $base)->with('user')->withCount('records')->orderBy('id');

        if ($s = $request->query('search')) {
            $query->where('domain_name', 'like', "%{$s}%");
        }
        if ($st = $request->query('status')) {
            $query->where('status', $st);
        }

        $zones = $query->paginate((int) $request->query('per_page', 10));
        $zones->setCollection($zones->getCollection()->map(fn ($z) => $this->formatZone($z)));

        $dnsActive = (bool) (collect($metrics->services())->firstWhere('key', 'dns_server')['active'] ?? false);

        return $this->success([
            'stats' => [
                'total_zone'    => (clone $base)->count(),
                'total_records' => DnsRecord::whereIn('dns_zone_id', (clone $base)->select('id'))->count(),
            ],
            'server' => [
                'active'      => $dnsActive,
                'status'      => $dnsActive ? 'Aktif' : 'Tidak Aktif',
                'message'     => $dnsActive ? 'Layanan DNS berjalan normal dan siap digunakan.' : 'Layanan DNS tidak berjalan.',
                'primary_ns'  => config('nexhost.ns1'),
                'secondary_ns'=> config('nexhost.ns2'),
            ],
            'zones' => $zones,
        ]);
    }

    // GET /api/v1/dns/options  (isi dropdown Tipe Record)
    public function options(Request $request)
    {
        $data = [
            'types' => collect(self::TYPES)->map(fn ($desc, $t) => ['value' => $t, 'description' => $desc])->values(),
            'default_ttl'      => 3600,
            'ttl_hint'         => '3600 detik = 1 jam',
            'priority_only_for'=> ['MX'],
        ];

        if ($request->user()->role === 'admin') {
            $data['owners'] = User::orderBy('username')->get(['id', 'username', 'name']);
        }

        return $this->success($data);
    }

    // POST /api/v1/dns/zones   (tombol Simpan DNS Zone)
    public function store(Request $request)
    {
        $request->merge(['domain_name' => strtolower(trim((string) $request->input('domain_name')))]);

        $data = $request->validate([
            'domain_name' => ['required', 'string', 'max:253', 'regex:' . self::DOMAIN_RULE, 'unique:dns_zones,domain_name'],
            'ip_address'  => ['required', 'ipv4'],
            'user_id'     => ['nullable', 'exists:users,id'],
            'records'     => ['nullable', 'array', 'max:100'],
            'records.*'   => ['array'],
        ]);

        $admin   = $request->user()->role === 'admin';
        $ownerId = $admin ? ($data['user_id'] ?? $request->user()->id) : $request->user()->id;

        $records = [];
        foreach (($data['records'] ?? []) as $i => $r) {
            $records[] = $this->cleanRecord($r, "records.$i", $records);
        }
        if (! $records) {
            $records[] = ['type' => 'A', 'name' => '@', 'value' => $data['ip_address'], 'ttl' => 3600, 'priority' => null];
        }

        $zone = DB::transaction(function () use ($data, $ownerId, $records) {
            $zone = DnsZone::create([
                'user_id'     => $ownerId,
                'domain_name' => $data['domain_name'],
                'ip_address'  => $data['ip_address'],
                'status'      => 'active',
            ]);
            $zone->records()->createMany($records);

            return $zone;
        });

        ActivityLog::record($request->user()->id, 'dns.created', 'DNS Zone ditambahkan', "Zone {$zone->domain_name} dengan " . count($records) . ' record');

        return $this->success($this->formatZone($this->zone($request, $zone->id)), 'DNS Zone berhasil ditambahkan', 201);
    }

    // GET /api/v1/dns/zones/{id}   (tombol Kelola)
    public function show(Request $request, int $id)
    {
        $zone = $this->zone($request, $id);

        return $this->success($this->formatZone($zone) + [
            'records' => $zone->records()->orderBy('id')->get()->map(fn ($r) => $this->formatRecord($r)),
        ]);
    }

    // PUT /api/v1/dns/zones/{id}
    public function update(Request $request, int $id)
    {
        $zone = $this->zone($request, $id);

        if ($request->has('domain_name')) {
            $request->merge(['domain_name' => strtolower(trim((string) $request->input('domain_name')))]);
        }

        $data = $request->validate([
            'domain_name' => ['sometimes', 'string', 'max:253', 'regex:' . self::DOMAIN_RULE, Rule::unique('dns_zones', 'domain_name')->ignore($zone->id)],
            'ip_address'  => ['sometimes', 'ipv4'],
            'status'      => ['sometimes', 'in:active,inactive'],
        ]);

        // IP zone berubah: record A di root (@) yang memakai IP lama ikut diperbarui
        if (isset($data['ip_address']) && $data['ip_address'] !== $zone->ip_address) {
            $zone->records()->where('type', 'A')->where('name', '@')
                 ->where('value', $zone->ip_address)->update(['value' => $data['ip_address']]);
        }

        $zone->update($data);

        ActivityLog::record($request->user()->id, 'dns.updated', 'DNS Zone diperbarui', "Zone {$zone->domain_name} diperbarui");

        return $this->success($this->formatZone($this->zone($request, $id)), 'DNS Zone berhasil diperbarui');
    }

    // PATCH /api/v1/dns/zones/{id}/status
    public function updateStatus(Request $request, int $id)
    {
        $zone = $this->zone($request, $id);
        $data = $request->validate(['status' => ['required', 'in:active,inactive']]);

        $zone->update($data);

        $label = $data['status'] === 'active' ? 'diaktifkan' : 'dinonaktifkan';
        ActivityLog::record($request->user()->id, 'dns.status', "DNS Zone {$label}", "Zone {$zone->domain_name} {$label}");

        return $this->success($this->formatZone($this->zone($request, $id)), "DNS Zone berhasil {$label}");
    }

    // DELETE /api/v1/dns/zones/{id}
    public function destroy(Request $request, int $id)
    {
        $zone   = $this->zone($request, $id);
        $domain = $zone->domain_name;

        $zone->delete(); // record ikut terhapus (cascade)

        ActivityLog::record($request->user()->id, 'dns.deleted', 'DNS Zone dihapus', "Zone {$domain} dihapus");

        return $this->success(null, 'DNS Zone berhasil dihapus');
    }

    // GET /api/v1/dns/zones/{id}/records?search=&type=&page=&per_page=
    public function records(Request $request, int $id)
    {
        $zone = $this->zone($request, $id);

        $request->validate([
            'search'   => ['nullable', 'string', 'max:100'],
            'type'     => ['nullable', Rule::in(array_keys(self::TYPES))],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = $zone->records()->orderBy('id');

        if ($s = $request->query('search')) {
            $query->where(fn ($w) => $w->where('name', 'like', "%{$s}%")
                ->orWhere('value', 'like', "%{$s}%")
                ->orWhere('type', 'like', "%{$s}%"));
        }
        if ($t = $request->query('type')) {
            $query->where('type', $t);
        }

        // Tanpa per_page, semua record dikirim sekaligus (maksimal 100)
        $page = $query->paginate((int) $request->query('per_page', 100));

        return $this->success([
            'zone'       => $this->formatZone($zone),
            'records'    => $page->getCollection()->map(fn ($r) => $this->formatRecord($r))->values(),
            'pagination' => [
                'from'         => $page->firstItem(),
                'to'           => $page->lastItem(),
                'total'        => $page->total(),
                'current_page' => $page->currentPage(),
                'last_page'    => $page->lastPage(),
                'per_page'     => $page->perPage(),
            ],
        ]);
    }

    // POST /api/v1/dns/zones/{id}/records
    public function storeRecord(Request $request, int $id)
    {
        $zone  = $this->zone($request, $id);
        $clean = $this->cleanRecord($request->all(), '', $this->existingOf($zone));

        $rec = $zone->records()->create($clean);

        ActivityLog::record($request->user()->id, 'dns.record', 'Record DNS ditambahkan', "{$rec->type} {$rec->name} pada {$zone->domain_name}");

        return $this->success($this->formatRecord($rec), 'Record berhasil ditambahkan', 201);
    }

    // PUT /api/v1/dns/zones/{id}/records/{recordId}
    public function updateRecord(Request $request, int $id, int $recordId)
    {
        $zone = $this->zone($request, $id);
        $rec  = $zone->records()->findOrFail($recordId);

        $merged = array_merge(
            $rec->only(['type', 'name', 'value', 'ttl', 'priority']),
            $request->only(['type', 'name', 'value', 'ttl', 'priority'])
        );

        $clean = $this->cleanRecord($merged, '', $this->existingOf($zone, $rec->id));
        $rec->update($clean);

        ActivityLog::record($request->user()->id, 'dns.record', 'Record DNS diperbarui', "{$rec->type} {$rec->name} pada {$zone->domain_name}");

        return $this->success($this->formatRecord($rec->fresh()), 'Record berhasil diperbarui');
    }

    // DELETE /api/v1/dns/zones/{id}/records/{recordId}
    public function destroyRecord(Request $request, int $id, int $recordId)
    {
        $zone = $this->zone($request, $id);
        $rec  = $zone->records()->findOrFail($recordId);
        $desc = "{$rec->type} {$rec->name} pada {$zone->domain_name}";

        $rec->delete();

        ActivityLog::record($request->user()->id, 'dns.record', 'Record DNS dihapus', $desc);

        return $this->success(null, 'Record berhasil dihapus');
    }

    // ---------- validasi & format ----------

    private function key(string $path, string $field): string
    {
        return $path === '' ? $field : "$path.$field";
    }

    private function existingOf(DnsZone $zone, ?int $ignoreId = null): array
    {
        return $zone->records()
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->get(['type', 'name', 'value'])->toArray();
    }

    // Validasi satu record sesuai tipenya, lalu kembalikan versi bersih
    private function cleanRecord(array $r, string $path, array $existing): array
    {
        $r['type']  = strtoupper(trim((string) ($r['type'] ?? '')));
        $r['name']  = strtolower(trim((string) ($r['name'] ?? ''))) ?: '@';
        $r['value'] = trim((string) ($r['value'] ?? ''));
        foreach (['ttl', 'priority'] as $f) {
            if (! isset($r[$f]) || $r[$f] === '') {
                $r[$f] = null;
            }
        }
        $r['ttl'] ??= 3600;

        $v = Validator::make($r, [
            'type'     => ['required', Rule::in(array_keys(self::TYPES))],
            'name'     => ['required', 'string', 'max:253', 'regex:' . self::NAME_RULE],
            'value'    => ['required', 'string', 'max:1000'],
            'ttl'      => ['required', 'integer', 'between:60,86400'],
            'priority' => ['nullable', 'integer', 'between:0,65535'],
        ]);

        $v->after(function ($v) use ($r) {
            if ($v->errors()->any()) {
                return;
            }
            $val = $r['value'];

            if ($r['type'] === 'A' && ! filter_var($val, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
                $v->errors()->add('value', 'Nilai tipe A harus berupa alamat IPv4');
            }
            if ($r['type'] === 'AAAA' && ! filter_var($val, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6)) {
                $v->errors()->add('value', 'Nilai tipe AAAA harus berupa alamat IPv6');
            }
            if (in_array($r['type'], ['CNAME', 'MX'], true) && ! preg_match(self::DOMAIN_RULE, rtrim($val, '.'))) {
                $v->errors()->add('value', 'Nilai harus berupa nama domain');
            }
            if ($r['type'] === 'MX' && $r['priority'] === null) {
                $v->errors()->add('priority', 'Prioritas wajib diisi untuk tipe MX');
            }
            if ($r['type'] === 'CNAME' && $r['name'] === '@') {
                $v->errors()->add('name', 'CNAME tidak boleh dipasang di root domain (@)');
            }
        });

        if ($v->fails()) {
            throw ValidationException::withMessages(
                collect($v->errors()->messages())->mapWithKeys(fn ($m, $k) => [$this->key($path, $k) => $m])->all()
            );
        }

        $clean = [
            'type'     => $r['type'],
            'name'     => $r['name'],
            'value'    => in_array($r['type'], ['CNAME', 'MX'], true) ? rtrim($r['value'], '.') : $r['value'],
            'ttl'      => (int) $r['ttl'],
            'priority' => $r['type'] === 'MX' ? (int) $r['priority'] : null, // tipe lain mengabaikan prioritas
        ];

        foreach ($existing as $e) {
            if ($e['type'] === $clean['type'] && $e['name'] === $clean['name'] && $e['value'] === $clean['value']) {
                throw ValidationException::withMessages([$this->key($path, 'value') => ['Record yang sama sudah ada']]);
            }
            if ($e['name'] === $clean['name'] && ($e['type'] === 'CNAME' || $clean['type'] === 'CNAME')) {
                throw ValidationException::withMessages([$this->key($path, 'name') => ['Nama ini sudah dipakai record lain. CNAME tidak boleh berdampingan dengan record lain']]);
            }
        }

        return $clean;
    }

    private function formatZone(DnsZone $z): array
    {
        return [
            'id'             => $z->id,
            'domain_name'    => $z->domain_name,
            'ip_address'     => $z->ip_address,
            'owner'          => $z->user?->name,
            'owner_username' => $z->user?->username,
            'user_id'        => $z->user_id,
            'status'         => $z->status,
            'status_label'   => $z->status === 'active' ? 'Aktif' : 'Tidak Aktif',
            'nameserver_1'   => 'ns1.' . $z->domain_name,
            'nameserver_2'   => 'ns2.' . $z->domain_name,
            'records_count'  => (int) ($z->records_count ?? $z->records()->count()),
            'dibuat'         => $z->created_at?->format('d/m/y'),
        ];
    }

    private function formatRecord(DnsRecord $r): array
    {
        return [
            'id'       => $r->id,
            'type'     => $r->type,
            'name'     => $r->name,
            'value'    => $r->value,
            'ttl'      => $r->ttl,
            'priority' => $r->priority,
        ];
    }
}
