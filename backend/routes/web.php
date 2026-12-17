<?php

use Illuminate\Support\Facades\Route;

/*
 * The React SPA (built by `npm run build` in ../frontend into public/app).
 * Every non-API path returns its index.html; React Router takes it from there.
 * Static assets under /app/* are served directly by the web server.
 */
Route::get('/{path?}', function () {
    $index = public_path('app/index.html');

    abort_unless(is_file($index), 503, 'Frontend belum di-build. Jalankan `npm run build` di folder frontend.');

    return response()->file($index, [
        'Content-Type' => 'text/html; charset=UTF-8',
        // index.html must never be cached: it points at the hashed asset files
        'Cache-Control' => 'no-cache, no-store, must-revalidate',
    ]);
})->where('path', '^(?!api/|api$|sanctum/|up$|app/).*$')->name('spa');
