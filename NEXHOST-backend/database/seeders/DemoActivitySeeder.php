<?php

namespace Database\Seeders;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Database\Seeder;

class DemoActivitySeeder extends Seeder
{
    public function run(): void
    {
        $adminId = User::where('username', 'admin')->value('id');

        $rows = [
            ['user.created',     'Pengguna baru ditambahkan',     'Admin menambahkan pengguna baru',        '16:40'],
            ['website.created',  'Website berhasil dibuat',       'user.tkj berhasil ditambahkan',          '15:45'],
            ['database.created','Database dibuat',                'Database db_user berhasil dibuat',       '14:20'],
            ['website.ssl',      'SSL berhasil diaktifkan',       'SSL untuk user.tkj telah aktif',         '13:10'],
            ['service.restarted','Layanan server dimulai ulang',  'Web Server berhasil dijalankan kembali', '09:15'],
        ];

        foreach ($rows as [$action, $title, $detail, $jam]) {
            $log = new ActivityLog([
                'user_id'     => $adminId,
                'action'      => $action,
                'description' => $title,
                'detail'      => $detail,
            ]);
            [$h, $m] = explode(':', $jam);
            $log->created_at = now()->setTime((int) $h, (int) $m);
            $log->updated_at = $log->created_at;
            $log->save();
        }
    }
}
