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
        Schema::create('officers', function (Blueprint $table) {
            $table->id();
            $table->string('service_number')->unique();
            $table->string('rank');
            $table->string('name');
            $table->string('blood_group')->nullable();
            $table->string('passport_details')->nullable();
            $table->string('next_of_kin')->nullable();
            $table->string('emergency_contact')->nullable();
            $table->integer('un_leave_balance')->default(0);
            $table->integer('local_leave_balance')->default(0);
            $table->integer('medical_leave_balance')->default(0);
            $table->boolean('on_leave')->default(false);
            $table->string('current_duty')->nullable();
            $table->string('current_location')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('officers');
    }
};
