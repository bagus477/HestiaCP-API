<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HostingDatabase extends Model
{
    protected $table = 'hosting_databases';
    protected $fillable = ['user_id', 'db_name', 'db_user', 'db_type', 'host', 'size_mb', 'status'];

    public function user() { return $this->belongsTo(User::class); }
}
