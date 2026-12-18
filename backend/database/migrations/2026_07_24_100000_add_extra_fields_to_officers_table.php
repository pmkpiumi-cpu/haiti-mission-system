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
            $table->string('nic')->nullable();
            $table->date('date_of_birth')->nullable();
            $table->date('date_of_enlistment')->nullable();
            $table->string('unit')->nullable();
            $table->text('address')->nullable();
            $table->date('passport_expiry')->nullable();
            $table->string('whatsapp_number')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('officers', function (Blueprint $table) {
            $table->dropColumn([
                'nic',
                'date_of_birth',
                'date_of_enlistment',
                'unit',
                'address',
                'passport_expiry',
                'whatsapp_number'
            ]);
        });
    }
};
