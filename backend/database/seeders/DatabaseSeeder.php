<?php

namespace Database\Seeders;

use App\Models\ActivityEvent;
use App\Models\ApiUsageLog;
use App\Models\CuratedCollection;
use App\Models\Song;
use App\Models\User;
use App\Services\YouTube\FakeCatalog;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Demo data matching the frontend dummy data.
 * Accounts (development only, password "password"):
 *   admin@sonora.test (admin) · user@sonora.test (user)
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Demo accounts use a public password: never create them in production.
        if (app()->isProduction()) {
            $this->command?->error('DatabaseSeeder berisi data demo dan tidak dijalankan di production. Buat admin dengan: php artisan sonora:create-admin');

            return;
        }

        // ---- Songs from the demo catalog -----------------------------------
        $songIds = [];
        foreach (array_values(FakeCatalog::all()) as $i => $item) {
            $song = Song::updateOrCreate(['youtube_video_id' => $item['youtube_video_id']], [...$item, 'metadata_updated_at' => now()]);
            $songIds[$i + 1] = $song->id; // 1-based like the frontend mock
        }
        $s = fn (array $ns) => array_map(fn ($n) => $songIds[$n], $ns);

        // ---- Users ----------------------------------------------------------
        $admin = User::factory()->create(['name' => 'Raka Pratama', 'email' => 'admin@sonora.test']);
        $admin->forceFill(['role' => User::ROLE_ADMIN])->save();

        $user = User::factory()->create(['name' => 'Dinda Maharani', 'email' => 'user@sonora.test']);

        $others = User::factory(12)->create();
        $others->first()->forceFill(['status' => User::STATUS_SUSPENDED])->save();

        // ---- Personal library for both demo accounts ------------------------
        foreach ([$admin, $user] as $owner) {
            $playlists = [
                ['Fokus Kerja', 'Tanpa lirik yang mengganggu, sebagian besar.', [3, 18, 20, 25, 8]],
                ['Perjalanan Malam', null, [1, 5, 10, 13, 28, 19]],
                ['Hujan', 'Untuk sore yang basah.', [2, 17, 14, 26, 9]],
            ];
            foreach ($playlists as [$name, $desc, $ids]) {
                $pl = $owner->playlists()->create(['name' => $name, 'description' => $desc]);
                $pl->songs()->attach(collect($s($ids))->mapWithKeys(fn ($id, $pos) => [$id => ['position' => $pos]])->all());
            }

            $owner->favoriteSongs()->attach($s([1, 7, 10, 18, 24]));

            foreach ([[18, 25, 275], [1, 42, 214], [10, 90, 120], [4, 300, 263], [7, 1560, 278], [2, 1680, 248], [24, 3000, 96], [13, 4500, 256]] as [$n, $minsAgo, $secs]) {
                $owner->listeningHistory()->create(['song_id' => $songIds[$n], 'played_at' => now()->subMinutes($minsAgo), 'listened_seconds' => $secs]);
            }

            foreach ([['velvet harbor', 30], ['akustik', 360], ['kala rimba pulang', 1800]] as [$kw, $minsAgo]) {
                $owner->searchHistory()->create(['keyword' => $kw, 'searched_at' => now()->subMinutes($minsAgo)]);
            }
        }

        // ---- Curated collections (admin-managed) ---------------------------
        $collections = [
            ['Senja di Kota', 'Pop dan indie hangat untuk perjalanan pulang.', [1, 2, 5, 11, 19, 29]],
            ['Late Night Circuits', 'Elektronik tenang untuk fokus larut malam.', [3, 8, 16, 18, 20, 25]],
            ['Akustik Pagi', 'Petikan gitar dan suara jernih.', [7, 15, 17, 23, 26]],
            ['Slow Jams', 'R&B lembut, tempo pelan.', [10, 13, 22, 30]],
        ];
        foreach ($collections as $pos => [$title, $desc, $ids]) {
            $c = CuratedCollection::create(['title' => $title, 'description' => $desc, 'position' => $pos]);
            $c->songs()->attach(collect($s($ids))->mapWithKeys(fn ($id, $p) => [$id => ['position' => $p]])->all());
        }

        // ---- Aggregate activity + API usage for the admin dashboard ---------
        $userIds = User::pluck('id')->all();
        $events = [];
        $usage = [];
        for ($d = 6; $d >= 0; $d--) {
            $day = now()->subDays($d)->startOfDay();
            // today only up to "now", so nothing is dated in the future
            $span = $d === 0 ? max(1, (int) $day->diffInSeconds(now())) - 1 : 86399;
            $searches = random_int(25, 60);
            $plays = $searches * random_int(2, 4);
            foreach ([[ActivityEvent::SEARCH, $searches], [ActivityEvent::PLAY, $plays]] as [$type, $n]) {
                for ($k = 0; $k < $n; $k++) {
                    $events[] = ['type' => $type, 'user_id' => $userIds[array_rand($userIds)], 'created_at' => $day->copy()->addSeconds(random_int(0, $span))];
                }
            }
            for ($k = 0; $k < $searches; $k++) {
                $at = $day->copy()->addSeconds(random_int(0, $span));
                $failed = random_int(1, 100) <= 2;
                $usage[] = ['service' => 'youtube', 'endpoint' => 'search.list', 'quota_units' => 100, 'status_code' => $failed ? 403 : 200, 'success' => ! $failed, 'error_code' => $failed ? 'rateLimitExceeded' : null, 'error_message' => null, 'duration_ms' => random_int(120, 480), 'created_at' => $at];
                $usage[] = ['service' => 'youtube', 'endpoint' => 'videos.list', 'quota_units' => 1, 'status_code' => 200, 'success' => true, 'error_code' => null, 'error_message' => null, 'duration_ms' => random_int(60, 200), 'created_at' => $at];
            }
        }
        foreach (array_chunk($events, 500) as $chunk) {
            DB::table('activity_events')->insert($chunk);
        }
        foreach (array_chunk($usage, 500) as $chunk) {
            ApiUsageLog::insert($chunk);
        }

        User::whereIn('id', array_slice($userIds, 0, 9))->update(['last_active_at' => now()->subHours(random_int(1, 120))]);
    }
}
