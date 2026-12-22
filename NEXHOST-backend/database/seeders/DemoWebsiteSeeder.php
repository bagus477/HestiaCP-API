<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Website;
use Illuminate\Database\Seeder;

class DemoWebsiteSeeder extends Seeder
{
    public function run(): void
    {
        $rows = [
            // domain, pemilik, jenis, status, ssl
            ['birdsongcafe.com', 'bagus', 'wordpress', 'active',   true],
            ['novaro.com',       'bagus', 'laravel',   'active',   true],
            ['flowmint.com',     'yanto', 'wordpress', 'active',   true],
            ['growlio.com',      'tommy', 'joomla',    'inactive', false],
        ];

        foreach ($rows as [$domain, $owner, $type, $status, $ssl]) {
            Website::updateOrCreate(['domain' => $domain], [
                'user_id'     => User::where('username', $owner)->value('id'),
                'type'        => $type,
                'php_version' => '8.2',
                'ssl_active'  => $ssl,
                'git_branch'  => 'main',
                'status'      => $status,
            ]);
        }
    }
}
