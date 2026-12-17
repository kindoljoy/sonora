<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ApiUsageLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'service', 'endpoint', 'quota_units', 'status_code', 'success',
        'error_code', 'error_message', 'duration_ms', 'created_at',
    ];

    protected function casts(): array
    {
        return ['success' => 'boolean', 'created_at' => 'datetime'];
    }
}
