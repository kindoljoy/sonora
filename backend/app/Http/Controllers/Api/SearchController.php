<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\SongResource;
use App\Models\ActivityEvent;
use App\Models\Song;
use App\Services\YouTube\MusicCatalog;
use App\Services\YouTube\SongResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** PRD §5.3 (SRCH-01..06) */
class SearchController extends Controller
{
    public function search(Request $request, MusicCatalog $catalog): JsonResponse
    {
        $data = $request->validate([
            'q' => ['required_without:genre', 'nullable', 'string', 'max:120'],
            'genre' => ['nullable', 'string', 'max:40'],
            'duration' => ['nullable', 'in:any,short,medium,long'],
            'page_token' => ['nullable', 'string', 'max:100'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);
        $q = trim($data['q'] ?? '');
        $user = $request->user();

        $result = $catalog->search($q, array_filter([
            'genre' => $data['genre'] ?? null,
            'duration' => $data['duration'] ?? null,
            'page_token' => $data['page_token'] ?? null,
            'limit' => $data['limit'] ?? 20,
        ]));

        SongResolver::rememberItems($result['items']);

        // Attach internal IDs for videos already stored in SONORA.
        $known = Song::whereIn('youtube_video_id', array_column($result['items'], 'youtube_video_id'))
            ->pluck('id', 'youtube_video_id');
        $items = array_map(fn ($i) => [...$i, 'id' => $known[$i['youtube_video_id']] ?? null], $result['items']);

        if (empty($data['page_token'])) {
            ActivityEvent::record(ActivityEvent::SEARCH, $user->id);
            if ($q !== '' && $user->setting('searchHistoryEnabled')) {
                $user->searchHistory()->whereRaw('LOWER(keyword) = ?', [mb_strtolower($q)])->delete();
                $user->searchHistory()->create(['keyword' => $q, 'searched_at' => now()]);
            }
        }

        return response()->json([
            'data' => SongResource::collection($items),
            'meta' => [
                'query' => $q,
                'nextPageToken' => $result['next_page_token'],
                // Results are YouTube videos, not necessarily official releases (PRD §5.3)
                'source' => 'youtube',
            ],
        ]);
    }

    /** SRCH-03: suggestions from the user's own searches + stored titles/channels. */
    public function suggestions(Request $request): JsonResponse
    {
        $q = trim((string) $request->validate(['q' => ['required', 'string', 'max:120']])['q']);
        $like = '%'.addcslashes($q, '%_\\').'%';

        $own = $request->user()->searchHistory()->where('keyword', 'like', $like)
            ->latest('searched_at')->limit(4)->pluck('keyword');
        $titles = Song::where('title', 'like', $like)->limit(6)->pluck('title');
        $channels = Song::where('channel_title', 'like', $like)->distinct()->limit(4)->pluck('channel_title');

        $suggestions = $own->merge($channels)->merge($titles)
            ->unique(fn ($s) => mb_strtolower($s))->take(8)->values();

        return response()->json(['data' => $suggestions]);
    }

    public function history(Request $request): JsonResponse
    {
        $items = $request->user()->searchHistory()->latest('searched_at')->limit(20)->get()
            ->map(fn ($h) => ['id' => $h->id, 'keyword' => $h->keyword, 'searchedAt' => $h->searched_at]);

        return response()->json(['data' => $items]);
    }

    public function destroyHistoryEntry(Request $request, int $id): JsonResponse
    {
        $request->user()->searchHistory()->whereKey($id)->firstOrFail()->delete();

        return response()->json(null, 204);
    }

    public function clearHistory(Request $request): JsonResponse
    {
        $request->user()->searchHistory()->delete();

        return response()->json(null, 204);
    }
}
