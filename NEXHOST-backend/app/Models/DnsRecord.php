<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DnsRecord extends Model
{
    protected $fillable = ['dns_zone_id', 'type', 'name', 'value', 'ttl', 'priority'];

    public function zone() { return $this->belongsTo(DnsZone::class, 'dns_zone_id'); }
}
