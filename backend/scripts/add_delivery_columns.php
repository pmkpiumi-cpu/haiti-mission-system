<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;

// Check existing columns
$cols = Schema::getColumnListing('un_ration_deliveries');
echo "Current columns: " . implode(', ', $cols) . "\n";

// Add missing columns if they don't exist
Schema::table('un_ration_deliveries', function (Blueprint $table) use ($cols) {
    if (!in_array('unit_name', $cols)) $table->string('unit_name')->nullable()->after('delivery_note_no');
    if (!in_array('delivery_location', $cols)) $table->string('delivery_location')->nullable()->after('unit_name');
    if (!in_array('meal_week', $cols)) $table->string('meal_week')->nullable()->after('meal_period');
    if (!in_array('sales_order_no', $cols)) $table->string('sales_order_no')->nullable()->after('order_no');
    if (!in_array('service_request_no', $cols)) $table->string('service_request_no')->nullable()->after('sales_order_no');
    if (!in_array('pdf_filename', $cols)) $table->string('pdf_filename')->nullable()->after('notes');
    if (!in_array('total_items_count', $cols)) $table->integer('total_items_count')->default(0)->after('pdf_filename');
    if (!in_array('total_qty_received', $cols)) $table->decimal('total_qty_received', 12, 2)->default(0)->after('total_items_count');
});

$newCols = Schema::getColumnListing('un_ration_deliveries');
echo "Updated columns: " . implode(', ', $newCols) . "\n";
