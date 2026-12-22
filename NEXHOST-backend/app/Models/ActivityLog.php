<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ActivityLog extends Model
{
    protected $fillable = ['user_id', 'action', 'description', 'detail'];

    // Pilihan badge "Semua Aktivitas"
    public const CATEGORIES = [
        'pengguna' => 'Pengguna',
        'website'  => 'Website',
        'ssl'      => 'SSL',
        'database' => 'Database',
        'backup'   => 'Backup',
        'layanan'  => 'Layanan Server',
        'mail'     => 'Mail',
        'dns'      => 'DNS',
        'akun'     => 'Akun & Login',
    ];

    public function user() { return $this->belongsTo(User::class); }

    // ActivityLog::record($userId, 'user.created', 'Pengguna baru ditambahkan', 'Admin menambahkan pengguna baru')
    public static function record(?int $userId, string $action, string $description, ?string $detail = null): self
    {
        return static::create([
            'user_id'     => $userId,
            'action'      => $action,
            'description' => $description,
            'detail'      => $detail,
        ]);
    }

    // Kategori (penentu ikon) diturunkan dari awalan action
    public static function categoryOf(string $action): string
    {
        return match (true) {
            $action === 'website.ssl'           => 'ssl',
            str_starts_with($action, 'user.')     => 'pengguna',
            str_starts_with($action, 'website.')  => 'website',
            str_starts_with($action, 'database.') => 'database',
            str_starts_with($action, 'backup.')   => 'backup',
            str_starts_with($action, 'service.')  => 'layanan',
            str_starts_with($action, 'mail.')     => 'mail',
            str_starts_with($action, 'dns.')      => 'dns',
            default                               => 'akun',
        };
    }

    public static function applyCategory($query, string $kategori)
    {
        return match ($kategori) {
            'ssl'      => $query->where('action', 'website.ssl'),
            'pengguna' => $query->where('action', 'like', 'user.%'),
            'website'  => $query->where('action', 'like', 'website.%')->where('action', '!=', 'website.ssl'),
            'database' => $query->where('action', 'like', 'database.%'),
            'backup'   => $query->where('action', 'like', 'backup.%'),
            'layanan'  => $query->where('action', 'like', 'service.%'),
            'mail'     => $query->where('action', 'like', 'mail.%'),
            'dns'      => $query->where('action', 'like', 'dns.%'),
            'akun'     => $query->where(fn ($w) => $w->where('action', 'login')->orWhere('action', 'like', 'profile.%')),
            default    => $query,
        };
    }
}
