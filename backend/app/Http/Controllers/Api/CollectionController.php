<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SongResource;
use App\Models\CuratedCollection;
use App\Models\Song;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Home: curated collections and simple, transparent recommendations (§5.2, §5.15). */
class CollectionController extends Controller
{
    public function index(): JsonResponse
    {
        $collections = CuratedCollection::where('is_published', true)->orderBy('position')->with('songs')->get();

        return response()->json(['data' => $collections->map(fn ($c) => [
            'id' => $c->id,
            'title' => $c->title,
            'description' => $c->description,
            'songs' => SongResource::collection($c->songs),
        ])]);
    }

    /** Rule: available songs in the genres of the user's favorites that they haven't heard yet. */
    public function recommendations(Request $request): JsonResponse
    {
        $user = $request->user();
        $genres = $user->favoriteSongs()->whereNotNull('genre')->pluck('genre')->unique()->take(2)->values();
        $heard = $user->listeningHistory()->pluck('song_id')->merge($user->favoriteSongs()->pluck('songs.id'))->unique();

        $songs = $genres->isEmpty() ? collect() : Song::whereIn('genre', $genres)
            ->where('embeddable', true)->whereNull('unavailable_reason')
            ->whereNotIn('id', $heard)->inRandomOrder()->limit(6)->get();

        return response()->json([
            'data' => SongResource::collection($songs),
            'meta' => ['basis' => 'favorite_genres', 'genres' => $genres],
        ]);
    }
}
