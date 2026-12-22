<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('global_food_items', function (Blueprint $table) {
            $table->dropForeign(['submitted_by']);
        });
        Schema::table('global_food_items', function (Blueprint $table) {
            $table->unsignedBigInteger('submitted_by')->nullable()->change();
            $table->foreign('submitted_by')->references('id')->on('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('global_food_items', function (Blueprint $table) {
            $table->dropForeign(['submitted_by']);
        });
        DB::table('global_food_items')->whereNull('submitted_by')->delete();
        Schema::table('global_food_items', function (Blueprint $table) {
            $table->unsignedBigInteger('submitted_by')->nullable(false)->change();
            $table->foreign('submitted_by')->references('id')->on('users')->cascadeOnDelete();
        });
    }
};
