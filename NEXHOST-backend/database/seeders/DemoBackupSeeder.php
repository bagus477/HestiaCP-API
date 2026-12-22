<?php

namespace Database\Seeders;

use App\Models\Backup;
use App\Models\User;
use Illuminate\Database\Seeder;

class DemoBackupSeeder extends Seeder
{
    public function run(): void
    {
        // pemilik, ukuran MB, tanggal
        $rows = [
            ['bagus', 1229, '2026-11-28'],   // 1.2 GB
            ['yanto', 2355, '2026-11-27'],   // 2.3 GB
            ['dani',   850, '2026-11-25'],   // 850 MB
            ['tommy', 1434, '2026-11-24'],   // 1.4 GB
        ];

        foreach ($rows as [$username, $mb, $date]) {
            $b = Backup::firstOrNew(['filename' => "backup_{$username}.tar"]);
            $b->fill([
                'user_id'     => User::where('username', $username)->value('id'),
                'backup_type' => 'full',
                'components'  => ['home', 'mysql', 'email_forwarders', 'email_filters'],
                'format'      => 'tar',
                'location'    => 'local',
                'file_path'   => "backups/backup_{$username}.tar",
                'size_bytes'  => $mb * 1048576,
                'type'        => 'manual',
                'status'      => 'done',
            ]);
            $b->created_at = "{$date} 10:00:00";
            $b->updated_at = "{$date} 10:00:00";
            $b->save();
        }
    }
}
