<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\UnRationItem;
use App\Models\UnRationDelivery;
use App\Models\UnRationDeliveryItem;
use App\Models\UnRationIssue;
use Illuminate\Support\Facades\DB;

echo "=== EXECUTING UN RATION DATABASE NORMALIZATION ===\n\n";

DB::beginTransaction();
try {
    // 1. If Sample Lot 2 exists, delete it first to restore Lot 1 clean state
    $lot2 = UnRationDelivery::where('delivery_note_no', 'P0626-0000007955')->first();
    if ($lot2) {
        echo "Found Sample Lot 2. Rolling it back first...\n";
        foreach ($lot2->items as $dItem) {
            $it = UnRationItem::find($dItem->un_ration_item_id);
            if ($it) {
                $it->stock_level = max(0, round((float)$it->stock_level - (float)$dItem->qty_received, 2));
                $it->save();
            }
        }
        UnRationIssue::where('notes', 'like', '%Sample deduction%')->delete();
        $lot2->items()->delete();
        $lot2->delete();
        echo "Sample Lot 2 rolled back.\n";
    }

    // 2. Fetch all items that have subs_unrs
    $subItems = UnRationItem::whereNotNull('subs_unrs')->where('subs_unrs', '!=', '')->get();
    echo "Processing " . $subItems->count() . " sub-items...\n";

    foreach ($subItems as $it) {
        $trueCode = trim($it->subs_unrs);

        // Extract clean name (strip outer parentheses)
        $cleanName = trim($it->name);
        $firstParen = strpos($it->name, '(');
        $lastParen = strrpos($it->name, ')');
        if ($firstParen !== false && $lastParen !== false && $lastParen > $firstParen) {
            $cleanName = trim(substr($it->name, $firstParen + 1, $lastParen - $firstParen - 1));
        }

        // Check if item already exists with unrs_code == $trueCode
        $existing = UnRationItem::where('unrs_code', $trueCode)
            ->where(function($q) { $q->whereNull('subs_unrs')->orWhere('subs_unrs', ''); })
            ->first();

        if ($existing) {
            echo "Merging ID {$it->id} (Sub {$it->subs_unrs}) -> Existing ID {$existing->id} ({$existing->name})\n";
            $existing->stock_level = round((float)$existing->stock_level + (float)$it->stock_level, 2);
            $existing->is_needed = 1;
            $existing->save();

            // Re-point delivery items to existing
            UnRationDeliveryItem::where('un_ration_item_id', $it->id)->update([
                'un_ration_item_id' => $existing->id
            ]);

            // Re-point issues to existing
            UnRationIssue::where('un_ration_item_id', $it->id)->update([
                'un_ration_item_id' => $existing->id
            ]);

            $it->delete();
        } else {
            echo "Converting ID {$it->id} -> UNRS: {$trueCode}, Name: '{$cleanName}'\n";
            $it->unrs_code = $trueCode;
            $it->subs_unrs = null;
            $it->name = $cleanName;
            $it->save();
        }
    }

    // 3. Clear subs_unrs on any remaining items
    UnRationItem::whereNotNull('subs_unrs')->update(['subs_unrs' => null]);

    DB::commit();
    echo "\n=== NORMALIZATION COMPLETED SUCCESSFULLY! ===\n";
} catch (\Exception $e) {
    DB::rollBack();
    echo "\nERROR: " . $e->getMessage() . "\n";
    exit(1);
}

// Print summary
$totalItems = UnRationItem::count();
$inStock = UnRationItem::where('stock_level', '>', 0)->count();
echo "Total UN Ration items in DB: {$totalItems}\n";
echo "Items with Stock > 0: {$inStock}\n";
