<?php

namespace Database\Seeders;

use App\Models\HostingPackage;
use Illuminate\Database\Seeder;

class PackageSeeder extends Seeder
{
    public function run(): void
    {
        // nama => [disk MB, bandwidth GB]
        foreach ([
            'Starter' => [5120, 25],
            'Basic'   => [5120, 50],
            'Premium' => [10240, 100],
        ] as $name => [$disk, $bw]) {
            HostingPackage::updateOrCreate(['name' => $name], ['disk_quota_mb' => $disk, 'bandwidth_gb' => $bw]);
        }
    }
}
