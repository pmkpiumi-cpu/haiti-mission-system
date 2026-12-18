<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\UnRationItem;

$items = UnRationItem::orderByRaw('CAST(unrs_code AS UNSIGNED) ASC, unrs_code ASC')->take(25)->get();
echo "First 25 items in exact UNRS numeric order:\n";
foreach ($items as $idx => $it) {
    echo ($idx + 1) . ". UNRS: {$it->unrs_code} | Stock: {$it->stock_level} | Name: {$it->name}\n";
}

echo "\nChecking item 1195:\n";
$masoor = UnRationItem::where('unrs_code', '1195')->first();
if ($masoor) {
    echo "Found 1195: ID: {$masoor->id} | Name: {$masoor->name} | Stock: {$masoor->stock_level} | Sub: " . ($masoor->subs_unrs ?? 'NULL') . "\n";
} else {
    echo "1195 NOT FOUND!\n";
}
