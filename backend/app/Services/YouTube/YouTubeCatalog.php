<?php

namespace App\Services\YouTube;

use App\Models\ApiUsageLog;
use DateInterval;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * YouTube Data API v3 client (search.list + videos.list).
 * The API key never leaves the server. Every call is logged with its
 * quota cost for admin monitoring (PRD §5.16, §8.4).
 */
class YouTubeCatalog implements MusicCatalog
{
    private const QUOTA = ['search.list' => 100, 'videos.list' => 1];

    public function __construct(private readonly array $config) {}

    public function search(string $query, array $options = []): array
    {
        $params = array_filter([
            'part' => 'snippet',
            // YouTube has no genre filter; the genre is used as an extra keyword.
            'q' => trim($query.' '.($options['genre'] ?? '')),
            'type' => 'video',
            'videoEmbeddable' => 'true',
            'videoCategoryId' => '10', // Music
            'maxResults' => min($options['limit'] ?? 20, 50),
            'regionCode' => $this->config['region_code'] ?? null,
            'videoDuration' => in_array($options['duration'] ?? 'any', ['short', 'medium', 'long'], true) ? $options['duration'] : null,
            'pageToken' => $options['page_token'] ?? null,
            'safeSearch' => 'moderate',
        ]);

        $cacheKey = 'yt:search:'.md5(json_encode($params));
        $minutes = $this->config['search_cache_minutes'] ?? 60;

        return Cache::remember($cacheKey, now()->addMinutes($minutes), function () use ($params) {
            $data = $this->request('search', 'search.list', $params);
            $ids = collect($data['items'] ?? [])->pluck('id.videoId')->filter()->values()->all();
            $details = $this->videos($ids);

            return [
                // keep YouTube's relevance order; drop videos removed between calls
                'items' => array_values(array_filter(array_map(fn ($id) => $details[$id] ?? null, $ids))),
                'next_page_token' => $data['nextPageToken'] ?? null,
            ];
        });
    }

    public function videos(array $videoIds): array
    {
        $videoIds = array_values(array_unique(array_filter($videoIds)));
        if ($videoIds === []) {
            return [];
        }

        $out = [];
        foreach (array_chunk($videoIds, 50) as $chunk) {
            $data = $this->request('videos', 'videos.list', [
                'part' => 'snippet,contentDetails,status',
                'id' => implode(',', $chunk),
                'maxResults' => 50,
            ]);
            foreach ($data['items'] ?? [] as $item) {
                $normalized = $this->normalize($item);
                $out[$normalized['youtube_video_id']] = $normalized;
            }
        }

        return $out;
    }

    private function normalize(array $item): array
    {
        $snippet = $item['snippet'] ?? [];
        $status = $item['status'] ?? [];
        $region = $this->config['region_code'] ?? null;
        $restriction = $item['contentDetails']['regionRestriction'] ?? [];

        $reason = null;
        if (($status['embeddable'] ?? true) === false) {
            $reason = 'Pemilik video menonaktifkan pemutaran di situs lain.';
        } elseif (($status['privacyStatus'] ?? 'public') === 'private') {
            $reason = 'Video ini bersifat pribadi.';
        } elseif ($region && (in_array($region, $restriction['blocked'] ?? [], true)
            || (isset($restriction['allowed']) && ! in_array($region, $restriction['allowed'], true)))) {
            $reason = 'Video tidak tersedia di wilayahmu.';
        }

        $thumbs = $snippet['thumbnails'] ?? [];

        return [
            'youtube_video_id' => $item['id'],
            'title' => $snippet['title'] ?? 'Tanpa judul',
            'channel_title' => $snippet['channelTitle'] ?? '',
            'channel_id' => $snippet['channelId'] ?? null,
            'thumbnail_url' => ($thumbs['high'] ?? $thumbs['medium'] ?? $thumbs['default'] ?? [])['url'] ?? null,
            'duration_seconds' => self::parseDuration($item['contentDetails']['duration'] ?? null),
            'embeddable' => $reason === null,
            'unavailable_reason' => $reason,
            'genre' => null,
        ];
    }

    public static function parseDuration(?string $iso): ?int
    {
        if (! $iso) {
            return null;
        }
        try {
            $i = new DateInterval($iso);

            return $i->d * 86400 + $i->h * 3600 + $i->i * 60 + $i->s;
        } catch (Throwable) {
            return null;
        }
    }

    private function request(string $path, string $endpoint, array $params): array
    {
        if (empty($this->config['key'])) {
            throw new YouTubeException('YouTube API belum dikonfigurasi.', 'YT_NOT_CONFIGURED');
        }

        $started = microtime(true);
        try {
            /** @var Response $response */
            $response = Http::baseUrl($this->config['base_url'])
                ->acceptJson()
                ->timeout(8)
                ->retry(2, 200, fn ($e) => $e instanceof ConnectionException, throw: false)
                ->get($path, $params + ['key' => $this->config['key']]);
        } catch (ConnectionException $e) {
            $this->log($endpoint, null, false, 'NETWORK', $e->getMessage(), $started);
            throw new YouTubeException('Tidak dapat terhubung ke YouTube. Coba lagi sebentar.', 'YT_NETWORK');
        }

        if ($response->failed()) {
            $reason = $response->json('error.errors.0.reason') ?? 'unknown';
            $this->log($endpoint, $response->status(), false, $reason, $response->json('error.message'), $started);

            throw match ($reason) {
                'quotaExceeded', 'dailyLimitExceeded' => new YouTubeException('Kuota pencarian harian habis. Coba lagi besok.', 'YT_QUOTA_EXCEEDED'),
                'rateLimitExceeded', 'userRateLimitExceeded' => new YouTubeException('Terlalu banyak permintaan. Coba lagi sebentar.', 'YT_RATE_LIMITED', 429),
                'keyInvalid', 'forbidden', 'accessNotConfigured' => new YouTubeException('Layanan pencarian sedang tidak tersedia.', 'YT_AUTH'),
                default => new YouTubeException('Layanan pencarian sedang tidak tersedia.', 'YT_ERROR'),
            };
        }

        $this->log($endpoint, $response->status(), true, null, null, $started);

        return $response->json() ?? [];
    }

    private function log(string $endpoint, ?int $status, bool $success, ?string $code, ?string $message, float $started): void
    {
        ApiUsageLog::create([
            'service' => 'youtube',
            'endpoint' => $endpoint,
            // failed requests still cost quota on YouTube's side
            'quota_units' => self::QUOTA[$endpoint] ?? 0,
            'status_code' => $status,
            'success' => $success,
            'error_code' => $code,
            'error_message' => $message ? mb_substr($message, 0, 250) : null,
            'duration_ms' => (int) round((microtime(true) - $started) * 1000),
            'created_at' => now(),
        ]);
    }
}
