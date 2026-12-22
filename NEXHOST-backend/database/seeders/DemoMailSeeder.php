<?php

namespace Database\Seeders;

use App\Models\MailAccount;
use App\Models\MailDomain;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoMailSeeder extends Seeder
{
    public function run(): void
    {
        // domain, pemilik, ssl, dkim, jumlah akun
        $rows = [
            ['nexhost.com',   'bagus', true,  true,  8],
            ['alvin.com',     'bagus', true,  true,  5],
            ['websiteku.com', 'yanto', false, true,  3],
            ['user.com',      'tommy', true,  false, 1],
        ];

        // 8 nama pertama sama dengan desain Kelola Mail
        $names = ['admin', 'info', 'support', 'sales', 'finance', 'contact', 'hello', 'marketing'];

        foreach ($rows as [$domain, $owner, $ssl, $dkim, $count]) {
            $uid = User::where('username', $owner)->value('id');

            $d = MailDomain::updateOrCreate(['domain' => $domain], [
                'user_id' => $uid, 'ssl_active' => $ssl, 'dkim_active' => $dkim, 'status' => 'active',
            ]);

            $d->accounts()->delete();

            foreach (array_slice($names, 0, $count) as $n) {
                MailAccount::create([
                    'user_id' => $uid, 'mail_domain_id' => $d->id, 'email' => "$n@$domain",
                    'password' => Hash::make('password123'), 'quota_mb' => 1024,
                ]);
            }
        }
    }
}
