<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('global_food_items', function (Blueprint $table) {
            // Nutrition before the user corrected it, null for a newly entered food.
            $table->json('corrected_from')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('global_food_items', function (Blueprint $table) {
            $table->dropColumn('corrected_from');
        });
    }
};
