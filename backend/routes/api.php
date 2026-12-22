<?php

use App\Http\Controllers\Api\Admin\FoodSubmissionController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\FoodSearchController;
use App\Http\Controllers\Api\GlobalFoodController;
use App\Http\Controllers\Api\SyncController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:auth');
    Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth:sanctum');
    Route::delete('/other-sessions', [AuthController::class, 'destroyOtherSessions'])->middleware('auth:sanctum');
    Route::delete('/account', [AuthController::class, 'destroyAccount'])->middleware(['auth:sanctum', 'throttle:auth']);
    Route::get('/me', [AuthController::class, 'me'])->middleware('auth:sanctum');
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:auth');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:auth');
});

// Stateless proxy to the public Open Food Facts API — no user data involved,
// so it stays available to guests who never created a backend account.
Route::get('/food-search', [FoodSearchController::class, 'index']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/sync', [SyncController::class, 'sync']);
    Route::get('/global-foods', [GlobalFoodController::class, 'index']);

    Route::prefix('admin')->middleware('role:admin')->group(function () {
        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store']);
        Route::patch('/users/{user}', [UserController::class, 'update']);
        Route::delete('/users/{user}', [UserController::class, 'destroy']);
        Route::delete('/users/{user}/sessions', [UserController::class, 'destroySessions']);

        Route::get('/food-submissions', [FoodSubmissionController::class, 'index']);
        Route::patch('/food-submissions/{foodSubmission}', [FoodSubmissionController::class, 'update']);
        Route::delete('/food-submissions/{foodSubmission}', [FoodSubmissionController::class, 'destroy']);
    });
});
