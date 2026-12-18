<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicle_fuel_logs', function (Blueprint $table) {
            $table->string('fuel_type')->default('Diesel');
        });
    }

    public function down(): void
    {
        Schema::table('vehicle_fuel_logs', function (Blueprint $table) {
            $table->dropColumn('fuel_type');
        });
    }
};
