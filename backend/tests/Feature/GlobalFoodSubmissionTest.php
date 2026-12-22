<?php

namespace Tests\Feature;

use App\Models\GlobalFoodItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class GlobalFoodSubmissionTest extends TestCase
{
    use RefreshDatabase;

    private function foodItemPayload(array $overrides = []): array
    {
        return array_merge([
            'id' => (string) Str::uuid(),
            'name' => 'Apfel',
            'calories_per_100g' => 52,
            'protein_per_100g' => 0.3,
            'carbs_per_100g' => 14,
            'fat_per_100g' => 0.2,
            'source' => 'manual',
            'is_favorite' => false,
            'updated_at' => '2026-01-01T00:00:00.000Z',
        ], $overrides);
    }

    public function test_pushing_a_manual_food_item_creates_a_pending_global_submission(): void
    {
        $user = User::factory()->create();
        $id = (string) Str::uuid();

        $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'tables' => ['food_items' => [$this->foodItemPayload(['id' => $id])]],
        ])->assertOk();

        $this->assertDatabaseHas('global_food_items', [
            'source_food_item_id' => $id,
            'status' => 'pending',
            'submitted_by' => $user->id,
            'name' => 'Apfel',
        ]);
    }

    public function test_pushing_the_same_food_item_again_does_not_duplicate_the_submission(): void
    {
        $user = User::factory()->create();
        $id = (string) Str::uuid();

        $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'tables' => ['food_items' => [$this->foodItemPayload(['id' => $id, 'updated_at' => '2026-01-01T00:00:00.000Z'])]],
        ])->assertOk();

        // Same device pushes an edit to the same item later.
        $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'tables' => ['food_items' => [$this->foodItemPayload(['id' => $id, 'name' => 'Roter Apfel', 'updated_at' => '2026-01-02T00:00:00.000Z'])]],
        ])->assertOk();

        $this->assertDatabaseCount('global_food_items', 1);
        $this->assertDatabaseHas('global_food_items', ['source_food_item_id' => $id, 'name' => 'Apfel']);
    }

    public function test_food_items_from_openfoodfacts_are_not_submitted_to_the_global_database(): void
    {
        $user = User::factory()->create();
        $id = (string) Str::uuid();

        $this->actingAs($user, 'sanctum')->postJson('/api/sync', [
            'tables' => ['food_items' => [$this->foodItemPayload(['id' => $id, 'source' => 'openfoodfacts'])]],
        ])->assertOk();

        $this->assertDatabaseCount('global_food_items', 0);
    }

    public function test_search_only_returns_approved_submissions(): void
    {
        $user = User::factory()->create();
        $submitter = User::factory()->create();

        GlobalFoodItem::factory()->create(['name' => 'Pending Apfel', 'status' => 'pending', 'submitted_by' => $submitter->id]);
        GlobalFoodItem::factory()->create(['name' => 'Approved Apfel', 'status' => 'approved', 'submitted_by' => $submitter->id]);
        GlobalFoodItem::factory()->create(['name' => 'Rejected Apfel', 'status' => 'rejected', 'submitted_by' => $submitter->id]);

        $response = $this->actingAs($user, 'sanctum')->getJson('/api/global-foods?q=Apfel');

        $response->assertOk();
        $names = collect($response->json('data'))->pluck('name')->all();
        $this->assertEquals(['Approved Apfel'], $names);
    }

    public function test_search_requires_authentication(): void
    {
        $this->getJson('/api/global-foods')->assertStatus(401);
    }

    public function test_barcode_lookup_returns_an_exact_match(): void
    {
        $user = User::factory()->create();
        $submitter = User::factory()->create();

        GlobalFoodItem::factory()->create(['name' => 'Apfel', 'barcode' => '1111111111111', 'status' => 'approved', 'submitted_by' => $submitter->id]);
        GlobalFoodItem::factory()->create(['name' => 'Banane', 'barcode' => '2222222222222', 'status' => 'approved', 'submitted_by' => $submitter->id]);
        GlobalFoodItem::factory()->create(['name' => 'Kirsche', 'barcode' => '3333333333333', 'status' => 'approved', 'submitted_by' => $submitter->id]);

        $response = $this->actingAs($user, 'sanctum')->getJson('/api/global-foods?barcode=2222222222222');

        $response->assertOk();
        $names = collect($response->json('data'))->pluck('name')->all();
        $this->assertEquals(['Banane'], $names);
    }

    public function test_barcode_lookup_only_returns_approved_submissions(): void
    {
        $user = User::factory()->create();
        $submitter = User::factory()->create();

        GlobalFoodItem::factory()->create(['name' => 'Pending Apfel', 'barcode' => '4444444444444', 'status' => 'pending', 'submitted_by' => $submitter->id]);

        $response = $this->actingAs($user, 'sanctum')->getJson('/api/global-foods?barcode=4444444444444');

        $response->assertOk();
        $this->assertEmpty($response->json('data'));
    }

    private function push(User $user, array $row): void
    {
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/sync', ['tables' => ['food_items' => [$row]]])
            ->assertOk();
    }

    public function test_correcting_a_food_from_openfoodfacts_submits_it(): void
    {
        $user = User::factory()->create();
        $row = $this->foodItemPayload(['source' => 'openfoodfacts', 'barcode' => '1111111111111', 'calories_per_100g' => 0]);
        $this->push($user, $row);
        $this->assertDatabaseCount('global_food_items', 0);

        $this->push($user, [...$row, 'source' => 'manual', 'calories_per_100g' => 52, 'updated_at' => '2026-01-02T00:00:00.000Z']);

        $this->assertDatabaseCount('global_food_items', 1);
        $this->assertDatabaseHas('global_food_items', [
            'source_food_item_id' => $row['id'], 'barcode' => '1111111111111', 'calories_per_100g' => 52, 'status' => 'pending',
        ]);
    }

    public function test_a_further_correction_updates_the_pending_submission(): void
    {
        $user = User::factory()->create();
        $row = $this->foodItemPayload();
        $this->push($user, $row);
        $this->push($user, [...$row, 'calories_per_100g' => 60, 'updated_at' => '2026-01-02T00:00:00.000Z']);

        $this->assertDatabaseCount('global_food_items', 1);
        $this->assertDatabaseHas('global_food_items', ['source_food_item_id' => $row['id'], 'calories_per_100g' => 60]);
    }

    public function test_a_correction_after_the_review_is_submitted_again_but_mere_use_is_not(): void
    {
        $user = User::factory()->create();
        $row = $this->foodItemPayload();
        $this->push($user, $row);
        // The admin adjusted the value while approving.
        GlobalFoodItem::query()->update(['status' => 'approved', 'calories_per_100g' => 55]);

        $this->push($user, [...$row, 'last_used_at' => '2026-01-02T00:00:00.000Z', 'updated_at' => '2026-01-02T00:00:00.000Z']);
        $this->assertDatabaseCount('global_food_items', 1);

        $this->push($user, [...$row, 'calories_per_100g' => 60, 'updated_at' => '2026-01-03T00:00:00.000Z']);
        $this->assertDatabaseCount('global_food_items', 2);
        $this->assertDatabaseHas('global_food_items', ['status' => 'approved', 'calories_per_100g' => 55]);
        $this->assertDatabaseHas('global_food_items', ['status' => 'pending', 'calories_per_100g' => 60]);
    }

    public function test_a_deleted_food_is_not_submitted(): void
    {
        $this->push(User::factory()->create(), $this->foodItemPayload(['deleted_at' => '2026-01-01T00:00:00.000Z']));

        $this->assertDatabaseCount('global_food_items', 0);
    }

    public function test_an_approved_correction_replaces_the_earlier_version(): void
    {
        $approved = ['status' => 'approved', 'name' => 'Joghurt', 'barcode' => '1111111111111'];
        GlobalFoodItem::factory()->create([...$approved, 'calories_per_100g' => 10, 'reviewed_at' => '2026-01-01 10:00:00']);
        GlobalFoodItem::factory()->create([...$approved, 'calories_per_100g' => 60, 'reviewed_at' => '2026-02-01 10:00:00']);
        GlobalFoodItem::factory()->create([...$approved, 'calories_per_100g' => 99, 'status' => 'pending']);
        GlobalFoodItem::factory()->create([...$approved, 'calories_per_100g' => 70, 'barcode' => null, 'reviewed_at' => '2026-01-01 10:00:00']);
        $this->actingAs(User::factory()->create(), 'sanctum');

        $byBarcode = $this->getJson('/api/global-foods?barcode=1111111111111')->assertOk();
        $this->assertEquals([60], array_column($byBarcode->json('data'), 'calories_per_100g'));

        $byName = $this->getJson('/api/global-foods?q=Joghurt')->assertOk();
        $this->assertEqualsCanonicalizing([60, 70], array_column($byName->json('data'), 'calories_per_100g'));
    }

    public function test_only_admins_see_who_submitted_a_food(): void
    {
        $submitter = User::factory()->create();
        GlobalFoodItem::factory()->create(['name' => 'Apfel', 'status' => 'approved', 'submitted_by' => $submitter->id]);

        $this->actingAs(User::factory()->create(), 'sanctum')->getJson('/api/global-foods?q=Apfel')
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonMissingPath('data.0.submitted_by')->assertJsonMissingPath('data.0.reviewed_by');

        $this->actingAs(User::factory()->admin()->create(), 'sanctum')->getJson('/api/global-foods?q=Apfel')
            ->assertJsonPath('data.0.submitted_by', $submitter->id);
    }
}
