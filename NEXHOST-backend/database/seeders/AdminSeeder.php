<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $password = config('nexhost.admin.password');

        if (!is_string($password) || trim($password) === '') {
            throw new \RuntimeException('NEXHOST_ADMIN_PASSWORD harus diisi sebelum menjalankan AdminSeeder.');
        }

        User::firstOrCreate(
            ['username' => 'admin'],
            [
                'name'     => 'Administrator',
                'email'    => 'admin@nexhost.test',
                'password' => $password,
                'role'     => 'admin',
                'status'   => 'active',
            ]
        );
    }
}
