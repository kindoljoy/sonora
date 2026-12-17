<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Content-free usage event used only for aggregate admin metrics. */
class ActivityEvent extends Model
{
    public const SEARCH = 'search';
    public const PLAY = 'play';

    public $timestamps = false;

    protected $fillable = ['user_id', 'type', 'created_at'];

    protected function casts(): array
    {
        return ['created_at' => 'datetime'];
    }

    public static function record(string $type, ?int $userId): void
    {
        static::create(['type' => $type, 'user_id' => $userId, 'created_at' => now()]);
    }
}
