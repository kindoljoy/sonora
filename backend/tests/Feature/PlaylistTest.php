<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PlaylistTest extends TestCase
{
    use RefreshDatabase;

    public function test_crud_flow(): void
    {
        $this->actingAsUser();

        $id = $this->postJson('/api/playlists', ['name' => '  Hujan  ', 'description' => 'Sore'])
            ->assertCreated()->assertJsonPath('data.name', 'Hujan')->json('data.id');

        $this->getJson('/api/playlists')->assertOk()->assertJsonCount(1, 'data');
        $this->putJson("/api/playlists/{$id}", ['name' => 'Hujan Deras'])->assertOk()->assertJsonPath('data.name', 'Hujan Deras');
        $this->deleteJson("/api/playlists/{$id}")->assertNoContent();
        $this->assertDatabaseCount('playlists', 0);
    }

    public function test_name_is_required(): void
    {
        $this->actingAsUser();
        $this->postJson('/api/playlists', ['name' => '   '])->assertUnprocessable();
        $this->postJson('/api/playlists', ['name' => str_repeat('a', 61)])->assertUnprocessable();
    }

    public function test_add_remove_and_reorder_songs(): void
    {
        $user = $this->actingAsUser();
        $pl = $user->playlists()->create(['name' => 'Mix']);

        $this->postJson("/api/playlists/{$pl->id}/songs", ['video_id' => self::VIDEO])->assertCreated()->assertJsonPath('data.songCount', 1);
        $this->postJson("/api/playlists/{$pl->id}/songs", ['video_id' => self::VIDEO_2])->assertCreated();
        $this->postJson("/api/playlists/{$pl->id}/songs", ['video_id' => self::VIDEO])->assertUnprocessable(); // duplicate
        $this->postJson("/api/playlists/{$pl->id}/songs", ['video_id' => 'doesnotexist'])->assertNotFound();

        $songs = $this->getJson("/api/playlists/{$pl->id}")->assertOk()->json('data.songs');
        $this->assertSame(['Lampu Kota', 'Gerimis di Januari'], array_column($songs, 'title'));
        [$a, $b] = array_column($songs, 'id');

        $this->putJson("/api/playlists/{$pl->id}/reorder", ['song_ids' => [$b, $a]])->assertOk()->assertJsonPath('data.songIds', [$b, $a]);
        $this->putJson("/api/playlists/{$pl->id}/reorder", ['song_ids' => [$b]])->assertUnprocessable();

        $this->deleteJson("/api/playlists/{$pl->id}/songs/{$b}")->assertNoContent();
        $this->getJson("/api/playlists/{$pl->id}")->assertJsonPath('data.songIds', [$a]);
        $this->deleteJson("/api/playlists/{$pl->id}/songs/{$b}")->assertNotFound();
    }

    public function test_unavailable_video_can_be_saved_and_is_flagged(): void
    {
        $user = $this->actingAsUser();
        $pl = $user->playlists()->create(['name' => 'Mix']);

        $this->postJson("/api/playlists/{$pl->id}/songs", ['video_id' => self::VIDEO_UNAVAILABLE])->assertCreated();
        $this->getJson("/api/playlists/{$pl->id}")->assertJsonPath('data.songs.0.available', false)
            ->assertJsonPath('data.songs.0.unavailableReason', 'Pemilik video menonaktifkan pemutaran di situs lain.');
    }

    public function test_users_cannot_touch_other_users_playlists(): void
    {
        $other = User::factory()->create();
        $pl = $other->playlists()->create(['name' => 'Rahasia']);
        $this->actingAsAdmin(); // even admins (PRD §4.2)

        $this->getJson("/api/playlists/{$pl->id}")->assertForbidden();
        $this->putJson("/api/playlists/{$pl->id}", ['name' => 'x'])->assertForbidden();
        $this->deleteJson("/api/playlists/{$pl->id}")->assertForbidden();
        $this->postJson("/api/playlists/{$pl->id}/songs", ['video_id' => self::VIDEO])->assertForbidden();
        $this->getJson('/api/playlists')->assertJsonCount(0, 'data');
    }
}
