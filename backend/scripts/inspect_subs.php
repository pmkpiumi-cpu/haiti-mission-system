<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

echo "Schema of un_ration_delivery_items:\n";
print_r(Illuminate\Support\Facades\Schema::getColumnListing('un_ration_delivery_items'));

echo "\nSample row:\n";
print_r(App\Models\UnRationDeliveryItem::first()?->toArray());
