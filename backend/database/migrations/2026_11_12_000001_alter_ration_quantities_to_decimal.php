<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('ration_items', function (Blueprint $table) {
            $table->decimal('stock_level', 12, 2)->default(0)->change();
        });

        Schema::table('ration_batches', function (Blueprint $table) {
            $table->decimal('initial_quantity', 12, 2)->change();
            $table->decimal('remaining_quantity', 12, 2)->change();
        });

        Schema::table('ration_issues', function (Blueprint $table) {
            $table->decimal('quantity', 12, 2)->change();
        });
    }

    public function down(): void
    {
        Schema::table('ration_items', function (Blueprint $table) {
            $table->integer('stock_level')->default(0)->change();
        });

        Schema::table('ration_batches', function (Blueprint $table) {
            $table->integer('initial_quantity')->change();
            $table->integer('remaining_quantity')->change();
        });

        Schema::table('ration_issues', function (Blueprint $table) {
            $table->integer('quantity')->change();
        });
    }
};
