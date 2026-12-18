<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\UnRationDelivery;

$del1 = UnRationDelivery::find(1);
if ($del1) {
    $del1->unit_name = 'Swat Police Unit';
    $del1->delivery_location = '3510 [GON LKASWT01]';
    $del1->order_no = '4500183660';
    $del1->sales_order_no = '4500183660';
    $del1->service_request_no = null;
    $del1->contract_no = 'PD/C0045/26';
    $del1->delivery_date = '2026-11-14';
    $del1->meal_period = '6 [16 Nov 2026]';
    $del1->meal_week = '1 [16 Nov 2026]';
    $del1->feeding_strength = 90;
    $del1->mode_of_delivery = 'Water';
    $del1->pdf_filename = '4500183660_261115_150219.pdf';
    $del1->total_items_count = $del1->items()->count();
    $del1->total_qty_received = $del1->items()->sum('qty_received');
    $del1->save();
    echo "Delivery 1 updated successfully!\n";
}

$del2 = UnRationDelivery::where('delivery_note_no', 'P0626-0000007955')->first();
if ($del2) {
    $del2->unit_name = 'Swat Police Unit';
    $del2->delivery_location = '3510 [GON LKASWT01]';
    $del2->order_no = '4500183660';
    $del2->sales_order_no = '4500183660';
    $del2->service_request_no = null;
    $del2->contract_no = 'PD/C0045/26';
    $del2->delivery_date = '2026-11-30';
    $del2->meal_period = '7 [30 Nov 2026]';
    $del2->meal_week = '2 [30 Nov 2026]';
    $del2->feeding_strength = 90;
    $del2->mode_of_delivery = 'Water';
    $del2->pdf_filename = 'Sample_Delivery_Lot2.pdf';
    $del2->total_items_count = $del2->items()->count();
    $del2->total_qty_received = $del2->items()->sum('qty_received');
    $del2->save();
    echo "Delivery 2 updated successfully!\n";
}
