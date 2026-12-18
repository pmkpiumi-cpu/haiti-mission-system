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
        Schema::table('ration_items', function (Blueprint $table) {
            if (!Schema::hasColumn('ration_items', 'item_code')) {
                $table->string('item_code')->nullable()->index()->after('id');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('ration_items', function (Blueprint $table) {
            if (Schema::hasColumn('ration_items', 'item_code')) {
                $table->dropColumn('item_code');
            }
        });
    }
};
