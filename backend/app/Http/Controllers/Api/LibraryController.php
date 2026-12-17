<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SongResource;
use App\Models\ActivityEvent;
use App\Models\Song;
use App\Models\UserSetting;
use App\Services\YouTube\SongResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Favorites (§5.7), listening history (§5.8), settings (§5.13), songs. */
class LibraryController extends Controller
{
    private const VIDEO_ID = ['required', 'string', 'regex:/^[A-Za-z0-9_-]{6,20}$/'];

    // ------------------------------------------------------------ songs
    public function song(Song $song): SongResource
    {
        return new SongResource($song);
    }

    // -------------------------------------------------------- favorites
    public function favorites(Request $request): JsonResponse
    {
        $songs = $request->user()->favoriteSongs()->orderByPivot('created_at', 'desc')->get();

        return response()->json(['data' => $songs->map(fn ($s) => [
            ...(new SongResource($s))->toArray($request),
            'favoritedAt' => $s->pivot->created_at,
        ])]);
    }

    public function addFavorite(Request $request, SongResolver $resolver): JsonResponse
    {
        $data = $request->validate(['video_id' => self::VIDEO_ID]);
        $song = $resolver->resolve($data['video_id']);
        if (! $song) {
            return response()->json(['message' => 'Video tidak ditemukan.', 'code' => 'VIDEO_NOT_FOUND'], 404);
        }

        // Unique (user_id, song_id) — idempotent instead of duplicate rows
        $request->user()->favoriteSongs()->syncWithoutDetaching([$song->id => ['created_at' => now()]]);

        return (new SongResource($song))->response()->setStatusCode(201);
    }

    public function removeFavorite(Request $request, int $songId): JsonResponse
    {
        $request->user()->favoriteSongs()->detach($songId);

        return response()->json(null, 204);
    }

    // ---------------------------------------------------------- history
    public function history(Request $request): JsonResponse
    {
        $page = $request->user()->listeningHistory()->with('song')->latest('played_at')
            ->paginate(min((int) $request->query('per_page', 50), 100));

        return response()->json([
            'data' => collect($page->items())->map(fn ($h) => [
                'id' => $h->id,
                'playedAt' => $h->played_at,
                'listenedSeconds' => $h->listened_seconds,
                'song' => new SongResource($h->song),
            ]),
            'meta' => ['currentPage' => $page->currentPage(), 'lastPage' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }

    /**
     * History rule (PRD §5.8): the client records a play once it has been
     * listened to for 30 s, or to its end if shorter. Repeats of the same
     * song within 60 s are ignored.
     */
    public function recordHistory(Request $request, SongResolver $resolver): JsonResponse
    {
        $data = $request->validate([
            'video_id' => self::VIDEO_ID,
            'listened_seconds' => ['required', 'integer', 'min:0', 'max:86400'],
        ]);
        $user = $request->user();

        $song = $resolver->resolve($data['video_id']);
        if (! $song) {
            return response()->json(['message' => 'Video tidak ditemukan.', 'code' => 'VIDEO_NOT_FOUND'], 404);
        }

        $threshold = min(30, max(1, ($song->duration_seconds ?? 30) - 1));
        if ($data['listened_seconds'] < $threshold) {
            throw ValidationException::withMessages(['listened_seconds' => "Minimal {$threshold} detik didengarkan sebelum dicatat."]);
        }

        ActivityEvent::record(ActivityEvent::PLAY, $user->id);

        if (! $user->setting('historyEnabled')) {
            return response()->json(['recorded' => false, 'reason' => 'HISTORY_DISABLED'], 202);
        }

        $recent = $user->listeningHistory()->where('song_id', $song->id)->where('played_at', '>=', now()->subSeconds(60))->exists();
        if ($recent) {
            return response()->json(['recorded' => false, 'reason' => 'DUPLICATE'], 202);
        }

        $entry = $user->listeningHistory()->create([
            'song_id' => $song->id,
            'played_at' => now(),
            'listened_seconds' => $data['listened_seconds'],
        ]);

        return response()->json(['recorded' => true, 'data' => [
            'id' => $entry->id,
            'playedAt' => $entry->played_at,
            'listenedSeconds' => $entry->listened_seconds,
            'song' => new SongResource($song),
        ]], 201);
    }

    public function removeHistory(Request $request, int $id): JsonResponse
    {
        $request->user()->listeningHistory()->whereKey($id)->firstOrFail()->delete();

        return response()->json(null, 204);
    }

    public function clearHistory(Request $request): JsonResponse
    {
        $request->user()->listeningHistory()->delete();

        return response()->json(null, 204);
    }

    // --------------------------------------------------------- settings
    public function settings(Request $request): JsonResponse
    {
        return response()->json(['data' => $request->user()->settings()]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $data = $request->validate([
            'autoplayNext' => ['sometimes', 'boolean'],
            'historyEnabled' => ['sometimes', 'boolean'],
            'searchHistoryEnabled' => ['sometimes', 'boolean'],
            'shortcutsEnabled' => ['sometimes', 'boolean'],
            'seekStep' => ['sometimes', 'integer', 'in:5,10,15,30'],
        ]);
        $unknown = array_diff(array_keys($request->all()), array_keys(UserSetting::DEFAULTS));
        if ($unknown) {
            throw ValidationException::withMessages(['settings' => 'Pengaturan tidak dikenal: '.implode(', ', $unknown)]);
        }

        $user = $request->user();
        $merged = array_merge($user->settings(), $data);
        $record = $user->settingsRecord()->updateOrCreate([], ['settings_json' => $merged]);
        $user->setRelation('settingsRecord', $record);

        return response()->json(['data' => $merged]);
    }

    // ------------------------------------------------------------ stats
    /** §5.14 — estimates from SONORA's own recorded events. */
    public function stats(Request $request): JsonResponse
    {
        $user = $request->user();
        $history = $user->listeningHistory();

        $top = (clone $history)->select('song_id', DB::raw('COUNT(*) as plays'))
            ->groupBy('song_id')->orderByDesc('plays')->limit(5)->with('song')->get()
            ->map(fn ($r) => ['plays' => (int) $r->plays, 'song' => new SongResource($r->song)]);

        $channels = (clone $history)->join('songs', 'songs.id', '=', 'listening_history.song_id')
            ->select('songs.channel_title', DB::raw('COUNT(*) as plays'))
            ->groupBy('songs.channel_title')->orderByDesc('plays')->limit(5)->get()
            ->map(fn ($r) => ['channelTitle' => $r->channel_title, 'plays' => (int) $r->plays]);

        $since = now()->subDays(6)->startOfDay();
        $rows = (clone $history)->where('played_at', '>=', $since)->pluck('played_at');
        $byDay = collect(range(6, 0))->map(function ($d) use ($rows) {
            $day = now()->subDays($d);

            return ['date' => $day->toDateString(), 'plays' => $rows->filter(fn ($t) => $t->isSameDay($day))->count()];
        });

        return response()->json(['data' => [
            'sessions' => (clone $history)->count(),
            'listenedSeconds' => (int) (clone $history)->sum('listened_seconds'),
            'distinctChannels' => (clone $history)->join('songs', 'songs.id', '=', 'listening_history.song_id')->distinct()->count('songs.channel_title'),
            'topSongs' => $top,
            'topChannels' => $channels,
            'activityByDay' => $byDay,
            'note' => 'Estimasi berdasarkan aktivitas yang tercatat di SONORA, bukan statistik resmi YouTube.',
        ]]);
    }
}
