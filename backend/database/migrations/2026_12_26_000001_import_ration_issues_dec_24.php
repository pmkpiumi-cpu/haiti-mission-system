<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use App\Models\RationItem;
use App\Models\RationIssue;
use App\Models\UnRationItem;
use App\Models\UnRationIssue;

return new class extends Migration
{
    public function up(): void
    {
        $noteSl = 'Imported from SL Daily Issue Sheet (2026.12.24)';
        $noteUn = 'Imported from UN Daily Issue Sheet (2026.12.24)';

        $slIssues = [
            'SLRS-001' => 100,
            'SLRS-004' => 37,
            'SLRS-008' => 10,
            'SLRS-013' => 2,
            'SLRS-016' => 3,
            'SLRS-021' => 1,
            'SLRS-026' => 8,
            'SLRS-027' => 10,
            'SLRS-032' => 20,
            'SLRS-053' => 60,
            'SLRS-056' => 4,
            'SLRS-059' => 10,
            'SLRS-060' => 5,
        ];

        $unIssues = [
            '1129' => 500,
            '1154' => 8,
            '1157' => 20,
            '1180' => 40,
            '2100' => 3,
            '2101' => 2,
            '2136' => 2,
            '2148' => 15,
            '2170' => 1,
            '3130' => 8,
            '3156' => 3,
            '4150' => 1,
            '4163' => 2,
            '4222' => 2,
            '4233' => 2,
            '4249' => 5,
            '4258' => 7,
            '4262' => 5,
            '4263' => 20,
            '4274' => 3,
            '6125' => 5,
            '6240' => 40,
        ];

        DB::transaction(function () use ($slIssues, $unIssues, $noteSl, $noteUn) {
            foreach ($slIssues as $code => $qty) {
                $item = RationItem::where('item_code', $code)->first();
                if (!$item) {
                    continue;
                }
                $exists = RationIssue::where('ration_item_id', $item->id)
                    ->whereDate('issued_date', '2026-12-24')
                    ->where('notes', $noteSl)
                    ->exists();
                if ($exists) {
                    continue;
                }
                RationIssue::create([
                    'ration_item_id' => $item->id,
                    'quantity' => $qty,
                    'issued_date' => '2026-12-24',
                    'notes' => $noteSl,
                ]);
                $item->stock_level = max(0, (float) $item->stock_level - (float) $qty);
                $item->save();
            }

            foreach ($unIssues as $unCode => $qty) {
                $item = UnRationItem::where('unrs_code', (string) $unCode)->first();
                if (!$item) {
                    continue;
                }
                $exists = UnRationIssue::where('un_ration_item_id', $item->id)
                    ->whereDate('issued_date', '2026-12-24')
                    ->where('notes', $noteUn)
                    ->exists();
                if ($exists) {
                    continue;
                }
                UnRationIssue::create([
                    'un_ration_item_id' => $item->id,
                    'quantity' => $qty,
                    'issued_date' => '2026-12-24',
                    'notes' => $noteUn,
                ]);
                $item->stock_level = max(0, (float) $item->stock_level - (float) $qty);
                $item->save();
            }
        });
    }

    public function down(): void
    {
        $noteSl = 'Imported from SL Daily Issue Sheet (2026.12.24)';
        $noteUn = 'Imported from UN Daily Issue Sheet (2026.12.24)';

        DB::transaction(function () use ($noteSl, $noteUn) {
            $slRecords = RationIssue::where('notes', $noteSl)->get();
            foreach ($slRecords as $rec) {
                $item = RationItem::find($rec->ration_item_id);
                if ($item) {
                    $item->stock_level = (float) $item->stock_level + (float) $rec->quantity;
                    $item->save();
                }
                $rec->delete();
            }

            $unRecords = UnRationIssue::where('notes', $noteUn)->get();
            foreach ($unRecords as $rec) {
                $item = UnRationItem::find($rec->un_ration_item_id);
                if ($item) {
                    $item->stock_level = (float) $item->stock_level + (float) $rec->quantity;
                    $item->save();
                }
                $rec->delete();
            }
        });
    }
};
