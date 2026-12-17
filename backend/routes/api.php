<?php

use App\Http\Controllers\Api\Admin\AdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CollectionController;
use App\Http\Controllers\Api\LibraryController;
use App\Http\Controllers\Api\PlaylistController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Middleware\EnsureUserIsActive;
use Illuminate\Support\Facades\Route;

/*
| SONORA REST API (PRD §10). All responses are JSON; errors use
| { message, code?, errors? }.
*/

// ---------------------------------------------------------------- guest
Route::middleware('throttle:auth')->group(function () {
    Route::post('register', [AuthController::class, 'register']);
    Route::post('login', [AuthController::class, 'login']);
    Route::post('password/forgot', [AuthController::class, 'forgotPassword']);
    Route::post('password/reset', [AuthController::class, 'resetPassword']);
});

// ---------------------------------------------------------- authenticated
Route::middleware(['auth:sanctum', EnsureUserIsActive::class, 'throttle:api'])->group(function () {
    Route::post('logout', [AuthController::class, 'logout']);
    Route::get('user', [AuthController::class, 'user']);
    Route::put('user/profile', [AuthController::class, 'updateProfile']);
    Route::put('user/password', [AuthController::class, 'updatePassword']);
    Route::delete('user', [AuthController::class, 'destroy']);

    // Search & songs
    Route::get('search', [SearchController::class, 'search'])->middleware('throttle:search');
    Route::get('search/suggestions', [SearchController::class, 'suggestions']);
    Route::get('search/history', [SearchController::class, 'history']);
    Route::delete('search/history', [SearchController::class, 'clearHistory']);
    Route::delete('search/history/{id}', [SearchController::class, 'destroyHistoryEntry'])->whereNumber('id');
    Route::get('songs/{song}', [LibraryController::class, 'song']);

    // Home
    Route::get('collections', [CollectionController::class, 'index']);
    Route::get('recommendations', [CollectionController::class, 'recommendations']);

    // Playlists
    Route::get('playlists', [PlaylistController::class, 'index']);
    Route::post('playlists', [PlaylistController::class, 'store']);
    Route::get('playlists/{playlist}', [PlaylistController::class, 'show'])->name('playlists.show');
    Route::put('playlists/{playlist}', [PlaylistController::class, 'update']);
    Route::delete('playlists/{playlist}', [PlaylistController::class, 'destroy']);
    Route::post('playlists/{playlist}/songs', [PlaylistController::class, 'addSong']);
    Route::delete('playlists/{playlist}/songs/{songId}', [PlaylistController::class, 'removeSong'])->whereNumber('songId');
    Route::put('playlists/{playlist}/reorder', [PlaylistController::class, 'reorder']);

    // Favorites
    Route::get('favorites', [LibraryController::class, 'favorites']);
    Route::post('favorites', [LibraryController::class, 'addFavorite']);
    Route::delete('favorites/{songId}', [LibraryController::class, 'removeFavorite'])->whereNumber('songId');

    // Listening history & stats
    Route::get('history', [LibraryController::class, 'history']);
    Route::post('history', [LibraryController::class, 'recordHistory']);
    Route::delete('history', [LibraryController::class, 'clearHistory']);
    Route::delete('history/{id}', [LibraryController::class, 'removeHistory'])->whereNumber('id');
    Route::get('stats', [LibraryController::class, 'stats']);

    // Settings
    Route::get('settings', [LibraryController::class, 'settings']);
    Route::put('settings', [LibraryController::class, 'updateSettings']);

    // Admin
    Route::prefix('admin')->middleware('can:admin')->group(function () {
        Route::get('overview', [AdminController::class, 'overview']);
        Route::get('users', [AdminController::class, 'users']);
        Route::put('users/{user}', [AdminController::class, 'updateUser']);
        Route::get('api-usage', [AdminController::class, 'apiUsage']);
        Route::get('logs', [AdminController::class, 'logs']);
    });
});
