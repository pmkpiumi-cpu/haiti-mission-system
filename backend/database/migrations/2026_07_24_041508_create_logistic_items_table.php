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
        Schema::create('logistic_items', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->enum('category', ['Permanent', 'Consumables', 'Mess', 'Temporary']);
            $table->string('serial_number')->nullable();
            $table->string('condition')->default('Working');
            $table->integer('stock_level')->default(0);
            $table->date('expiry_date')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('logistic_items');
    }
};
