<?php

namespace App\Services\YouTube;

/**
 * Source of searchable video metadata. Items are normalized arrays:
 * youtube_video_id, title, channel_title, channel_id, thumbnail_url,
 * duration_seconds, embeddable, unavailable_reason, genre.
 */
interface MusicCatalog
{
    /**
     * @param  array{duration?: string, genre?: string, page_token?: string, limit?: int}  $options
     * @return array{items: array<int, array<string, mixed>>, next_page_token: ?string}
     */
    public function search(string $query, array $options = []): array;

    /**
     * Metadata for specific video IDs (missing/removed videos are omitted).
     *
     * @param  array<int, string>  $videoIds
     * @return array<string, array<string, mixed>> keyed by video ID
     */
    public function videos(array $videoIds): array;
}
