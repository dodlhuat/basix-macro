<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_login_with_valid_credentials(): void
    {
        $user = User::factory()->create(['password' => bcrypt('secret123')]);

        $response = $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'secret123',
        ]);

        $response->assertOk()->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'role']]);
    }

    public function test_login_fails_with_invalid_password(): void
    {
        $user = User::factory()->create(['password' => bcrypt('secret123')]);

        $response = $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ]);

        $response->assertStatus(422);
    }

    public function test_the_first_login_needs_consent_to_store_health_data(): void
    {
        $user = User::factory()->create(['password' => 'secret123', 'health_consent_at' => null]);
        $login = fn (array $data = []) => $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'secret123', ...$data]);

        $login()->assertJsonValidationErrors('health_consent');
        // A wrong password must not reveal that the account exists.
        $login(['password' => 'wrong'])->assertJsonValidationErrors('email')->assertJsonMissingValidationErrors('health_consent');
        $this->assertDatabaseCount('personal_access_tokens', 0);

        $login(['health_consent' => true])->assertOk();
        $this->assertNotNull($user->refresh()->health_consent_at);
        // Given once, it stays valid.
        $login(['health_consent' => false])->assertOk();
    }

    public function test_there_is_no_registration_endpoint(): void
    {
        $response = $this->postJson('/api/auth/register', []);

        $response->assertStatus(404);
    }

    public function test_me_requires_authentication(): void
    {
        $this->getJson('/api/auth/me')->assertStatus(401);
    }

    public function test_me_returns_the_authenticated_user(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user, 'sanctum')->getJson('/api/auth/me');

        $response->assertOk()->assertJsonPath('data.email', $user->email);
    }

    public function test_login_is_rate_limited_after_five_attempts_per_minute(): void
    {
        $user = User::factory()->create(['password' => bcrypt('secret123')]);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/login', [
                'email' => $user->email,
                'password' => 'wrong-password',
            ])->assertStatus(422);
        }

        $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'secret123',
        ])->assertStatus(429);
    }

    public function test_logout_revokes_only_the_current_token(): void
    {
        $user = User::factory()->create();
        $phone = $user->createToken('pwa')->plainTextToken;
        $laptop = $user->createToken('pwa')->plainTextToken;

        $this->withToken($phone)->postJson('/api/auth/logout')->assertNoContent();

        $this->app['auth']->forgetGuards();
        $this->withToken($phone)->getJson('/api/auth/me')->assertUnauthorized();
        $this->app['auth']->forgetGuards();
        $this->withToken($laptop)->getJson('/api/auth/me')->assertOk();
    }

    public function test_other_sessions_can_be_ended_without_affecting_this_one_or_other_users(): void
    {
        $user = User::factory()->create();
        $current = $user->createToken('pwa')->plainTextToken;
        $lost = $user->createToken('pwa')->plainTextToken;
        $stranger = User::factory()->create();
        $stranger->createToken('pwa');

        $this->withToken($current)->deleteJson('/api/auth/other-sessions')->assertOk()->assertExactJson(['revoked' => 1]);

        $this->assertSame(1, $stranger->tokens()->count());
        $this->app['auth']->forgetGuards();
        $this->withToken($lost)->getJson('/api/auth/me')->assertUnauthorized();
        $this->app['auth']->forgetGuards();
        $this->withToken($current)->getJson('/api/auth/me')->assertOk();
    }

    public function test_guests_cannot_end_sessions(): void
    {
        $this->deleteJson('/api/auth/other-sessions')->assertUnauthorized();
    }
}
