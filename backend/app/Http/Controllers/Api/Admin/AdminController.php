<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\ActivityEvent;
use App\Models\AdminLog;
use App\Models\ApiUsageLog;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Admin dashboard (PRD §5.16). Aggregate data only — no endpoint here
 * exposes a user's playlists, favorites, history or searches (§4.2).
 */
class AdminController extends Controller
{
    public function overview(Request $request): JsonResponse
    {
        $days = (int) ($request->validate(['days' => ['nullable', 'in:7,30']])['days'] ?? 7);
        $since = now()->subDays($days - 1)->startOfDay();

        $events = ActivityEvent::where('created_at', '>=', $since)
            ->select('type', DB::raw('DATE(created_at) as day'), DB::raw('COUNT(*) as n'))
            ->groupBy('type', 'day')->get();

        $byDay = collect(range($days - 1, 0))->map(function ($d) use ($events) {
            $date = now()->subDays($d)->toDateString();

            return [
                'date' => $date,
                'searches' => (int) ($events->first(fn ($e) => $e->day == $date && $e->type === ActivityEvent::SEARCH)?->n ?? 0),
                'plays' => (int) ($events->first(fn ($e) => $e->day == $date && $e->type === ActivityEvent::PLAY)?->n ?? 0),
            ];
        });

        $apiCalls = ApiUsageLog::where('created_at', '>=', $since);
        $total = (clone $apiCalls)->count();
        $failed = (clone $apiCalls)->where('success', false)->count();

        return response()->json(['data' => [
            'periodDays' => $days,
            'totalUsers' => User::count(),
            'activeUsers' => ActivityEvent::where('created_at', '>=', $since)->distinct()->count('user_id'),
            'suspendedUsers' => User::where('status', User::STATUS_SUSPENDED)->count(),
            'searches' => $byDay->sum('searches'),
            'playbackEvents' => $byDay->sum('plays'),
            'activityByDay' => $byDay,
            'quota' => $this->quotaToday(),
            'apiErrorRate' => $total ? round($failed / $total * 100, 2) : 0,
            'services' => $this->services(),
            'recentErrors' => ApiUsageLog::where('success', false)->where('created_at', '>=', now()->subDays(7))
                ->select('error_code', 'endpoint', DB::raw('COUNT(*) as count'), DB::raw('MAX(created_at) as last_at'), DB::raw('MAX(error_message) as message'))
                ->groupBy('error_code', 'endpoint')->orderByDesc('last_at')->limit(10)->get()
                ->map(fn ($r) => ['code' => $r->error_code, 'endpoint' => $r->endpoint, 'message' => $r->message, 'count' => (int) $r->count, 'lastAt' => $r->last_at]),
        ]]);
    }

    public function apiUsage(Request $request): JsonResponse
    {
        $days = (int) ($request->validate(['days' => ['nullable', 'integer', 'min:1', 'max:90']])['days'] ?? 14);
        $rows = ApiUsageLog::where('created_at', '>=', now()->subDays($days - 1)->startOfDay())
            ->select(DB::raw('DATE(created_at) as day'), 'endpoint', DB::raw('SUM(quota_units) as units'), DB::raw('COUNT(*) as calls'), DB::raw('SUM(CASE WHEN success = 0 THEN 1 ELSE 0 END) as failures'))
            ->groupBy('day', 'endpoint')->orderBy('day')->get();

        return response()->json(['data' => [
            'quota' => $this->quotaToday(),
            'daily' => $rows->map(fn ($r) => ['date' => $r->day, 'endpoint' => $r->endpoint, 'units' => (int) $r->units, 'calls' => (int) $r->calls, 'failures' => (int) $r->failures]),
        ]]);
    }

    public function users(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', 'in:user,admin'],
            'status' => ['nullable', 'in:active,suspended'],
            'per_page' => ['nullable', 'integer', 'min:5', 'max:100'],
        ]);

        $page = User::query()
            ->when($data['q'] ?? null, fn ($q, $term) => $q->where(fn ($w) => $w->where('name', 'like', "%{$term}%")->orWhere('email', 'like', "%{$term}%")))
            ->when($data['role'] ?? null, fn ($q, $r) => $q->where('role', $r))
            ->when($data['status'] ?? null, fn ($q, $s) => $q->where('status', $s))
            ->latest()->paginate($data['per_page'] ?? 25);

        return response()->json([
            'data' => UserResource::collection($page->items()),
            'meta' => ['currentPage' => $page->currentPage(), 'lastPage' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }

    public function updateUser(Request $request, User $user): UserResource
    {
        $data = $request->validate([
            'role' => ['sometimes', Rule::in([User::ROLE_USER, User::ROLE_ADMIN])],
            'status' => ['sometimes', Rule::in([User::STATUS_ACTIVE, User::STATUS_SUSPENDED])],
        ]);
        $admin = $request->user();

        if ($user->is($admin)) {
            throw ValidationException::withMessages(['user' => 'Kamu tidak dapat mengubah peran atau status akunmu sendiri.']);
        }
        $isActiveAdmin = $user->isAdmin() && ! $user->isSuspended();
        $staysActiveAdmin = ($data['role'] ?? $user->role) === User::ROLE_ADMIN && ($data['status'] ?? $user->status) === User::STATUS_ACTIVE;
        $demotesAdmin = $isActiveAdmin && ! $staysActiveAdmin;
        if ($demotesAdmin && User::where('role', 'admin')->where('status', 'active')->count() <= 1) {
            throw ValidationException::withMessages(['user' => 'Harus ada setidaknya satu admin aktif.']);
        }

        $changes = [];
        foreach ($data as $key => $value) {
            if ($user->{$key} !== $value) {
                $changes[$key] = ['from' => $user->{$key}, 'to' => $value];
            }
        }
        if (! $changes) {
            return new UserResource($user);
        }

        DB::transaction(function () use ($user, $data, $changes, $admin, $request) {
            $user->forceFill($data)->save();
            if (($data['status'] ?? null) === User::STATUS_SUSPENDED) {
                DB::table('sessions')->where('user_id', $user->id)->delete();
                $user->tokens()->delete();
            }
            AdminLog::create([
                'admin_id' => $admin->id,
                'action' => 'user.update',
                'target_type' => 'user',
                'target_id' => $user->id,
                'changes' => $changes,
                'ip_address' => $request->ip(),
                'created_at' => now(),
            ]);
        });

        return new UserResource($user->fresh());
    }

    public function logs(Request $request): JsonResponse
    {
        $page = AdminLog::with('admin:id,name')->latest('created_at')->paginate(30);

        return response()->json([
            'data' => collect($page->items())->map(fn ($l) => [
                'id' => $l->id,
                'action' => $l->action,
                'admin' => $l->admin?->name,
                'targetType' => $l->target_type,
                'targetId' => $l->target_id,
                'changes' => $l->changes,
                'createdAt' => $l->created_at,
            ]),
            'meta' => ['currentPage' => $page->currentPage(), 'lastPage' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }

    /** YouTube quota resets at midnight Pacific Time. */
    private function quotaToday(): array
    {
        $start = CarbonImmutable::now('America/Los_Angeles')->startOfDay()->setTimezone(config('app.timezone'));
        $used = (int) ApiUsageLog::where('service', 'youtube')->where('created_at', '>=', $start)->sum('quota_units');
        $limit = config('services.youtube.daily_quota');

        return ['used' => $used, 'limit' => $limit, 'percent' => $limit ? round($used / $limit * 100, 1) : 0, 'driver' => config('services.youtube.driver')];
    }

    private function services(): array
    {
        try {
            DB::select('SELECT 1');
            $db = ['name' => 'Database', 'status' => 'ok', 'detail' => 'Koneksi normal'];
        } catch (Throwable) {
            $db = ['name' => 'Database', 'status' => 'error', 'detail' => 'Tidak dapat terhubung'];
        }

        $quota = $this->quotaToday();
        $lastYt = ApiUsageLog::where('service', 'youtube')->latest('created_at')->first();
        $yt = match (true) {
            config('services.youtube.driver') !== 'youtube' => ['status' => 'warn', 'detail' => 'Mode demo (katalog lokal)'],
            $lastYt && ! $lastYt->success => ['status' => 'error', 'detail' => 'Panggilan terakhir gagal: '.$lastYt->error_code],
            $quota['percent'] >= 80 => ['status' => 'warn', 'detail' => "Kuota {$quota['percent']}% terpakai"],
            default => ['status' => 'ok', 'detail' => "Kuota {$quota['percent']}% terpakai"],
        };

        $pending = DB::table('jobs')->count();
        $failedJobs = DB::table('failed_jobs')->count();

        return [
            ['name' => 'Laravel API', 'status' => 'ok', 'detail' => 'PHP '.PHP_VERSION],
            $db,
            ['name' => 'YouTube Data API', ...$yt],
            ['name' => 'Antrean job', 'status' => $failedJobs ? 'warn' : 'ok', 'detail' => "{$pending} tertunda, {$failedJobs} gagal"],
        ];
    }
}
