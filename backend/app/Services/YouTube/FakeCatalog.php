<?php

namespace App\Services\YouTube;

/** Offline catalog backed by config/demo_catalog.php (YOUTUBE_DRIVER=fake). */
class FakeCatalog implements MusicCatalog
{
    public static function videoId(int $index): string
    {
        return sprintf('demo%07d', $index + 1);
    }

    /** @return array<string, array<string, mixed>> */
    public static function all(): array
    {
        $items = [];
        foreach (config('demo_catalog') as $i => [$title, $channel, $duration, $genre, $unavailable]) {
            $id = self::videoId($i);
            $items[$id] = [
                'youtube_video_id' => $id,
                'title' => $title,
                'channel_title' => $channel,
                'channel_id' => null,
                'thumbnail_url' => null,
                'duration_seconds' => $duration,
                'embeddable' => $unavailable === null,
                'unavailable_reason' => $unavailable,
                'genre' => $genre,
            ];
        }

        return $items;
    }

    public function search(string $query, array $options = []): array
    {
        $terms = array_filter(preg_split('/\s+/', mb_strtolower(trim($query))));
        $genre = $options['genre'] ?? null;
        $duration = $options['duration'] ?? 'any';
        $limit = $options['limit'] ?? 20;
        $offset = (int) ($options['page_token'] ?? 0);

        $results = array_values(array_filter(self::all(), function ($item) use ($terms, $genre, $duration) {
            $haystack = mb_strtolower("{$item['title']} {$item['channel_title']} {$item['genre']}");
            foreach ($terms as $t) {
                if (! str_contains($haystack, $t)) {
                    return false;
                }
            }
            if ($genre && $item['genre'] !== $genre) {
                return false;
            }

            return match ($duration) {
                'short' => $item['duration_seconds'] < 240,
                'medium' => $item['duration_seconds'] >= 240 && $item['duration_seconds'] <= 1200,
                'long' => $item['duration_seconds'] > 1200,
                default => true,
            };
        }));

        $page = array_slice($results, $offset, $limit);
        $next = $offset + $limit < count($results) ? (string) ($offset + $limit) : null;

        return ['items' => $page, 'next_page_token' => $next];
    }

    public function videos(array $videoIds): array
    {
        return array_intersect_key(self::all(), array_flip($videoIds));
    }
}
