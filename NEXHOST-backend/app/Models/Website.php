<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Website extends Model
{
    protected $fillable = [
        'user_id', 'domain', 'type', 'php_version', 'ssl_active',
        'ip_address', 'git_repo', 'git_branch', 'status', 'last_deployed_at',
    ];

    protected function casts(): array
    {
        return [
            'ssl_active'       => 'boolean',
            'last_deployed_at' => 'datetime',
        ];
    }

    public function user() { return $this->belongsTo(User::class); }
}
