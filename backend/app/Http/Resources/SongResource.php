<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Accepts a Song model or a normalized catalog item array. */
class SongResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $s = is_array($this->resource) ? (object) $this->resource : $this->resource;
        $reason = $s->unavailable_reason ?? null;

        return [
            'id' => $s->id ?? null,
            'youtubeVideoId' => $s->youtube_video_id,
            'title' => $s->title,
            'channelTitle' => $s->channel_title,
            'channelId' => $s->channel_id ?? null,
            'thumbnailUrl' => $s->thumbnail_url ?? null,
            'duration' => $s->duration_seconds ?? null,
            'genre' => $s->genre ?? null,
            'available' => (bool) ($s->embeddable ?? true) && $reason === null,
            'unavailableReason' => $reason,
        ];
    }
}
