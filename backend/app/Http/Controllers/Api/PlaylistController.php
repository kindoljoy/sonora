<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\PlaylistResource;
use App\Models\Playlist;
use App\Services\YouTube\SongResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/** PRD §5.6 (PL-01..08) */
class PlaylistController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $playlists = $request->user()->playlists()->with('songs')->latest()->get();

        return PlaylistResource::collection($playlists);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request, true);
        $playlist = $request->user()->playlists()->create($data);

        return (new PlaylistResource($playlist->load('songs')))->response()->setStatusCode(201);
    }

    public function show(Playlist $playlist): PlaylistResource
    {
        Gate::authorize('view', $playlist);

        return new PlaylistResource($playlist->load('songs'));
    }

    public function update(Request $request, Playlist $playlist): PlaylistResource
    {
        Gate::authorize('update', $playlist);
        $playlist->update($this->validated($request, false));

        return new PlaylistResource($playlist->load('songs'));
    }

    public function destroy(Playlist $playlist): JsonResponse
    {
        Gate::authorize('delete', $playlist);
        $playlist->delete();

        return response()->json(null, 204);
    }

    /** PL-04: add by YouTube video ID; the song reference is created if needed. */
    public function addSong(Request $request, Playlist $playlist, SongResolver $resolver): PlaylistResource|JsonResponse
    {
        Gate::authorize('update', $playlist);
        $data = $request->validate(['video_id' => ['required', 'string', 'regex:/^[A-Za-z0-9_-]{6,20}$/']]);

        $song = $resolver->resolve($data['video_id']);
        if (! $song) {
            return response()->json(['message' => 'Video tidak ditemukan.', 'code' => 'VIDEO_NOT_FOUND'], 404);
        }

        if ($playlist->songs()->whereKey($song->id)->exists()) {
            throw ValidationException::withMessages(['video_id' => 'Lagu ini sudah ada di playlist.']);
        }
        if ($playlist->songs()->count() >= 1000) {
            throw ValidationException::withMessages(['video_id' => 'Playlist sudah mencapai batas 1000 lagu.']);
        }

        $position = (int) DB::table('playlist_songs')->where('playlist_id', $playlist->id)->max('position') + 1;
        $playlist->songs()->attach($song->id, ['position' => $position, 'added_at' => now()]);
        $playlist->touch();

        return (new PlaylistResource($playlist->load('songs')))->response()->setStatusCode(201);
    }

    public function removeSong(Playlist $playlist, int $songId): JsonResponse
    {
        Gate::authorize('update', $playlist);
        $detached = $playlist->songs()->detach($songId);
        abort_if($detached === 0, 404, 'Lagu tidak ada di playlist ini.');
        $this->normalizePositions($playlist);
        $playlist->touch();

        return response()->json(null, 204);
    }

    /** PL-06: body { song_ids: [..] } — must be a permutation of the current items. */
    public function reorder(Request $request, Playlist $playlist): PlaylistResource
    {
        Gate::authorize('update', $playlist);
        $data = $request->validate(['song_ids' => ['required', 'array'], 'song_ids.*' => ['integer', 'distinct']]);

        $current = $playlist->songs()->pluck('songs.id')->sort()->values()->all();
        $given = collect($data['song_ids'])->map(fn ($id) => (int) $id)->sort()->values()->all();
        if ($current !== $given) {
            throw ValidationException::withMessages(['song_ids' => 'Daftar lagu tidak sesuai dengan isi playlist.']);
        }

        DB::transaction(function () use ($playlist, $data) {
            foreach (array_values($data['song_ids']) as $pos => $id) {
                DB::table('playlist_songs')->where('playlist_id', $playlist->id)->where('song_id', $id)->update(['position' => $pos]);
            }
            $playlist->touch();
        });

        return new PlaylistResource($playlist->load('songs'));
    }

    private function validated(Request $request, bool $creating): array
    {
        $data = $request->validate([
            'name' => [$creating ? 'required' : 'sometimes', 'string', 'max:60'],
            'description' => ['sometimes', 'nullable', 'string', 'max:300'],
            'cover_url' => ['sometimes', 'nullable', 'url', 'max:500'],
        ]);
        if (isset($data['name'])) {
            $data['name'] = trim($data['name']);
            if ($data['name'] === '') {
                throw ValidationException::withMessages(['name' => 'Nama playlist wajib diisi.']);
            }
        }

        return $data;
    }

    private function normalizePositions(Playlist $playlist): void
    {
        $ids = DB::table('playlist_songs')->where('playlist_id', $playlist->id)->orderBy('position')->pluck('song_id');
        foreach ($ids as $pos => $id) {
            DB::table('playlist_songs')->where('playlist_id', $playlist->id)->where('song_id', $id)->update(['position' => $pos]);
        }
    }
}
