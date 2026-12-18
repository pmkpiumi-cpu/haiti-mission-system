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
            $table->string('surname')->nullable();
            $table->string('other_names')->nullable();
            $table->date('nic_issue_date')->nullable();
            $table->date('passport_issue_date')->nullable();
            $table->string('driving_license_no')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('officers', function (Blueprint $table) {
            $table->dropColumn([
                'surname',
                'other_names',
                'nic_issue_date',
                'passport_issue_date',
                'driving_license_no',
            ]);
        });
    }
};
