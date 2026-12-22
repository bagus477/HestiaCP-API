<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DnsZone extends Model
{
    protected $fillable = ['user_id', 'domain_name', 'ip_address', 'status'];

    public function user() { return $this->belongsTo(User::class); }
    public function records() { return $this->hasMany(DnsRecord::class); }
}
