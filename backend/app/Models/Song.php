<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/** A YouTube video reference with permitted metadata (PRD §9.2). */
class Song extends Model
{
    use HasFactory;

    protected $fillable = [
        'youtube_video_id', 'title', 'channel_title', 'channel_id', 'thumbnail_url',
        'duration_seconds', 'embeddable', 'unavailable_reason', 'genre', 'metadata_updated_at',
    ];

    protected function casts(): array
    {
        return [
            'duration_seconds' => 'integer',
            'embeddable' => 'boolean',
            'metadata_updated_at' => 'datetime',
        ];
    }

    public function isAvailable(): bool
    {
        return $this->embeddable && $this->unavailable_reason === null;
    }
}
