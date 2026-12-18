<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('ration_items', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('category')->default('Dry Rations');
            $table->string('unit')->default('Kg');
            $table->integer('stock_level')->default(0);
            $table->text('description')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ration_items');
    }
};
