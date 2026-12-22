<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MailDomain extends Model
{
    protected $fillable = ['user_id', 'domain', 'ssl_active', 'dkim_active', 'status'];

    protected function casts(): array
    {
        return ['ssl_active' => 'boolean', 'dkim_active' => 'boolean'];
    }

    public function user() { return $this->belongsTo(User::class); }
    public function accounts() { return $this->hasMany(MailAccount::class); }
}
