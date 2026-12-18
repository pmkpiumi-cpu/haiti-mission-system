<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('generators', function (Blueprint $table) {
            $table->id();
            $table->string('serial_number')->unique();
            $table->string('type'); // e.g., '183 KVA TEKSAN'
            $table->string('status')->default('Operational'); // Operational, Under Maintenance, Faulty
            $table->float('total_running_hours')->default(0);
            $table->float('next_service_hours')->default(250); // Usually 250h or 500h
            $table->string('container_number')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('generators');
    }
};
