<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Schema;
use App\Models\UnRationDelivery;

echo "=== COLUMNS OF un_ration_deliveries ===\n";
print_r(Schema::getColumnListing('un_ration_deliveries'));

echo "\n=== SAMPLE DELIVERY ROW ===\n";
print_r(UnRationDelivery::first()?->toArray());
