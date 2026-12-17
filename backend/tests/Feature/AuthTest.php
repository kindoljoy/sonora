<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_and_is_logged_in(): void
    {
        $this->spa()->postJson('/api/register', [
            'name' => 'Sari', 'email' => 'sari@example.com',
            'password' => 'rahasia123', 'password_confirmation' => 'rahasia123',
        ])->assertCreated()->assertJsonPath('data.email', 'sari@example.com')->assertJsonPath('data.role', 'user');

        $this->assertAuthenticated('web');
        $this->spa()->getJson('/api/user')->assertOk()->assertJsonPath('data.name', 'Sari');
    }

    public function test_registration_cannot_set_role(): void
    {
        $this->spa()->postJson('/api/register', [
            'name' => 'X', 'email' => 'x@example.com', 'role' => 'admin',
            'password' => 'rahasia123', 'password_confirmation' => 'rahasia123',
        ])->assertCreated();

        $this->assertSame('user', User::where('email', 'x@example.com')->value('role'));
    }

    public function test_registration_validates_input(): void
    {
        User::factory()->create(['email' => 'taken@example.com']);
        $this->spa()->postJson('/api/register', ['name' => '', 'email' => 'taken@example.com', 'password' => 'short'])
            ->assertUnprocessable()->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_login_and_logout(): void
    {
        User::factory()->create(['email' => 'a@example.com']);

        $this->spa()->postJson('/api/login', ['email' => 'a@example.com', 'password' => 'password'])->assertOk();
        $this->assertAuthenticated('web');

        $this->spa()->postJson('/api/logout')->assertNoContent();
        $this->assertGuest('web');
    }

    public function test_login_rejects_wrong_password(): void
    {
        User::factory()->create(['email' => 'a@example.com']);
        $this->spa()->postJson('/api/login', ['email' => 'a@example.com', 'password' => 'nope'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_suspended_user_cannot_login_or_use_api(): void
    {
        $user = User::factory()->create(['email' => 's@example.com']);
        $user->forceFill(['status' => 'suspended'])->save();

        $this->spa()->postJson('/api/login', ['email' => 's@example.com', 'password' => 'password'])->assertUnprocessable();
        $this->assertGuest('web');
    }

    public function test_suspended_user_is_blocked_on_existing_session(): void
    {
        $user = User::factory()->create();
        $user->forceFill(['status' => 'suspended'])->save();
        \Laravel\Sanctum\Sanctum::actingAs($user);
        $this->getJson('/api/playlists')->assertForbidden()->assertJsonPath('code', 'ACCOUNT_SUSPENDED');
    }

    public function test_protected_routes_require_authentication(): void
    {
        $this->getJson('/api/playlists')->assertUnauthorized()->assertJsonPath('code', 'UNAUTHENTICATED');
        $this->getJson('/api/user')->assertUnauthorized();
    }

    public function test_profile_update_and_account_deletion(): void
    {
        $user = $this->actingAsUser();
        $this->putJson('/api/user/profile', ['name' => 'Nama Baru'])->assertOk()->assertJsonPath('data.name', 'Nama Baru');
        $this->putJson('/api/user/profile', ['role' => 'admin'])->assertOk();
        $this->assertSame('user', $user->fresh()->role);

        $user->playlists()->create(['name' => 'P']);
        $this->deleteJson('/api/user', ['password' => 'wrong'])->assertUnprocessable();
        $this->deleteJson('/api/user', ['password' => 'password'])->assertNoContent();
        $this->assertDatabaseMissing('users', ['id' => $user->id]);
        $this->assertDatabaseCount('playlists', 0);
    }

    public function test_forgot_password_does_not_reveal_accounts(): void
    {
        $this->postJson('/api/password/forgot', ['email' => 'nobody@example.com'])->assertOk();
    }
}
