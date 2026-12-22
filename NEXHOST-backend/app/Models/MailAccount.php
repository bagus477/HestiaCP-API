<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MailAccount extends Model
{
    protected $fillable = ['user_id', 'mail_domain_id', 'email', 'password', 'quota_mb'];

    // Hash password tidak ikut tampil di response JSON
    protected $hidden = ['password'];

    public function user() { return $this->belongsTo(User::class); }
    public function domain() { return $this->belongsTo(MailDomain::class, 'mail_domain_id'); }
}
