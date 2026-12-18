<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\UnRationItem;
use App\Models\UnRationDelivery;
use App\Models\UnRationDeliveryItem;
use App\Models\UnRationIssue;

echo "=== DRY RUN: UN RATION NORMALIZATION ===\n\n";

$subItems = UnRationItem::whereNotNull('subs_unrs')->where('subs_unrs', '!=', '')->get();
echo "Total sub-items to process: " . $subItems->count() . "\n";

$mergeCount = 0;
$convertCount = 0;

foreach ($subItems as $it) {
    $trueCode = trim($it->subs_unrs);
    
    // Extract clean name
    $cleanName = trim($it->name);
    if (preg_match('/\(([^)]+)\)/', $it->name, $matches)) {
        $cleanName = trim($matches[1]);
    }

    $existing = UnRationItem::where('unrs_code', $trueCode)
        ->where(function($q) { $q->whereNull('subs_unrs')->orWhere('subs_unrs', ''); })
        ->first();

    if ($existing) {
        $mergeCount++;
        echo "[MERGE] ID: {$it->id} (Code: {$it->unrs_code}, Sub: {$it->subs_unrs}, Stock: {$it->stock_level})\n";
        echo "        -> Merge into existing ID: {$existing->id} (Code: {$existing->unrs_code}, Name: '{$existing->name}', Current Stock: {$existing->stock_level} + {$it->stock_level} = " . ($existing->stock_level + $it->stock_level) . ")\n";
    } else {
        $convertCount++;
        echo "[CONVERT] ID: {$it->id} (Code: {$it->unrs_code}, Sub: {$it->subs_unrs}, Stock: {$it->stock_level})\n";
        echo "          -> Convert to UNRS: {$trueCode}, Name: '{$cleanName}', subs_unrs: NULL\n";
    }
}

echo "\nSummary: {$mergeCount} items to merge, {$convertCount} items to convert to standalone UNRS codes.\n";
