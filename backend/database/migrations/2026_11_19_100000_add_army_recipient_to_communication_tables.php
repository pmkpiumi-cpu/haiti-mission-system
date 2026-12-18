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
        Schema::table('communication_issues', function (Blueprint $table) {
            $table->unsignedBigInteger('officer_id')->nullable()->change();
            if (!Schema::hasColumn('communication_issues', 'recipient_type')) {
                $table->string('recipient_type', 50)->default('officer')->after('officer_id');
            }
            if (!Schema::hasColumn('communication_issues', 'recipient_name')) {
                $table->string('recipient_name', 191)->nullable()->after('recipient_type');
            }
            if (!Schema::hasColumn('communication_issues', 'recipient_rank')) {
                $table->string('recipient_rank', 100)->nullable()->after('recipient_name');
            }
            if (!Schema::hasColumn('communication_issues', 'recipient_phone')) {
                $table->string('recipient_phone', 100)->nullable()->after('recipient_rank');
            }
            if (!Schema::hasColumn('communication_issues', 'recipient_unit')) {
                $table->string('recipient_unit', 191)->nullable()->after('recipient_phone');
            }
            if (!Schema::hasColumn('communication_issues', 'recipient_regt_no')) {
                $table->string('recipient_regt_no', 100)->nullable()->after('recipient_unit');
            }
            if (!Schema::hasColumn('communication_issues', 'batch_issue_code')) {
                $table->string('batch_issue_code', 100)->nullable()->after('recipient_regt_no');
            }
        });

        Schema::table('communication_items', function (Blueprint $table) {
            if (!Schema::hasColumn('communication_items', 'recipient_type')) {
                $table->string('recipient_type', 50)->default('officer')->after('officer_id');
            }
            if (!Schema::hasColumn('communication_items', 'recipient_name')) {
                $table->string('recipient_name', 191)->nullable()->after('recipient_type');
            }
            if (!Schema::hasColumn('communication_items', 'recipient_rank')) {
                $table->string('recipient_rank', 100)->nullable()->after('recipient_name');
            }
            if (!Schema::hasColumn('communication_items', 'recipient_phone')) {
                $table->string('recipient_phone', 100)->nullable()->after('recipient_rank');
            }
            if (!Schema::hasColumn('communication_items', 'recipient_unit')) {
                $table->string('recipient_unit', 191)->nullable()->after('recipient_phone');
            }
            if (!Schema::hasColumn('communication_items', 'recipient_regt_no')) {
                $table->string('recipient_regt_no', 100)->nullable()->after('recipient_unit');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('communication_issues', function (Blueprint $table) {
            $table->dropColumn([
                'recipient_type',
                'recipient_name',
                'recipient_rank',
                'recipient_phone',
                'recipient_unit',
                'recipient_regt_no',
                'batch_issue_code',
            ]);
        });

        Schema::table('communication_items', function (Blueprint $table) {
            $table->dropColumn([
                'recipient_type',
                'recipient_name',
                'recipient_rank',
                'recipient_phone',
                'recipient_unit',
                'recipient_regt_no',
            ]);
        });
    }
};
