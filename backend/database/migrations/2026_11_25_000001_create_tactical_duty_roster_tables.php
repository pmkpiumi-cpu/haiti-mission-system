<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. DUTY LOCATIONS / POSTS
        Schema::create('duty_locations', function (Blueprint $table) {
            $table->id();
            $table->string('name'); // e.g. Main Gate (ACP), Sentry Tower 01 (North), Drone Recon
            $table->string('code')->unique(); // e.g. ACP-01, TWR-01, OPS-DRONE
            $table->enum('category', ['guard_point', 'operation', 'convoy', 'drone', 'admin'])->default('guard_point');
            $table->integer('default_shift_hours')->default(4); // 2, 4, 8, 12, 24
            $table->string('required_rank_level')->nullable(); // Officer, NCO, Trooper
            $table->boolean('requires_weapon')->default(true);
            $table->boolean('requires_radio')->default(true);
            $table->string('location_description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->integer('order')->default(0);
            $table->timestamps();
        });

        // 2. DUTY ROSTERS (ASSIGNMENTS)
        Schema::create('duty_rosters', function (Blueprint $table) {
            $table->id();
            $table->date('duty_date');
            $table->foreignId('duty_location_id')->constrained('duty_locations')->onDelete('cascade');
            $table->foreignId('officer_id')->constrained('officers')->onDelete('cascade');
            $table->string('shift_name'); // e.g. 1st Watch (06:00 - 10:00), Morning Convoy
            $table->string('start_time', 10); // e.g. 06:00
            $table->string('end_time', 10); // e.g. 10:00
            $table->enum('status', ['scheduled', 'on_duty', 'relieved', 'completed', 'replaced'])->default('scheduled');
            $table->string('weapon_assigned')->nullable(); // e.g. T-56 #4812, MP5
            $table->string('comms_callsign')->nullable(); // e.g. Tower-North, Alpha-1
            $table->text('operational_notes')->nullable();
            $table->foreignId('relieved_by_officer_id')->nullable()->constrained('officers')->onDelete('set null');
            $table->timestamp('mounted_at')->nullable();
            $table->timestamp('dismounted_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamps();

            $table->index(['duty_date', 'status']);
            $table->index(['officer_id', 'duty_date']);
        });

        // 3. DUTY LOGS & OCCURRENCE BOOK (DO LOGBOOK)
        Schema::create('duty_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('duty_roster_id')->nullable()->constrained('duty_rosters')->onDelete('set null');
            $table->dateTime('log_time');
            $table->enum('log_type', [
                'sentry_mounted', 
                'sentry_relieved', 
                'night_rounds_check', 
                'incident', 
                'drone_flight', 
                'convoy_movement', 
                'general_observation'
            ])->default('general_observation');
            $table->string('location_name')->nullable();
            $table->text('description');
            $table->string('reported_by')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamps();

            $table->index(['log_time', 'log_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('duty_logs');
        Schema::dropIfExists('duty_rosters');
        Schema::dropIfExists('duty_locations');
    }
};
