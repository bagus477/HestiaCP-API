<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\DnsZone;
use App\Models\HostingDatabase;
use App\Models\MailAccount;
use App\Models\User;
use App\Models\Website;
use App\Traits\ApiResponse;
use Illuminate\Http\Request;

class HeaderController extends Controller
{
    use ApiResponse;

    // GET /api/v1/notifications  (ikon lonceng)
    public function notifications(Request $request)
    {
        $user   = $request->user();
        $readAt = $user->notifications_read_at;

        $query = ActivityLog::query()->with('user')
            ->where('action', '!=', 'login') // login terlalu sering, tidak dianggap notifikasi
            ->latest();

        if ($user->role !== 'admin') {
            $query->where('user_id', $user->id);
        }

        $download = $request->query('jenis') === 'download';
        if ($download) {
            $query->where('action', 'like', '%.download');
        }

        $unread = (clone $query)->when($readAt, fn ($q) => $q->where('created_at', '>', $readAt))->count();

        $items = $query->limit(10)->get()->map(fn ($l) => [
            'id'       => $l->id,
            'pesan'    => $l->description,
            'pengguna' => $l->user?->name ?? 'Sistem',
            'waktu'    => $l->created_at->format('d/m/Y, H:i:s'),
            'waktu_label' => ($l->created_at->isToday() ? 'Hari ini' : ($l->created_at->isYesterday() ? 'Kemarin' : $l->created_at->format('d/m/Y'))) . ' - ' . $l->created_at->format('H.i'),
            'belum_dibaca' => $readAt === null || $l->created_at->gt($readAt),
        ]);

        return $this->success([
            'unread_count' => $unread,
            'items'        => $items,
            'footer'       => 'Menampilkan ' . $items->count() . ($download ? ' file download' : ' notifikasi'),
        ]);
    }

    // POST /api/v1/notifications/read  (tandai semua sudah dibaca)
    public function markRead(Request $request)
    {
        $request->user()->forceFill(['notifications_read_at' => now()])->save();

        return $this->success(['unread_count' => 0], 'Semua notifikasi ditandai sudah dibaca');
    }

    // GET /api/v1/search?q=  (kotak Search di header)
    public function search(Request $request)
    {
        $data = $request->validate(['q' => ['required', 'string', 'min:2', 'max:50']]);

        $user  = $request->user();
        $admin = $user->role === 'admin';
        $like  = '%' . $data['q'] . '%';
        $own   = fn ($q) => $admin ? $q : $q->where('user_id', $user->id);

        $results = [
            'users' => $admin
                ? User::where(fn ($w) => $w->where('username', 'like', $like)
                        ->orWhere('name', 'like', $like)
                        ->orWhere('email', 'like', $like))
                    ->limit(5)->get(['id', 'username', 'name', 'email'])
                : [],
            'websites'  => $own(Website::query())->where('domain', 'like', $like)->limit(5)->get(['id', 'domain', 'status']),
            'dns'       => $own(DnsZone::query())->where('domain_name', 'like', $like)->limit(5)->get(['id', 'domain_name']),
            'mail'      => $own(MailAccount::query())->where('email', 'like', $like)->limit(5)->get(['id', 'email']),
            'databases' => $own(HostingDatabase::query())->where('db_name', 'like', $like)->limit(5)->get(['id', 'db_name']),
        ];

        $total = collect($results)->sum(fn ($r) => count($r));

        return $this->success(['query' => $data['q'], 'total' => $total, 'results' => $results]);
    }

    // GET /api/v1/help  (ikon tanda tanya)
    public function help()
    {
        return $this->success([
            'app'     => 'NexHost',
            'version' => '1.0.0',
            'support' => [
                'email' => config('nexhost.support_email', 'support@nexhost.test'),
                'jam'   => 'Senin - Jumat, 08.00 - 17.00 WIB',
            ],
            'faq' => [
                ['q' => 'Bagaimana menambah pengguna baru?',  'a' => 'Buka menu Users lalu klik Tambah Pengguna. Hanya admin yang bisa melakukannya.'],
                ['q' => 'Apa arti status Ditangguhkan?',      'a' => 'Akun tidak bisa login sampai diaktifkan kembali oleh admin.'],
                ['q' => 'Lupa password, bagaimana?',          'a' => 'Hubungi admin untuk mereset password akun Anda.'],
                ['q' => 'Kenapa Mail Server Tidak Aktif?',    'a' => 'Layanan belum berjalan di server. Hubungi admin server.'],
            ],
        ]);
    }
}
