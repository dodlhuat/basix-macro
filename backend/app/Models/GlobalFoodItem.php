<?php

namespace App\Models;

use App\Models\Concerns\HasUuid;
use Database\Factories\GlobalFoodItemFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Support\Carbon;

/**
 * @property-read Carbon|null $reviewed_at
 * @property-read array<string, float|null>|null $corrected_from
 */
class GlobalFoodItem extends Model
{
    /** @use HasFactory<GlobalFoodItemFactory> */
    use HasFactory, HasUuid;

    public const NUTRIENTS = [
        'calories_per_100g', 'protein_per_100g', 'carbs_per_100g',
        'fat_per_100g', 'fiber_per_100g', 'sugar_per_100g',
    ];

    protected $fillable = [
        'id',
        'name',
        'brand',
        'barcode',
        'calories_per_100g',
        'protein_per_100g',
        'carbs_per_100g',
        'fat_per_100g',
        'fiber_per_100g',
        'sugar_per_100g',
        'status',
        'submitted_by',
        'reviewed_by',
        'reviewed_at',
        'rejection_reason',
        'source_food_item_id',
        'corrected_from',
    ];

    protected function casts(): array
    {
        return [
            'reviewed_at' => 'datetime',
            'corrected_from' => 'array',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    /**
     * Approved items, without those replaced by a later approved correction of the same product.
     *
     * @param  Builder<GlobalFoodItem>  $query
     */
    public function scopeCurrent(Builder $query): void
    {
        $query->where('global_food_items.status', 'approved')->whereNotExists(fn (QueryBuilder $newer) => $newer
            ->selectRaw('1')
            ->from('global_food_items as newer')
            ->where('newer.status', 'approved')
            ->whereRaw('coalesce(newer.reviewed_at, newer.created_at) > coalesce(global_food_items.reviewed_at, global_food_items.created_at)')
            ->where(fn (QueryBuilder $same) => $same
                ->whereColumn('newer.barcode', 'global_food_items.barcode')
                ->orWhereColumn('newer.source_food_item_id', 'global_food_items.source_food_item_id')));
    }

    /**
     * What a pending correction changes: the approved version it would replace, otherwise the
     * values the user started from. Null for a new food.
     *
     * @return array<string, mixed>|null
     */
    public function previousValues(): ?array
    {
        if ($this->status !== 'pending') {
            return null;
        }

        $approved = self::query()->current()
            ->where(fn (Builder $same) => $same
                ->where(fn (Builder $q) => $q->whereNotNull('barcode')->where('barcode', $this->barcode))
                ->orWhere(fn (Builder $q) => $q->whereNotNull('source_food_item_id')->where('source_food_item_id', $this->source_food_item_id)))
            ->orderByDesc('reviewed_at')
            ->first();

        if ($approved) {
            return ['origin' => 'community', ...$approved->only(self::NUTRIENTS)];
        }

        return $this->corrected_from ? ['origin' => 'original', ...$this->corrected_from] : null;
    }

    /** @return BelongsTo<User, $this> */
    public function submittedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }

    /** @return BelongsTo<User, $this> */
    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
