<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fuel_lots', function (Blueprint $table) {
            $table->id();
            $table->date('date_received');
            $table->string('fuel_type')->default('Diesel'); // Diesel, Petrol
            $table->string('reference_no')->nullable(); // Invoice/Bowser no
            $table->float('quantity_received');
            $table->float('quantity_remaining');
            $table->decimal('unit_price', 8, 2)->default(0);
            $table->string('status')->default('Active'); // Active, Depleted
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fuel_lots');
    }
};
