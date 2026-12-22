<?php

namespace Tests\Feature;

use App\Models\GlobalFoodItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class AdminFoodSubmissionTest extends TestCase
{
    use RefreshDatabase;

    public function test_regular_users_cannot_review_submissions(): void
    {
        $item = GlobalFoodItem::factory()->create();
        $this->actingAs(User::factory()->create(), 'sanctum');

        $this->getJson('/api/admin/food-submissions')->assertForbidden();
        $this->patchJson("/api/admin/food-submissions/{$item->id}", ['status' => 'approved'])->assertForbidden();
        $this->deleteJson("/api/admin/food-submissions/{$item->id}")->assertForbidden();
        $this->assertDatabaseHas('global_food_items', ['id' => $item->id, 'status' => 'pending']);
    }

    public function test_submissions_can_be_filtered_by_status(): void
    {
        GlobalFoodItem::factory()->create();
        $approved = GlobalFoodItem::factory()->create(['status' => 'approved']);
        $this->actingAs(User::factory()->admin()->create(), 'sanctum');

        $this->getJson('/api/admin/food-submissions')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/admin/food-submissions?status=approved')->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $approved->id);
    }

    public function test_an_approved_submission_records_the_reviewer_and_becomes_searchable(): void
    {
        $admin = User::factory()->admin()->create();
        $item = GlobalFoodItem::factory()->create(['name' => 'Bergkäse']);
        $this->actingAs($admin, 'sanctum');
        $this->getJson('/api/global-foods?q=Bergk')->assertOk()->assertJsonCount(0, 'data');

        $this->patchJson("/api/admin/food-submissions/{$item->id}", ['status' => 'approved'])->assertOk();

        $this->assertDatabaseHas('global_food_items', ['id' => $item->id, 'reviewed_by' => $admin->id]);
        $this->assertNotNull($item->refresh()->reviewed_at);
        $this->getJson('/api/global-foods?q=Bergk')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_correcting_values_does_not_count_as_a_review(): void
    {
        $item = GlobalFoodItem::factory()->create();
        $this->actingAs(User::factory()->admin()->create(), 'sanctum');

        $this->patchJson("/api/admin/food-submissions/{$item->id}", ['calories_per_100g' => 123])->assertOk();

        $this->assertDatabaseHas('global_food_items', [
            'id' => $item->id, 'calories_per_100g' => 123, 'status' => 'pending', 'reviewed_by' => null,
        ]);
    }

    public function test_invalid_values_are_rejected(): void
    {
        $item = GlobalFoodItem::factory()->create();
        $this->actingAs(User::factory()->admin()->create(), 'sanctum');

        $this->patchJson("/api/admin/food-submissions/{$item->id}", ['status' => 'maybe', 'fat_per_100g' => -1])
            ->assertUnprocessable()->assertJsonValidationErrors(['status', 'fat_per_100g']);
    }

    public function test_admin_can_delete_a_submission(): void
    {
        $item = GlobalFoodItem::factory()->create();
        $this->actingAs(User::factory()->admin()->create(), 'sanctum');

        $this->deleteJson("/api/admin/food-submissions/{$item->id}")->assertNoContent();

        $this->assertModelMissing($item);
    }

    public function test_a_new_food_has_no_previous_values(): void
    {
        GlobalFoodItem::factory()->create();
        GlobalFoodItem::factory()->create(['status' => 'approved']);
        $this->actingAs(User::factory()->admin()->create(), 'sanctum');

        $this->getJson('/api/admin/food-submissions')->assertOk()
            ->assertJsonPath('data.0.previous', null)->assertJsonPath('data.1.previous', null);
    }

    public function test_a_correction_shows_the_values_the_user_started_from(): void
    {
        $food = [
            'id' => (string) Str::uuid(), 'name' => 'Joghurt', 'barcode' => '1111111111111', 'is_favorite' => false,
            'protein_per_100g' => 4, 'carbs_per_100g' => 5, 'fat_per_100g' => 3,
        ];
        $this->actingAs(User::factory()->create(), 'sanctum');
        $versions = [['openfoodfacts', 10, '01'], ['manual', 50, '02'], ['manual', 60, '03']];
        foreach ($versions as [$source, $calories, $day]) {
            $this->postJson('/api/sync', ['tables' => ['food_items' => [[
                ...$food, 'source' => $source, 'calories_per_100g' => $calories, 'updated_at' => "2026-01-{$day}T00:00:00.000Z",
            ]]]])->assertOk();
        }

        $this->actingAs(User::factory()->admin()->create(), 'sanctum');
        $this->getJson('/api/admin/food-submissions?status=pending')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.calories_per_100g', 60)
            ->assertJsonPath('data.0.previous.origin', 'original')
            ->assertJsonPath('data.0.previous.calories_per_100g', 10)
            ->assertJsonPath('data.0.previous.fiber_per_100g', null);
    }

    public function test_a_correction_shows_the_approved_version_it_would_replace(): void
    {
        GlobalFoodItem::factory()->create([
            'status' => 'approved', 'barcode' => '1111111111111', 'calories_per_100g' => 40, 'reviewed_at' => now(),
        ]);
        GlobalFoodItem::factory()->create(['barcode' => '1111111111111', 'corrected_from' => ['calories_per_100g' => 10]]);
        $this->actingAs(User::factory()->admin()->create(), 'sanctum');

        $this->getJson('/api/admin/food-submissions?status=pending')->assertOk()
            ->assertJsonPath('data.0.previous.origin', 'community')
            ->assertJsonPath('data.0.previous.calories_per_100g', 40);
    }
}
