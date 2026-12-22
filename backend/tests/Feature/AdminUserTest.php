<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminUserTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->admin()->create();
        $this->actingAs($this->admin, 'sanctum');
    }

    public function test_admin_can_update_a_user_and_the_password_is_hashed(): void
    {
        $user = User::factory()->create();

        $this->patchJson("/api/admin/users/{$user->id}", [
            'name' => 'Neuer Name',
            'password' => 'new-password',
            'role' => 'admin',
        ])->assertOk()->assertJsonPath('data.name', 'Neuer Name');

        $user->refresh();
        $this->assertSame('admin', $user->role);
        $this->assertTrue(Hash::check('new-password', $user->password));
    }

    public function test_updating_without_a_password_keeps_the_old_one(): void
    {
        $user = User::factory()->create();

        $this->patchJson("/api/admin/users/{$user->id}", ['name' => 'Neu'])->assertOk();

        $this->assertTrue(Hash::check('password', $user->refresh()->password));
    }

    public function test_a_user_can_keep_their_own_email_but_not_take_another_ones(): void
    {
        $user = User::factory()->create();

        $this->patchJson("/api/admin/users/{$user->id}", ['email' => $user->email])->assertOk();
        $this->patchJson("/api/admin/users/{$user->id}", ['email' => $this->admin->email])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_creating_a_user_validates_the_input(): void
    {
        $this->postJson('/api/admin/users', [
            'name' => 'Test',
            'email' => $this->admin->email,
            'password' => 'short',
            'role' => 'superuser',
        ])->assertUnprocessable()->assertJsonValidationErrors(['email', 'password', 'role']);
    }

    public function test_admin_can_delete_a_user(): void
    {
        $user = User::factory()->create();

        $this->deleteJson("/api/admin/users/{$user->id}")->assertNoContent();

        $this->assertModelMissing($user);
    }

    public function test_responses_never_contain_password_hashes(): void
    {
        $this->assertStringNotContainsString('password', (string) $this->getJson('/api/admin/users')->getContent());
    }

    public function test_admins_cannot_demote_or_delete_themselves(): void
    {
        $this->patchJson("/api/admin/users/{$this->admin->id}", ['name' => 'Neu', 'role' => 'user'])->assertForbidden();
        $this->deleteJson("/api/admin/users/{$this->admin->id}")->assertForbidden();

        $this->assertDatabaseHas('users', ['id' => $this->admin->id, 'name' => $this->admin->name, 'role' => 'admin']);
    }

    public function test_admins_can_edit_their_own_details_with_an_unchanged_role(): void
    {
        $this->patchJson("/api/admin/users/{$this->admin->id}", ['name' => 'Neu', 'role' => 'admin'])
            ->assertOk()->assertJsonPath('data.name', 'Neu');
    }

    public function test_admins_can_demote_other_admins(): void
    {
        $other = User::factory()->admin()->create();

        $this->patchJson("/api/admin/users/{$other->id}", ['role' => 'user'])->assertOk();

        $this->assertSame('user', $other->refresh()->role);
    }

    public function test_a_password_change_by_an_admin_keeps_the_users_sessions(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('pwa')->plainTextToken;

        $this->patchJson("/api/admin/users/{$user->id}", ['password' => 'new-password'])->assertOk();

        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertOk()->assertJsonPath('data.id', $user->id);
    }
}
