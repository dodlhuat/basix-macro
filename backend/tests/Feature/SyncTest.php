<?php

namespace Tests\Feature;

use App\Models\FoodItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class SyncTest extends TestCase
{
    use RefreshDatabase;

    public function test_push_creates_a_food_item_scoped_to_the_authenticated_user(): void
    {
        $user = User::factory()->create();
        $id = (string) Str::uuid();

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'tables' => [
                'food_items' => [[
                    'id' => $id,
                    'name' => 'Apfel',
                    'calories_per_100g' => 52,
                    'protein_per_100g' => 0.3,
                    'carbs_per_100g' => 14,
                    'fat_per_100g' => 0.2,
                    'source' => 'manual',
                    'is_favorite' => false,
                    'updated_at' => '2026-01-01T00:00:00.000Z',
                ]],
            ],
        ]);

        $response->assertOk()->assertJsonPath('push_results.food_items.0.status', 'applied');
        $this->assertDatabaseHas('food_items', ['id' => $id, 'user_id' => $user->id, 'name' => 'Apfel']);
    }

    public function test_older_update_is_superseded_by_last_write_wins(): void
    {
        $user = User::factory()->create();
        $id = (string) Str::uuid();

        FoodItem::query()->create([
            'id' => $id,
            'user_id' => $user->id,
            'name' => 'Apfel',
            'calories_per_100g' => 52,
            'protein_per_100g' => 0.3,
            'carbs_per_100g' => 14,
            'fat_per_100g' => 0.2,
            'source' => 'manual',
            'is_favorite' => false,
            'client_updated_at' => '2026-01-02T00:00:00.000Z',
        ]);

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'tables' => [
                'food_items' => [[
                    'id' => $id,
                    'name' => 'Veralteter Name',
                    'calories_per_100g' => 52,
                    'protein_per_100g' => 0.3,
                    'carbs_per_100g' => 14,
                    'fat_per_100g' => 0.2,
                    'source' => 'manual',
                    'is_favorite' => false,
                    'updated_at' => '2026-01-01T00:00:00.000Z',
                ]],
            ],
        ]);

        $response->assertOk()->assertJsonPath('push_results.food_items.0.status', 'superseded');
        $this->assertDatabaseHas('food_items', ['id' => $id, 'name' => 'Apfel']);
        $this->assertDatabaseMissing('food_items', ['id' => $id, 'name' => 'Veralteter Name']);
    }

    public function test_newer_update_overwrites_the_stored_row(): void
    {
        $user = User::factory()->create();
        $id = (string) Str::uuid();

        FoodItem::query()->create([
            'id' => $id,
            'user_id' => $user->id,
            'name' => 'Apfel',
            'calories_per_100g' => 52,
            'protein_per_100g' => 0.3,
            'carbs_per_100g' => 14,
            'fat_per_100g' => 0.2,
            'source' => 'manual',
            'is_favorite' => false,
            'client_updated_at' => '2026-01-01T00:00:00.000Z',
        ]);

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'tables' => [
                'food_items' => [[
                    'id' => $id,
                    'name' => 'Grüner Apfel',
                    'calories_per_100g' => 52,
                    'protein_per_100g' => 0.3,
                    'carbs_per_100g' => 14,
                    'fat_per_100g' => 0.2,
                    'source' => 'manual',
                    'is_favorite' => false,
                    'updated_at' => '2026-01-02T00:00:00.000Z',
                ]],
            ],
        ]);

        $response->assertOk()->assertJsonPath('push_results.food_items.0.status', 'applied');
        $this->assertDatabaseHas('food_items', ['id' => $id, 'name' => 'Grüner Apfel']);
    }

    public function test_pull_only_returns_rows_changed_since_the_given_cursor(): void
    {
        $user = User::factory()->create();
        $id = (string) Str::uuid();

        FoodItem::query()->create([
            'id' => $id,
            'user_id' => $user->id,
            'name' => 'Altes Lebensmittel',
            'calories_per_100g' => 52,
            'protein_per_100g' => 0.3,
            'carbs_per_100g' => 14,
            'fat_per_100g' => 0.2,
            'source' => 'manual',
            'is_favorite' => false,
            'client_updated_at' => now(),
        ]);
        // Backdate via the query builder so it bypasses Eloquent's automatic
        // "touch to now" behaviour that Model::create()/save() would apply.
        FoodItem::query()->where('id', $id)->update(['updated_at' => now()->subDays(2)]);

        $since = now()->subDay()->toISOString();

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'since' => $since,
        ]);

        $response->assertOk()->assertJsonCount(0, 'changes.food_items');
    }

    public function test_a_user_cannot_see_or_modify_another_users_data_via_sync(): void
    {
        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        $id = (string) Str::uuid();

        FoodItem::query()->create([
            'id' => $id,
            'user_id' => $owner->id,
            'name' => 'Privates Lebensmittel',
            'calories_per_100g' => 52,
            'protein_per_100g' => 0.3,
            'carbs_per_100g' => 14,
            'fat_per_100g' => 0.2,
            'source' => 'manual',
            'is_favorite' => false,
            'client_updated_at' => '2026-01-01T00:00:00.000Z',
        ]);

        $response = $this->actingAs($intruder, 'sanctum')->postJson('/api/sync', []);

        $response->assertOk()->assertJsonCount(0, 'changes.food_items');
    }

    private function profilePayload(array $overrides = []): array
    {
        return array_merge([
            'id' => (string) Str::uuid(),
            'name' => 'Test User',
            'age' => 30,
            'gender' => 'male',
            'height_cm' => 180,
            'weight_kg' => 80,
            'activity_level' => 'moderate',
            'goal' => 'maintain',
            'calorie_goal' => 2200,
            'protein_goal_g' => 150,
            'carbs_goal_g' => 250,
            'fat_goal_g' => 70,
            'unit_system' => 'metric',
            'water_goal_ml' => 2000,
            'dark_mode' => false,
            'adaptive_calories_enabled' => false,
            'locale' => 'de',
            'updated_at' => '2026-01-01T00:00:00.000Z',
        ], $overrides);
    }

    public function test_a_second_device_pushing_its_own_profile_id_updates_the_same_account_profile(): void
    {
        // Each device generates its own local UUID for the "user" record during onboarding,
        // but they must all resolve to the single per-account profile row on the server.
        $user = User::factory()->create();

        $deviceAResponse = $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'profile' => $this->profilePayload(['name' => 'From Device A', 'updated_at' => '2026-01-01T00:00:00.000Z']),
        ]);
        $deviceAResponse->assertOk()->assertJsonPath('push_results.profile.status', 'applied');

        $this->assertDatabaseCount('user_profiles', 1);

        $deviceBResponse = $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'profile' => $this->profilePayload(['name' => 'From Device B', 'updated_at' => '2026-01-02T00:00:00.000Z']),
        ]);

        $deviceBResponse->assertOk()->assertJsonPath('push_results.profile.status', 'applied');
        $this->assertDatabaseCount('user_profiles', 1);
        $this->assertDatabaseHas('user_profiles', ['user_id' => $user->id, 'name' => 'From Device B']);
    }

    public function test_pulled_date_fields_are_plain_dates_not_full_timestamps(): void
    {
        // The client stores/queries `date` on diary/weight/water entries as bare
        // YYYY-MM-DD; Eloquent's default array serialization would otherwise turn
        // the `date`-cast column into a full ISO timestamp on the way out.
        $user = User::factory()->create();
        $id = (string) Str::uuid();

        $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'tables' => ['weight_entries' => [[
                'id' => $id,
                'date' => '2026-03-15',
                'weight_kg' => 80,
                'updated_at' => '2026-01-01T00:00:00.000Z',
            ]]],
        ])->assertOk();

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/sync', []);

        $response->assertOk()->assertJsonPath('changes.weight_entries.0.date', '2026-03-15');
    }

    public function test_push_creates_a_body_fat_entry_scoped_to_the_authenticated_user(): void
    {
        $user = User::factory()->create();
        $id = (string) Str::uuid();

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'tables' => [
                'body_fat_entries' => [[
                    'id' => $id,
                    'date' => '2026-03-15',
                    'gender' => 'male',
                    'height_cm' => 180,
                    'neck_cm' => 38,
                    'waist_cm' => 85,
                    'body_fat_percent' => 15.4,
                    'category' => 'fitness',
                    'updated_at' => '2026-01-01T00:00:00.000Z',
                ]],
            ],
        ]);

        $response->assertOk()->assertJsonPath('push_results.body_fat_entries.0.status', 'applied');
        $this->assertDatabaseHas('body_fat_entries', [
            'id' => $id,
            'user_id' => $user->id,
            'category' => 'fitness',
        ]);
    }

    public function test_pulled_body_fat_entry_round_trips_with_a_plain_date(): void
    {
        $user = User::factory()->create();
        $id = (string) Str::uuid();

        $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'tables' => ['body_fat_entries' => [[
                'id' => $id,
                'date' => '2026-03-15',
                'gender' => 'female',
                'height_cm' => 165,
                'neck_cm' => 32,
                'waist_cm' => 70,
                'hip_cm' => 95,
                'body_fat_percent' => 22.1,
                'category' => 'average',
                'updated_at' => '2026-01-01T00:00:00.000Z',
            ]]],
        ])->assertOk();

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/sync', []);

        $response->assertOk()
            ->assertJsonPath('changes.body_fat_entries.0.date', '2026-03-15')
            ->assertJsonPath('changes.body_fat_entries.0.hip_cm', 95);
    }

    public function test_push_creates_an_activity_entry_scoped_to_the_authenticated_user(): void
    {
        $user = User::factory()->create();
        $id = (string) Str::uuid();

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'tables' => [
                'activity_entries' => [[
                    'id' => $id,
                    'date' => '2026-03-15',
                    'name' => 'Laufen',
                    'calories_burned' => 400,
                    'duration_min' => 35,
                    'updated_at' => '2026-01-01T00:00:00.000Z',
                ]],
            ],
        ]);

        $response->assertOk()->assertJsonPath('push_results.activity_entries.0.status', 'applied');
        $this->assertDatabaseHas('activity_entries', [
            'id' => $id,
            'user_id' => $user->id,
            'name' => 'Laufen',
            'calories_burned' => 400,
        ]);
    }

    public function test_pulled_activity_entry_round_trips_with_a_plain_date(): void
    {
        $user = User::factory()->create();
        $id = (string) Str::uuid();

        $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'tables' => ['activity_entries' => [[
                'id' => $id,
                'date' => '2026-03-15',
                'name' => 'Radfahren',
                'calories_burned' => 250,
                'duration_min' => 40,
                'updated_at' => '2026-01-01T00:00:00.000Z',
            ]]],
        ])->assertOk();

        $response = $this->actingAs($user, 'sanctum')->postJson('/api/sync', []);

        $response->assertOk()
            ->assertJsonPath('changes.activity_entries.0.date', '2026-03-15')
            ->assertJsonPath('changes.activity_entries.0.duration_min', 40);
    }

    private function weightPayload(array $overrides = []): array
    {
        return array_merge([
            'id' => (string) Str::uuid(),
            'date' => '2026-01-01',
            'weight_kg' => 80,
            'updated_at' => '2026-01-01T00:00:00.000Z',
        ], $overrides);
    }

    public function test_sync_requires_authentication(): void
    {
        $this->postJson('/api/sync', [])->assertUnauthorized();
    }

    public function test_a_deletion_reaches_other_devices(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum');
        $row = $this->weightPayload();
        $this->postJson('/api/sync', ['tables' => ['weight_entries' => [$row]]])->assertOk();

        $this->postJson('/api/sync', ['tables' => ['weight_entries' => [[
            ...$row, 'updated_at' => '2026-01-02T00:00:00.000Z', 'deleted_at' => '2026-01-02T00:00:00.000Z',
        ]]]])->assertOk()->assertJsonPath('push_results.weight_entries.0.status', 'applied');

        $this->postJson('/api/sync', [])->assertOk()
            ->assertJsonPath('changes.weight_entries.0.deleted_at', '2026-01-02T00:00:00.000000Z');
    }

    public function test_an_invalid_row_does_not_block_the_others(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum');
        $valid = $this->weightPayload();

        $this->postJson('/api/sync', ['tables' => ['weight_entries' => [['weight_kg' => 80], $valid]]])->assertOk()
            ->assertJsonPath('push_results.weight_entries.0.status', 'invalid')
            ->assertJsonPath('push_results.weight_entries.1.status', 'applied');

        $this->assertDatabaseHas('weight_entries', ['id' => $valid['id']]);
    }

    public function test_an_older_profile_is_superseded_and_the_server_version_returned(): void
    {
        $this->actingAs(User::factory()->create(), 'sanctum');
        $this->postJson('/api/sync', ['profile' => $this->profilePayload(['updated_at' => '2026-01-02T00:00:00.000Z'])])->assertOk();

        $this->postJson('/api/sync', ['profile' => $this->profilePayload(['calorie_goal' => 1500])])->assertOk()
            ->assertJsonPath('push_results.profile.status', 'superseded')
            ->assertJsonPath('push_results.profile.server.calorie_goal', 2200);
    }

    public function test_a_change_stored_in_the_same_second_as_the_last_sync_is_not_missed(): void
    {
        // Timestamps are stored in whole seconds, but the cursor (`server_time`) has fractions.
        $this->actingAs(User::factory()->create(), 'sanctum');

        $this->travelTo('2026-01-05 12:00:00.200');
        $cursor = $this->postJson('/api/sync', [])->assertOk()->json('server_time');

        $this->travelTo('2026-01-05 12:00:00.700');
        $this->postJson('/api/sync', [
            'profile' => $this->profilePayload(),
            'tables' => ['weight_entries' => [$this->weightPayload()]],
        ])->assertOk();

        $this->travelTo('2026-01-05 12:05:00');
        $this->postJson('/api/sync', ['since' => $cursor])->assertOk()
            ->assertJsonCount(1, 'changes.weight_entries')
            ->assertJsonPath('changes.profile.name', 'Test User');
    }
}
