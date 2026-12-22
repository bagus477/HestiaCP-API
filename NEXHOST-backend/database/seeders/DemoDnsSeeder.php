<?php

namespace Database\Seeders;

use App\Models\DnsZone;
use App\Models\User;
use Illuminate\Database\Seeder;

class DemoDnsSeeder extends Seeder
{
    public function run(): void
    {
        // domain, pemilik, IP, jumlah record
        $zones = [
            ['birdsongcafe.com', 'bagus', '192.168.1.10', 8],
            ['novaro.com',       'yanto', '192.168.1.11', 12],
            ['flowmint.com',     'dani',  '192.168.1.12', 5],
            ['growlio.com',      'tommy', '192.168.1.13', 7],
        ];

        foreach ($zones as [$domain, $owner, $ip, $count]) {
            $zone = DnsZone::updateOrCreate(['domain_name' => $domain], [
                'user_id'    => User::where('username', $owner)->value('id'),
                'ip_address' => $ip,
                'status'     => 'active',
            ]);

            $zone->records()->delete();

            // IP mail = IP zone + 10 di oktet terakhir (192.168.1.10 -> 192.168.1.20)
            $parts = explode('.', $ip);
            $parts[3] = (int) $parts[3] + 10;
            $mailIp = implode('.', $parts);

            // 4 record pertama sama dengan desain Kelola DNS
            $records = [
                ['A',     '@',      $ip,                 null],
                ['CNAME', 'www',    $domain,             null],
                ['MX',    '@',      "mail.$domain",      10],
                ['A',     'mail',   $mailIp,             null],
                ['TXT',   '@',      'v=spf1 a mx ~all',  null],
                ['A',     'api',    $ip,                 null],
                ['TXT',   '_dmarc', 'v=DMARC1; p=none',  null],
                ['CNAME', 'ftp',    $domain,             null],
                ['A',     'dev',    $ip,                 null],
                ['CNAME', 'blog',   $domain,             null],
                ['CNAME', 'shop',   $domain,             null],
                ['MX',    '@',      "mail2.$domain",     20],
            ];

            foreach (array_slice($records, 0, $count) as [$type, $name, $value, $prio]) {
                $zone->records()->create([
                    'type' => $type, 'name' => $name, 'value' => $value, 'ttl' => 3600, 'priority' => $prio,
                ]);
            }
        }
    }
}
