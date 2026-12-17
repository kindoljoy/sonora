<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * SONORA library schema (PRD §9). Songs are YouTube video references with
 * permitted metadata only — never audio files.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('songs', function (Blueprint $table) {
            $table->id();
            $table->string('youtube_video_id', 20)->unique();
            $table->string('title');
            $table->string('channel_title');
            $table->string('channel_id', 40)->nullable();
            $table->text('thumbnail_url')->nullable();
            $table->unsignedInteger('duration_seconds')->nullable();
            $table->boolean('embeddable')->default(true);
            $table->string('unavailable_reason')->nullable();
            $table->string('genre', 40)->nullable(); // app-managed category (optional)
            $table->timestamp('metadata_updated_at')->nullable();
            $table->timestamps();
        });

        Schema::create('playlists', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name', 80);
            $table->text('description')->nullable();
            $table->text('cover_url')->nullable();
            $table->timestamps();
        });

        Schema::create('playlist_songs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('playlist_id')->constrained()->cascadeOnDelete();
            $table->foreignId('song_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('position');
            $table->timestamp('added_at')->useCurrent();
            $table->unique(['playlist_id', 'song_id']);
            $table->index(['playlist_id', 'position']);
        });

        Schema::create('favorites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('song_id')->constrained()->cascadeOnDelete();
            $table->timestamp('created_at')->useCurrent();
            $table->unique(['user_id', 'song_id']);
        });

        Schema::create('listening_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('song_id')->constrained()->cascadeOnDelete();
            $table->timestamp('played_at')->useCurrent();
            $table->unsignedInteger('listened_seconds')->nullable();
            $table->index(['user_id', 'played_at']);
        });

        Schema::create('search_history', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('keyword', 120);
            $table->timestamp('searched_at')->useCurrent();
            $table->index(['user_id', 'searched_at']);
        });

        Schema::create('user_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->json('settings_json');
            $table->timestamps();
        });

        Schema::create('curated_collections', function (Blueprint $table) {
            $table->id();
            $table->string('title', 80);
            $table->string('description')->nullable();
            $table->unsignedInteger('position')->default(0);
            $table->boolean('is_published')->default(true);
            $table->timestamps();
        });

        Schema::create('curated_collection_songs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('curated_collection_id')->constrained()->cascadeOnDelete();
            $table->foreignId('song_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('position');
            $table->unique(['curated_collection_id', 'song_id']);
        });

        Schema::create('admin_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action', 60);
            $table->string('target_type', 60)->nullable();
            $table->unsignedBigInteger('target_id')->nullable();
            $table->json('changes')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
        });

        Schema::create('api_usage_logs', function (Blueprint $table) {
            $table->id();
            $table->string('service', 30);          // youtube
            $table->string('endpoint', 40);         // search.list, videos.list
            $table->unsignedSmallInteger('quota_units')->default(0);
            $table->unsignedSmallInteger('status_code')->nullable();
            $table->boolean('success')->default(true);
            $table->string('error_code', 60)->nullable();
            $table->string('error_message')->nullable();
            $table->unsignedInteger('duration_ms')->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
        });

        // Aggregate activity events for admin metrics (no content details).
        Schema::create('activity_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type', 20); // search | play
            $table->timestamp('created_at')->useCurrent();
            $table->index(['type', 'created_at']);
        });
    }

    public function down(): void
    {
        foreach ([
            'activity_events', 'api_usage_logs', 'admin_logs', 'curated_collection_songs',
            'curated_collections', 'user_settings', 'search_history', 'listening_history',
            'favorites', 'playlist_songs', 'playlists', 'songs',
        ] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
