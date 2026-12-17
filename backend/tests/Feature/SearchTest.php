<?php

namespace Tests\Feature;

use App\Services\YouTube\MusicCatalog;
use App\Services\YouTube\YouTubeCatalog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_search_with_demo_catalog_records_history(): void
    {
        $this->actingAsUser();

        $this->getJson('/api/search?q=velvet')->assertOk()
            ->assertJsonCount(5, 'data')
            ->assertJsonPath('data.0.channelTitle', 'Velvet Harbor')
            ->assertJsonPath('meta.source', 'youtube');

        $this->getJson('/api/search/history')->assertJsonPath('data.0.keyword', 'velvet');
        $this->getJson('/api/search?genre=R%26B')->assertOk()->assertJsonCount(4, 'data');
        $this->getJson('/api/search')->assertUnprocessable();
    }

    public function test_search_history_can_be_disabled_and_cleared(): void
    {
        $this->actingAsUser();
        $this->getJson('/api/search?q=pulang');
        $this->deleteJson('/api/search/history')->assertNoContent();
        $this->putJson('/api/settings', ['searchHistoryEnabled' => false]);
        $this->getJson('/api/search?q=pulang');
        $this->getJson('/api/search/history')->assertJsonCount(0, 'data');
    }

    public function test_youtube_driver_normalizes_results_and_logs_quota(): void
    {
        $this->useYouTube();
        Http::fake([
            '*/search*' => Http::response(['items' => [['id' => ['videoId' => 'aaaaaaaaaaa']], ['id' => ['videoId' => 'bbbbbbbbbbb']]], 'nextPageToken' => 'NEXT']),
            '*/videos*' => Http::response(['items' => [
                ['id' => 'aaaaaaaaaaa', 'snippet' => ['title' => 'Song A & B', 'channelTitle' => 'Chan', 'channelId' => 'UC1', 'thumbnails' => ['high' => ['url' => 'https://i.ytimg.com/a.jpg']]], 'contentDetails' => ['duration' => 'PT1H2M3S'], 'status' => ['embeddable' => true, 'privacyStatus' => 'public']],
                ['id' => 'bbbbbbbbbbb', 'snippet' => ['title' => 'Blocked', 'channelTitle' => 'Chan'], 'contentDetails' => ['duration' => 'PT3M', 'regionRestriction' => ['blocked' => ['ID']]], 'status' => ['embeddable' => true]],
            ]]),
        ]);

        $this->getJson('/api/search?q=test')->assertOk()
            ->assertJsonPath('data.0.title', 'Song A & B')
            ->assertJsonPath('data.0.duration', 3723)
            ->assertJsonPath('data.0.thumbnailUrl', 'https://i.ytimg.com/a.jpg')
            ->assertJsonPath('data.1.available', false)
            ->assertJsonPath('data.1.unavailableReason', 'Video tidak tersedia di wilayahmu.')
            ->assertJsonPath('meta.nextPageToken', 'NEXT');

        $this->assertDatabaseHas('api_usage_logs', ['endpoint' => 'search.list', 'quota_units' => 100]);
        $this->assertDatabaseHas('api_usage_logs', ['endpoint' => 'videos.list', 'quota_units' => 1]);
        Http::assertSent(fn ($r) => str_contains($r->url(), 'key=test-key') && str_contains($r->url(), 'videoEmbeddable=true'));

        // Saving a just-searched video costs no extra API call (cached)
        Http::fake(fn () => throw new \RuntimeException('should not call YouTube'));
        $this->postJson('/api/favorites', ['video_id' => 'aaaaaaaaaaa'])->assertCreated()->assertJsonPath('data.duration', 3723);
    }

    public function test_youtube_quota_errors_are_reported_cleanly(): void
    {
        $this->useYouTube();
        Http::fake(['*' => Http::response(['error' => ['code' => 403, 'message' => 'quota', 'errors' => [['reason' => 'quotaExceeded']]]], 403)]);

        $this->getJson('/api/search?q=x')->assertStatus(503)->assertJsonPath('code', 'YT_QUOTA_EXCEEDED');
        $this->assertDatabaseHas('api_usage_logs', ['success' => false, 'error_code' => 'quotaExceeded']);
    }

    public function test_api_key_is_never_returned_to_client(): void
    {
        $this->useYouTube();
        Http::fake(['*' => Http::response(['items' => []])]);
        $this->assertStringNotContainsString('test-key', $this->getJson('/api/search?q=x')->getContent());
    }

    public function test_iso_duration_parser(): void
    {
        $this->assertSame(213, YouTubeCatalog::parseDuration('PT3M33S'));
        $this->assertSame(45, YouTubeCatalog::parseDuration('PT45S'));
        $this->assertNull(YouTubeCatalog::parseDuration('garbage'));
    }

    private function useYouTube(): void
    {
        config(['services.youtube.driver' => 'youtube', 'services.youtube.key' => 'test-key', 'services.youtube.region_code' => 'ID']);
        $this->app->forgetInstance(MusicCatalog::class);
        $this->actingAsUser();
    }
}
