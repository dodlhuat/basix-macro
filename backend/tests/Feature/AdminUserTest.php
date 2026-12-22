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
}
