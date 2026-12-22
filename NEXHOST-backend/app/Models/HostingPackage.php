<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HostingPackage extends Model
{
    protected $fillable = ['name', 'disk_quota_mb', 'bandwidth_gb'];

    public function users() { return $this->hasMany(User::class, 'package_id'); }
}
