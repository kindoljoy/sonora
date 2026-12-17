<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Laravel\Sanctum\Sanctum;

abstract class TestCase extends BaseTestCase
{
    /** Demo catalog video IDs (FakeCatalog): demo0000001 … demo0000030 */
    protected const VIDEO = 'demo0000001';
    protected const VIDEO_2 = 'demo0000002';
    protected const VIDEO_UNAVAILABLE = 'demo0000014';

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.youtube.driver' => 'fake']);
    }

    protected function actingAsUser(array $attrs = []): User
    {
        $user = User::factory()->create($attrs);
        Sanctum::actingAs($user);

        return $user;
    }

    protected function actingAsAdmin(): User
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => User::ROLE_ADMIN])->save();
        Sanctum::actingAs($user);

        return $user;
    }

    /** Headers that make Sanctum treat the request as the first-party SPA. */
    protected function spa(): static
    {
        return $this->withHeaders(['Origin' => 'http://localhost:5173', 'Referer' => 'http://localhost:5173/']);
    }
}
