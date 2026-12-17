<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    public function test_standard_users_cannot_access_admin(): void
    {
        $this->actingAsUser();
        foreach (['overview', 'users', 'api-usage', 'logs'] as $path) {
            $this->getJson("/api/admin/{$path}")->assertForbidden();
        }
    }

    public function test_admin_overview_is_aggregate_only(): void
    {
        $this->actingAsAdmin();
        $res = $this->getJson('/api/admin/overview')->assertOk()
            ->assertJsonStructure(['data' => ['totalUsers', 'activeUsers', 'searches', 'playbackEvents', 'activityByDay', 'quota' => ['used', 'limit'], 'services', 'recentErrors']]);
        $this->assertCount(7, $res->json('data.activityByDay'));
        $this->getJson('/api/admin/api-usage')->assertOk();
    }

    public function test_admin_can_suspend_user_and_it_is_logged(): void
    {
        $admin = $this->actingAsAdmin();
        $user = User::factory()->create();
        $user->createToken('x');

        $this->putJson("/api/admin/users/{$user->id}", ['status' => 'suspended'])->assertOk()->assertJsonPath('data.status', 'suspended');
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->assertDatabaseHas('admin_logs', ['admin_id' => $admin->id, 'action' => 'user.update', 'target_id' => $user->id]);
        $this->getJson('/api/admin/logs')->assertJsonPath('data.0.changes.status.to', 'suspended');
    }

    public function test_admin_cannot_change_self_or_remove_last_admin(): void
    {
        $admin = $this->actingAsAdmin();
        $this->putJson("/api/admin/users/{$admin->id}", ['role' => 'user'])->assertUnprocessable();

        $other = User::factory()->create();
        $other->forceFill(['role' => 'admin', 'status' => 'suspended'])->save();
        $this->putJson("/api/admin/users/{$other->id}", ['role' => 'user'])->assertOk(); // suspended admin: allowed
    }

    public function test_user_list_filters(): void
    {
        $this->actingAsAdmin();
        User::factory()->create(['name' => 'Bagas', 'email' => 'bagas@example.com']);
        $this->getJson('/api/admin/users?q=bagas')->assertOk()->assertJsonCount(1, 'data')->assertJsonMissingPath('data.0.password');
        $this->getJson('/api/admin/users?role=admin')->assertJsonCount(1, 'data');
    }
}
