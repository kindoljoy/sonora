<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ProductionTest extends TestCase
{
    use RefreshDatabase;

    public function test_create_admin_command_creates_an_admin(): void
    {
        $this->artisan('sonora:create-admin', ['--email' => 'Owner@Example.com', '--name' => 'Owner'])
            ->expectsQuestion('Kata sandi (min. 12 karakter)', 'rahasia-panjang-123')
            ->assertSuccessful();

        $user = User::where('email', 'owner@example.com')->firstOrFail();
        $this->assertTrue($user->isAdmin());
        $this->assertTrue(Hash::check('rahasia-panjang-123', $user->password));
    }

    public function test_create_admin_rejects_weak_password(): void
    {
        $this->artisan('sonora:create-admin', ['--email' => 'a@example.com', '--name' => 'A'])
            ->expectsQuestion('Kata sandi (min. 12 karakter)', 'short')
            ->assertFailed();

        $this->assertDatabaseMissing('users', ['email' => 'a@example.com']);
    }

    public function test_create_admin_promotes_existing_user(): void
    {
        $user = User::factory()->create(['email' => 'u@example.com']);

        $this->artisan('sonora:create-admin', ['--email' => 'u@example.com'])->assertSuccessful();

        $this->assertTrue($user->fresh()->isAdmin());
    }

    public function test_demo_seeder_refuses_to_run_in_production(): void
    {
        $this->app['env'] = 'production';

        $this->artisan('db:seed', ['--force' => true])->assertSuccessful();

        $this->assertDatabaseMissing('users', ['email' => 'admin@sonora.test']);
    }

    public function test_spa_fallback_does_not_swallow_api_routes(): void
    {
        $this->getJson('/api/does-not-exist')->assertNotFound()->assertJson(['code' => 'NOT_FOUND']);
    }

    public function test_promote_only_never_creates_an_account(): void
    {
        $this->artisan('sonora:create-admin', ['--email' => 'nobody@example.com', '--promote-only' => true])->assertSuccessful();

        $this->assertDatabaseMissing('users', ['email' => 'nobody@example.com']);
    }

    public function test_promote_only_promotes_registered_owner(): void
    {
        $user = User::factory()->create(['email' => 'owner@example.com']);

        $this->artisan('sonora:create-admin', ['--email' => 'owner@example.com', '--promote-only' => true])->assertSuccessful();

        $this->assertTrue($user->fresh()->isAdmin());
    }
}
