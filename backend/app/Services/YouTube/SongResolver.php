<?php

namespace App\Services\YouTube;

use App\Models\Song;
use Illuminate\Support\Facades\Cache;

/**
 * Turns a YouTube video ID into a stored Song reference. Search results are
 * briefly cached so saving a just-found video costs no extra quota; stored
 * metadata older than the configured age is refreshed (PRD §9.2, rule 8).
 */
class SongResolver
{
    public function __construct(private readonly MusicCatalog $catalog) {}

    public static function rememberItems(array $items): void
    {
        foreach ($items as $item) {
            Cache::put("yt:video:{$item['youtube_video_id']}", $item, now()->addDay());
        }
    }

    /** @return Song|null null when the video does not exist on YouTube */
    public function resolve(string $videoId): ?Song
    {
        $song = Song::where('youtube_video_id', $videoId)->first();
        $maxAge = config('services.youtube.metadata_max_age_days', 30);

        if ($song && $song->metadata_updated_at?->gt(now()->subDays($maxAge))) {
            return $song;
        }

        $item = Cache::get("yt:video:{$videoId}") ?? ($this->catalog->videos([$videoId])[$videoId] ?? null);

        if (! $item) {
            if ($song) {
                // Business rule 9: keep the reference, mark it unavailable
                $song->update(['embeddable' => false, 'unavailable_reason' => 'Video sudah tidak tersedia di YouTube.', 'metadata_updated_at' => now()]);
            }

            return $song;
        }

        return Song::updateOrCreate(
            ['youtube_video_id' => $videoId],
            [...array_diff_key($item, ['youtube_video_id' => 1]), 'genre' => $item['genre'] ?? $song?->genre, 'metadata_updated_at' => now()],
        );
    }
}
