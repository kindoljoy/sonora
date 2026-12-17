<?php

namespace Tests\Feature;

use App\Models\Song;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LibraryTest extends TestCase
{
    use RefreshDatabase;

    public function test_favorites_are_unique_and_removable(): void
    {
        $this->actingAsUser();

        $songId = $this->postJson('/api/favorites', ['video_id' => self::VIDEO])->assertCreated()->json('data.id');
        $this->postJson('/api/favorites', ['video_id' => self::VIDEO])->assertCreated();
        $this->assertDatabaseCount('favorites', 1);
        $this->assertDatabaseCount('songs', 1);

        $this->getJson('/api/favorites')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.youtubeVideoId', self::VIDEO);
        $this->deleteJson("/api/favorites/{$songId}")->assertNoContent();
        $this->assertDatabaseCount('favorites', 0);
    }

    public function test_favorite_rejects_invalid_video_id(): void
    {
        $this->actingAsUser();
        $this->postJson('/api/favorites', ['video_id' => '<script>'])->assertUnprocessable();
    }

    public function test_history_applies_threshold_and_dedupes(): void
    {
        $this->actingAsUser();

        $this->postJson('/api/history', ['video_id' => self::VIDEO, 'listened_seconds' => 5])->assertUnprocessable();
        $this->postJson('/api/history', ['video_id' => self::VIDEO, 'listened_seconds' => 31])->assertCreated()->assertJsonPath('recorded', true);
        $this->postJson('/api/history', ['video_id' => self::VIDEO, 'listened_seconds' => 40])->assertStatus(202)->assertJsonPath('reason', 'DUPLICATE');

        $this->assertDatabaseCount('listening_history', 1);
        $this->assertDatabaseCount('activity_events', 2);
    }

    public function test_history_respects_privacy_setting(): void
    {
        $this->actingAsUser();
        $this->putJson('/api/settings', ['historyEnabled' => false])->assertOk()->assertJsonPath('data.historyEnabled', false);

        $this->postJson('/api/history', ['video_id' => self::VIDEO, 'listened_seconds' => 60])->assertStatus(202)->assertJsonPath('reason', 'HISTORY_DISABLED');
        $this->assertDatabaseCount('listening_history', 0);
    }

    public function test_history_entries_are_private_and_clearable(): void
    {
        $user = $this->actingAsUser();
        $other = User::factory()->create();
        $song = Song::create(['youtube_video_id' => 'abcdefghijk', 'title' => 'T', 'channel_title' => 'C']);
        $theirs = $other->listeningHistory()->create(['song_id' => $song->id, 'played_at' => now()]);
        $mine = $user->listeningHistory()->create(['song_id' => $song->id, 'played_at' => now()]);

        $this->getJson('/api/history')->assertOk()->assertJsonCount(1, 'data');
        $this->deleteJson("/api/history/{$theirs->id}")->assertNotFound();
        $this->deleteJson("/api/history/{$mine->id}")->assertNoContent();

        $user->listeningHistory()->create(['song_id' => $song->id, 'played_at' => now()]);
        $this->deleteJson('/api/history')->assertNoContent();
        $this->assertDatabaseCount('listening_history', 1); // only the other user's
    }

    public function test_settings_defaults_and_validation(): void
    {
        $this->actingAsUser();
        $this->getJson('/api/settings')->assertOk()->assertJsonPath('data.autoplayNext', true)->assertJsonPath('data.seekStep', 10);
        $this->putJson('/api/settings', ['seekStep' => 7])->assertUnprocessable();
        $this->putJson('/api/settings', ['isAdmin' => true])->assertUnprocessable();
        $this->putJson('/api/settings', ['seekStep' => 15])->assertOk()->assertJsonPath('data.seekStep', 15);
    }

    public function test_stats(): void
    {
        $this->actingAsUser();
        $this->postJson('/api/history', ['video_id' => self::VIDEO, 'listened_seconds' => 100])->assertCreated();
        $this->getJson('/api/stats')->assertOk()->assertJsonPath('data.sessions', 1)
            ->assertJsonPath('data.topSongs.0.song.title', 'Lampu Kota')
            ->assertJsonPath('data.topChannels.0.channelTitle', 'Nadira Senja');
    }
}
