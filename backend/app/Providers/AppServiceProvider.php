<?php

namespace App\Providers;

use App\Models\User;
use App\Services\YouTube\FakeCatalog;
use App\Services\YouTube\MusicCatalog;
use App\Services\YouTube\YouTubeCatalog;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(MusicCatalog::class, function () {
            $config = config('services.youtube');

            return $config['driver'] === 'youtube'
                ? new YouTubeCatalog($config)
                : new FakeCatalog;
        });
    }

    public function boot(): void
    {
        // Admin-only functions (PRD §4.2, rule 2)
        Gate::define('admin', fn (User $user) => $user->isAdmin());

        // Rate limits (PRD §11.2)
        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(120)->by($request->user()?->id ?: $request->ip()));
        RateLimiter::for('search', fn (Request $request) => Limit::perMinute(30)->by($request->user()?->id ?: $request->ip()));
        RateLimiter::for('auth', fn (Request $request) => [
            Limit::perMinute(10)->by($request->ip()),
            Limit::perMinute(5)->by(mb_strtolower((string) $request->input('email')).'|'.$request->ip()),
        ]);

        // Password reset links point at the SPA
        ResetPassword::createUrlUsing(fn (User $user, string $token) => rtrim(config('app.frontend_url'), '/')
            ."/reset-password?token={$token}&email=".urlencode($user->email));
    }
}
