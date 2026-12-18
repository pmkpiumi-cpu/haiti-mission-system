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
        Schema::create('communication_items', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('category')->default('UHF Handheld'); // UHF Handheld, UHF Base/Vehicle, HF Radio, Search Light, Other
            $table->string('brand_model')->nullable();
            $table->string('serial_number')->unique();
            $table->string('frequency_band')->nullable();
            $table->string('power_source')->nullable();
            $table->text('accessories')->nullable();
            $table->string('location')->nullable();
            $table->string('condition')->default('Good'); // Good, Fair, Faulty
            $table->string('status')->default('Available'); // Available, Issued, Under Maintenance, Damaged, Decommissioned
            $table->boolean('is_issued')->default(false);
            $table->unsignedBigInteger('officer_id')->nullable()->index();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('communication_issues', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('communication_item_id')->index();
            $table->unsignedBigInteger('officer_id')->index();
            $table->unsignedBigInteger('issued_by')->nullable()->index();
            $table->dateTime('issued_at');
            $table->dateTime('expected_return_at')->nullable();
            $table->dateTime('returned_at')->nullable();
            $table->string('duty_type')->nullable(); // Convoy Escort, Night Patrol, Static Guard, Perimeter Security, UN Ops
            $table->string('battery_serial')->nullable();
            $table->string('condition_on_issue')->default('Good');
            $table->string('condition_on_return')->nullable();
            $table->unsignedBigInteger('return_received_by')->nullable()->index();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('communication_issues');
        Schema::dropIfExists('communication_items');
    }
};
