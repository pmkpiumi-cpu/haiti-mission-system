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
        Schema::create('weapons', function (Blueprint $table) {
            $table->id();
            $table->string('type'); // e.g. T56, Pistol
            $table->string('butt_number')->nullable();
            $table->string('serial_number')->nullable();
            $table->string('category')->default('Weapon'); // Weapon or Ammunition
            $table->string('lot_number')->nullable();
            $table->integer('stock')->default(0);
            $table->boolean('is_issued')->default(false);
            $table->foreignId('officer_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('issued_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('weapons');
    }
};
