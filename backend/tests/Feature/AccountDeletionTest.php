<?php

namespace Tests\Feature;

use App\Models\GlobalFoodItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Tests\TestCase;

class AccountDeletionTest extends TestCase
{
    use RefreshDatabase;

    /** Logs in with a real token and syncs a profile and one row per table. */
    private function userWithData(array $attributes = []): array
    {
        $user = User::factory()->create(['password' => 'geheim-123', ...$attributes]);
        $token = $user->createToken('pwa')->plainTextToken;
        $at = '2026-01-01T00:00:00.000Z';
        $row = fn (array $data) => [['id' => (string) Str::uuid(), 'updated_at' => $at, ...$data]];
        $food = $row(['name' => 'Apfel', 'calories_per_100g' => 52, 'protein_per_100g' => 0, 'carbs_per_100g' => 14, 'fat_per_100g' => 0, 'source' => 'manual', 'is_favorite' => false]);
        $recipe = $row(['name' => 'Mus', 'servings' => 1]);

        $this->withToken($token)->postJson('/api/sync', [
            'profile' => ['id' => (string) Str::uuid(), 'updated_at' => $at, 'name' => 'Alex', 'age' => 30, 'gender' => 'male', 'height_cm' => 180,
                'weight_kg' => 80, 'activity_level' => 'moderate', 'goal' => 'maintain', 'calorie_goal' => 2000, 'protein_goal_g' => 100,
                'carbs_goal_g' => 200, 'fat_goal_g' => 60, 'unit_system' => 'metric', 'water_goal_ml' => 2000],
            'tables' => [
                'food_items' => $food,
                'recipes' => $recipe,
                'recipe_ingredients' => $row(['recipe_id' => $recipe[0]['id'], 'food_item_id' => $food[0]['id'], 'amount_g' => 100]),
                'diary_entries' => $row(['date' => '2026-01-01', 'meal_type' => 'lunch', 'food_item_id' => $food[0]['id'], 'amount_g' => 100, 'servings' => 1,
                    'calories_total' => 52, 'protein_total_g' => 0, 'carbs_total_g' => 14, 'fat_total_g' => 0, 'logged_at' => $at]),
                'weight_entries' => $row(['date' => '2026-01-01', 'weight_kg' => 80]),
                'water_entries' => $row(['date' => '2026-01-01', 'amount_ml' => 250, 'logged_at' => $at]),
                'activity_entries' => $row(['date' => '2026-01-01', 'name' => 'Laufen', 'calories_burned' => 300]),
                'body_fat_entries' => $row(['date' => '2026-01-01', 'gender' => 'male', 'height_cm' => 180, 'neck_cm' => 38, 'waist_cm' => 85,
                    'body_fat_percent' => 17, 'category' => 'fitness']),
            ],
        ])->assertOk();
        $this->app['auth']->forgetGuards();

        return [$user, $token];
    }

    /** @return array<string, int> Rows per table that belong to the user. */
    private function rowsOf(User $user): array
    {
        $counts = [];
        foreach (Schema::getTableListing(schemaQualified: false) as $table) {
            if (Schema::hasColumn($table, 'user_id') && $table !== 'sessions') {
                $counts[$table] = DB::table($table)->where('user_id', $user->id)->count();
            }
        }

        return $counts;
    }

    public function test_it_deletes_everything_of_this_user_only(): void
    {
        [$user, $token] = $this->userWithData();
        [$other] = $this->userWithData();
        $this->assertCount(9, $this->rowsOf($user));
        $this->assertNotContains(0, $this->rowsOf($user));
        Password::createToken($user);

        $this->withToken($token)->deleteJson('/api/auth/account', ['password' => 'geheim-123'])->assertNoContent();

        $this->assertModelMissing($user);
        $this->assertSame([0], array_values(array_unique($this->rowsOf($user))));
        $this->assertNotContains(0, $this->rowsOf($other));
        $this->assertDatabaseCount('personal_access_tokens', 1);
        $this->assertDatabaseCount('password_reset_tokens', 0);

        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_approved_foods_stay_without_a_reference_to_the_user(): void
    {
        $user = User::factory()->create(['password' => 'geheim-123']);
        $approved = GlobalFoodItem::factory()->create(['submitted_by' => $user->id, 'status' => 'approved']);
        $pending = GlobalFoodItem::factory()->create(['submitted_by' => $user->id]);
        $rejected = GlobalFoodItem::factory()->create(['submitted_by' => $user->id, 'status' => 'rejected']);

        $this->actingAs(User::factory()->admin()->create(), 'sanctum')
            ->deleteJson("/api/admin/users/{$user->id}")->assertNoContent();

        $this->assertNull($approved->refresh()->submitted_by);
        $this->assertModelMissing($pending);
        $this->assertModelMissing($rejected);
    }

    public function test_a_wrong_password_deletes_nothing(): void
    {
        $user = User::factory()->create(['password' => 'geheim-123']);
        $this->actingAs($user, 'sanctum');

        $this->deleteJson('/api/auth/account')->assertJsonValidationErrors('password');
        $this->deleteJson('/api/auth/account', ['password' => 'falsch'])->assertJsonValidationErrors('password');

        $this->assertModelExists($user);
    }

    public function test_the_last_admin_cannot_leave(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'geheim-123']);
        $this->actingAs($admin, 'sanctum');
        $this->deleteJson('/api/auth/account', ['password' => 'geheim-123'])->assertConflict();
        $this->assertModelExists($admin);

        User::factory()->admin()->create();
        $this->deleteJson('/api/auth/account', ['password' => 'geheim-123'])->assertNoContent();
    }

    public function test_it_requires_a_login(): void
    {
        $this->deleteJson('/api/auth/account', ['password' => 'x'])->assertUnauthorized();
    }
}
