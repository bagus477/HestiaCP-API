<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Backup extends Model
{
    protected $fillable = [
        'user_id', 'filename', 'backup_type', 'components', 'format', 'location',
        'file_path', 'size_bytes', 'type', 'status',
    ];

    protected function casts(): array
    {
        return ['components' => 'array'];
    }

    public function user() { return $this->belongsTo(User::class); }
}
