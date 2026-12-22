<?php

namespace App\Services;

use App\Models\Backup;
use App\Models\DnsZone;
use App\Models\HostingDatabase;
use App\Models\MailDomain;
use App\Models\User;

class BackupBuilder
{
    public const COMPONENTS = [
        'home'             => ['label' => 'Home Directory',   'description' => 'Mencadangkan file website dan file pengguna.'],
        'mysql'            => ['label' => 'MySQL Databases',  'description' => 'Mencadangkan database MySQL.'],
        'email_forwarders' => ['label' => 'Email Forwarders', 'description' => 'Mencadangkan pengaturan penerusan email.'],
        'email_filters'    => ['label' => 'Email Filters',    'description' => 'Mencadangkan aturan penyaringan email.'],
    ];

    public function dir(): string
    {
        $d = storage_path('app/backups');
        if (! is_dir($d)) {
            mkdir($d, 0775, true);
        }

        return $d;
    }

    private function json($data): string
    {
        return json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    // Arsip .tar berisi data pengguna dari database. Hash password tidak ikut ($hidden pada model)
    public function build(User $user, array $components, string $path): void
    {
        @unlink($path);
        $tar = new \PharData($path);

        $tar->addFromString('manifest.json', $this->json([
            'app'        => 'NexHost',
            'type'       => 'full',
            'user'       => $user->username,
            'components' => $components,
            'created_at' => now()->toIso8601String(),
        ]));

        if (in_array('home', $components, true)) {
            $tar->addFromString('home/websites.json', $this->json($user->websites()->get()->toArray()));
            $tar->addFromString('home/dns.json', $this->json(DnsZone::with('records')->where('user_id', $user->id)->get()->toArray()));
        }

        if (in_array('mysql', $components, true)) {
            $dbs = HostingDatabase::where('user_id', $user->id)->get();
            $tar->addFromString('mysql/databases.json', $this->json($dbs->toArray()));

            $prov = app(DatabaseProvisioner::class);
            if ($prov->enabled()) {
                foreach ($dbs as $d) {
                    try {
                        if ($prov->exists($d->db_name)) {
                            $tar->addFromString("mysql/{$d->db_name}.sql", $prov->dump($d->db_name));
                        }
                    } catch (\Throwable $e) {
                        report($e); // satu database gagal tidak menggagalkan seluruh backup
                    }
                }
            }
        }

        if (in_array('email_forwarders', $components, true)) {
            $tar->addFromString('email/domains.json', $this->json(MailDomain::with('accounts')->where('user_id', $user->id)->get()->toArray()));
        }
        if (in_array('email_filters', $components, true)) {
            $tar->addFromString('email/filters.json', '[]');
        }

        unset($tar); // tulis ke disk
        clearstatcache(true, $path);

        if (! file_exists($path)) {
            throw new \RuntimeException('Arsip tidak terbentuk');
        }
    }

    // Untuk data demo yang tidak punya file asli
    public function placeholder(Backup $b, string $path): void
    {
        @unlink($path);
        $tar = new \PharData($path);
        $tar->addFromString('manifest.json', $this->json([
            'app'  => 'NexHost',
            'note' => 'Data contoh: arsip asli tidak ada di server.',
            'file' => $b->filename,
        ]));
        unset($tar);
        clearstatcache(true, $path);
    }
}
