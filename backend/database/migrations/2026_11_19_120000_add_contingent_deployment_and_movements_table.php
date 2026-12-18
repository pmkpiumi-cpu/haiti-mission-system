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
        Schema::table('officers', function (Blueprint $table) {
            if (!Schema::hasColumn('officers', 'contingent_party')) {
                $table->string('contingent_party')->default('Main Body')->after('unit');
            }
            if (!Schema::hasColumn('officers', 'deployment_status')) {
                $table->string('deployment_status')->default('Pending Arrival')->after('contingent_party');
            }
            if (!Schema::hasColumn('officers', 'arrival_date')) {
                $table->date('arrival_date')->nullable()->after('deployment_status');
            }
            if (!Schema::hasColumn('officers', 'operational_stage')) {
                $table->string('operational_stage')->nullable()->after('current_duty');
            }
        });

        if (!Schema::hasTable('officer_movements')) {
            Schema::create('officer_movements', function (Blueprint $table) {
                $table->id();
                $table->foreignId('officer_id')->constrained('officers')->cascadeOnDelete();
                $table->string('from_location')->nullable();
                $table->string('to_location');
                $table->date('movement_date');
                $table->string('movement_type')->default('Transfer');
                $table->string('operational_stage')->nullable();
                $table->string('order_reference')->nullable();
                $table->text('notes')->nullable();
                $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('officer_movements');

        Schema::table('officers', function (Blueprint $table) {
            $cols = ['contingent_party', 'deployment_status', 'arrival_date', 'operational_stage'];
            foreach ($cols as $col) {
                if (Schema::hasColumn('officers', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
