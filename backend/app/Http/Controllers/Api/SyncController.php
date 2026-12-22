<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SyncRequest;
use App\Models\User;
use App\Services\SyncService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;

class SyncController extends Controller
{
    public function __construct(private readonly SyncService $syncService) {}

    public function sync(SyncRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $userId = $user->id;
        // `updated_at` is stored in whole seconds while the cursor has fractions, so round the
        // cursor down (and compare inclusively). Rows sent twice are harmless for the client.
        $since = $request->filled('since') ? Carbon::parse($request->validated('since'))->startOfSecond() : null;

        $pushResults = [];
        $changes = [];

        $profilePayload = $request->validated('profile');
        if (is_array($profilePayload)) {
            $pushResults['profile'] = $this->syncService->pushProfile($userId, $profilePayload);
        }
        $changes['profile'] = $this->syncService->pullProfile($userId, $since);

        foreach ($this->syncService->tables() as $table) {
            $rows = $request->validated("tables.{$table->key}") ?? [];
            $foodsBefore = $table->key === 'food_items' ? $this->syncService->storedFoodItems($userId, $rows) : [];
            $pushResults[$table->key] = $this->syncService->pushRows($table, $userId, $rows);
            $changes[$table->key] = $this->syncService->pullRows($table, $userId, $since);

            if ($table->key === 'food_items') {
                $this->syncService->submitManualFoodItemsToGlobalDatabase($userId, $rows, $pushResults[$table->key], $foodsBefore);
            }
        }

        return response()->json([
            'server_time' => now()->toISOString(),
            'push_results' => $pushResults,
            'changes' => $changes,
        ]);
    }
}
