<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ListeningHistory extends Model
{
    protected $table = 'listening_history';

    public $timestamps = false;

    protected $fillable = ['song_id', 'played_at', 'listened_seconds'];

    protected function casts(): array
    {
        return ['played_at' => 'datetime', 'listened_seconds' => 'integer'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function song(): BelongsTo
    {
        return $this->belongsTo(Song::class);
    }
}
