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
        Schema::create('logistic_item_serials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('logistic_item_id')->constrained()->onDelete('cascade');
            $table->string('serial_number');
            $table->string('status')->default('Available'); // Available, Issued, Damaged
            $table->foreignId('logistic_transaction_id')->nullable()->constrained()->onDelete('set null');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('logistic_item_serials');
    }
};
