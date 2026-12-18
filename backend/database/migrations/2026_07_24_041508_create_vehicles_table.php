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
        Schema::create('vehicles', function (Blueprint $table) {
            $table->id();
            $table->string('vehicle_number')->unique();
            $table->string('status')->default('In');
            $table->string('current_driver')->nullable();
            $table->string('destination')->nullable();
            $table->integer('current_mileage')->default(0);
            $table->integer('next_service_mileage')->nullable();
            $table->timestamp('last_out_time')->nullable();
            $table->timestamp('last_in_time')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('vehicles');
    }
};
