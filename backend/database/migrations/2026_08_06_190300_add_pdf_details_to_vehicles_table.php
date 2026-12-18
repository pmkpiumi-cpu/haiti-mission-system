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
        Schema::table('vehicles', function (Blueprint $table) {
            $table->string('chassis_number')->nullable();
            $table->string('engine_number')->nullable();
            $table->string('make')->nullable();
            $table->string('class_of_vehicle')->nullable();
            $table->string('type_of_body')->nullable();
            $table->string('colour')->nullable();
            $table->integer('year_of_manufacture')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            $table->dropColumn([
                'chassis_number',
                'engine_number',
                'make',
                'class_of_vehicle',
                'type_of_body',
                'colour',
                'year_of_manufacture'
            ]);
        });
    }
};
