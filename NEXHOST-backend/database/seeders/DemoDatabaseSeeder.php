<?php

namespace Database\Seeders;

use App\Models\HostingDatabase;
use App\Models\User;
use Illuminate\Database\Seeder;

class DemoDatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $uid = User::where('username', 'bagus')->value('id');

        // nama, tipe, ukuran MB, status
        $rows = [
            ['alvin_db',   'mysql',   248,  'active'],
            ['user01_db',  'mariadb', 128,  'active'],
            ['user02_db',  'mysql',   512,  'suspended'],
            ['website_db', 'mysql',   1024, 'active'],
        ];

        foreach ($rows as [$name, $type, $size, $status]) {
            HostingDatabase::updateOrCreate(['db_name' => $name], [
                'user_id' => $uid, 'db_user' => 'alvin_user', 'db_type' => $type,
                'host' => 'localhost', 'size_mb' => $size, 'status' => $status,
            ]);
        }
    }
}
