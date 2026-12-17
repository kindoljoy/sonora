<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PlaylistResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'coverUrl' => $this->cover_url,
            'songCount' => $this->songs_count ?? $this->whenLoaded('songs', fn () => $this->songs->count()),
            'totalDuration' => $this->whenLoaded('songs', fn () => (int) $this->songs->sum('duration_seconds')),
            // first four thumbnails for a generated collage cover (PL-07)
            'coverSongs' => $this->whenLoaded('songs', fn () => SongResource::collection($this->songs->take(4))),
            'songIds' => $this->whenLoaded('songs', fn () => $this->songs->pluck('id')),
            'songs' => $this->whenLoaded('songs', fn () => SongResource::collection($this->songs)),
            'createdAt' => $this->created_at,
            'updatedAt' => $this->updated_at,
        ];
    }
}
