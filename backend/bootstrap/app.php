<?php

use App\Services\YouTube\YouTubeException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Sanctum SPA cookie authentication for first-party frontend requests
        $middleware->statefulApi();
        // Behind a platform load balancer (Render, Nginx): trust its
        // X-Forwarded-* headers so client IPs (rate limits) and HTTPS are right.
        $middleware->trustProxies(at: env('TRUSTED_PROXIES', '*'));
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Consistent JSON error shape: { message, code }
        $exceptions->render(fn (YouTubeException $e) => response()->json(['message' => $e->getMessage(), 'code' => $e->errorCode], $e->status));
        // CSRF failures arrive as an HttpException with status 419
        $exceptions->render(fn (HttpException $e, Request $r) => $r->is('api/*') && $e->getStatusCode() === 419
            ? response()->json(['message' => 'Sesi kedaluwarsa. Muat ulang halaman lalu coba lagi.', 'code' => 'CSRF_MISMATCH'], 419) : null);
        $exceptions->render(fn (AuthenticationException $e, Request $r) => $r->is('api/*')
            ? response()->json(['message' => 'Silakan masuk terlebih dahulu.', 'code' => 'UNAUTHENTICATED'], 401) : null);
        $exceptions->render(fn (AccessDeniedHttpException $e, Request $r) => $r->is('api/*')
            ? response()->json(['message' => 'Kamu tidak memiliki akses ke sumber ini.', 'code' => 'FORBIDDEN'], 403) : null);
        $exceptions->render(fn (NotFoundHttpException $e, Request $r) => $r->is('api/*')
            ? response()->json(['message' => $e->getPrevious() instanceof ModelNotFoundException || $e->getMessage() === '' ? 'Data tidak ditemukan.' : $e->getMessage(), 'code' => 'NOT_FOUND'], 404) : null);
        $exceptions->render(fn (TooManyRequestsHttpException $e, Request $r) => $r->is('api/*')
            ? response()->json(['message' => 'Terlalu banyak permintaan. Coba lagi sebentar.', 'code' => 'RATE_LIMITED'], 429, $e->getHeaders()) : null);
    })->create();
