<?php

namespace Database\Seeders;

use App\Models\HostingPackage;
use App\Models\User;
use Illuminate\Database\Seeder;

class DemoUserSeeder extends Seeder
{
    public function run(): void
    {
        $rows = [
            ['bagus', 'Premium', 2560, 'active'],
            ['yanto', 'Basic',    350, 'active'],
            ['dani',  'Starter', 1229, 'suspended'],
            ['tommy', 'Starter', 1536, 'active'],
        ];

        foreach ($rows as [$username, $package, $used, $status]) {
            User::updateOrCreate(['username' => $username], [
                'name'         => ucfirst($username),
                'email'        => "{$username}@nexhost.test",
                'password'     => 'password123',
                'role'         => 'user',
                'status'       => $status,
                'package_id'   => HostingPackage::where('name', $package)->value('id'),
                'disk_used_mb' => $used,
            ]);
        }
    }
}
