<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('officers', function (Blueprint $table) {
            $table->text('nic')->nullable()->change();
            $table->text('passport_details')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('officers', function (Blueprint $table) {
            $table->string('nic')->nullable()->change();
            $table->string('passport_details')->nullable()->change();
        });
    }
};
