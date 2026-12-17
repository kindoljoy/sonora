<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'youtube' => [
        'driver' => env('YOUTUBE_DRIVER', 'fake'), // youtube | fake
        'key' => env('YOUTUBE_API_KEY'),
        'base_url' => 'https://www.googleapis.com/youtube/v3',
        'region_code' => env('YOUTUBE_REGION_CODE', 'ID'),
        'daily_quota' => (int) env('YOUTUBE_DAILY_QUOTA', 10000),
        'search_cache_minutes' => (int) env('YOUTUBE_SEARCH_CACHE_MINUTES', 60),
        // Stored metadata older than this is refreshed from the API (API policy: ≤ 30 days).
        'metadata_max_age_days' => 30,
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

];
