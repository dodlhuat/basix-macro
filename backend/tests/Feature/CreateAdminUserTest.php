<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CreateAdminUserTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_creates_an_admin_who_can_log_in(): void
    {
        $this->artisan('admin:create', ['name' => 'Admin', 'email' => 'admin@example.com', 'password' => 'password123'])
            ->assertSuccessful();

        $this->postJson('/api/auth/login', ['email' => 'admin@example.com', 'password' => 'password123', 'health_consent' => true])
            ->assertOk()->assertJsonPath('user.role', 'admin');
    }

    public function test_it_rejects_invalid_input(): void
    {
        $this->artisan('admin:create', ['name' => 'Admin', 'email' => 'kein-email', 'password' => 'kurz'])->assertFailed();

        $this->assertSame(0, User::query()->count());
    }
}
