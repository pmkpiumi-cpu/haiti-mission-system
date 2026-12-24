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
        $noteSl = 'Imported from SL Daily Issue Sheet (2026.12.21 - 2026.12.23)';
        $noteUn = 'Imported from UN Daily Issue Sheet (2026.12.21 - 2026.12.23)';

        $slIssues = [
            'SLRS-001' => ['2026-12-21' => 115, '2026-12-23' => 185],
            'SLRS-008' => ['2026-12-21' => 5, '2026-12-22' => 7],
            'SLRS-011' => ['2026-12-21' => 0.50],
            'SLRS-012' => ['2026-12-22' => 185, '2026-12-23' => 185],
            'SLRS-013' => ['2026-12-21' => 1],
            'SLRS-016' => ['2026-12-21' => 2, '2026-12-23' => 2],
            'SLRS-017' => ['2026-12-21' => 10],
            'SLRS-020' => ['2026-12-23' => 10],
            'SLRS-021' => ['2026-12-22' => 1, '2026-12-23' => 1],
            'SLRS-022' => ['2026-12-23' => 1],
            'SLRS-025' => ['2026-12-21' => 1],
            'SLRS-030' => ['2026-12-22' => 7],
            'SLRS-038' => ['2026-12-23' => 6],
            'SLRS-040' => ['2026-12-21' => 2, '2026-12-22' => 2, '2026-12-23' => 2],
            'SLRS-045' => ['2026-12-21' => 2, '2026-12-22' => 2],
            'SLRS-050' => ['2026-12-22' => 2],
            'SLRS-052' => ['2026-12-21' => 0.50],
            'SLRS-053' => ['2026-12-21' => 60, '2026-12-22' => 60],
            'SLRS-057' => ['2026-12-22' => 1],
            'SLRS-060' => ['2026-12-21' => 2, '2026-12-23' => 2],
            'SLRS-061' => ['2026-12-21' => 10],
            'SLRS-063' => ['2026-12-21' => 1, '2026-12-23' => 1],
        ];

        $unIssues = [
            '1101' => ['2026-12-22' => 5],
            '1129' => ['2026-12-21' => 150, '2026-12-22' => 200, '2026-12-23' => 400],
            '1154' => ['2026-12-23' => 4],
            '1157' => ['2026-12-21' => 5, '2026-12-22' => 5, '2026-12-23' => 3],
            '1180' => ['2026-12-23' => 40],
            '1202' => ['2026-12-21' => 1, '2026-12-23' => 3],
            '2100' => ['2026-12-21' => 2, '2026-12-22' => 2],
            '2101' => ['2026-12-21' => 2],
            '2125' => ['2026-12-22' => 30, '2026-12-23' => 30],
            '2138' => ['2026-12-22' => 1],
            '2148' => ['2026-12-23' => 10],
            '2155' => ['2026-12-23' => 20],
            '2170' => ['2026-12-21' => 2, '2026-12-22' => 1, '2026-12-23' => 1],
            '3101' => ['2026-12-21' => 1, '2026-12-22' => 1],
            '3107' => ['2026-12-22' => 3],
            '3113' => ['2026-12-21' => 0.50, '2026-12-22' => 0.50, '2026-12-23' => 0.50],
            '3115' => ['2026-12-21' => 0.50, '2026-12-22' => 0.50, '2026-12-23' => 0.50],
            '3130' => ['2026-12-21' => 5, '2026-12-22' => 2, '2026-12-23' => 2],
            '3149' => ['2026-12-23' => 5],
            '3153' => ['2026-12-21' => 2, '2026-12-22' => 1, '2026-12-23' => 10],
            '3156' => ['2026-12-21' => 2, '2026-12-23' => 2],
            '4104' => ['2026-12-21' => 4, '2026-12-22' => 3, '2026-12-23' => 5],
            '4114' => ['2026-12-22' => 5],
            '4116' => ['2026-12-21' => 14],
            '4125' => ['2026-12-21' => 4, '2026-12-22' => 5],
            '4131' => ['2026-12-22' => 12.68],
            '4150' => ['2026-12-21' => 7, '2026-12-22' => 7, '2026-12-23' => 2],
            '4152' => ['2026-12-21' => 3, '2026-12-22' => 3, '2026-12-23' => 2],
            '4210' => ['2026-12-21' => 12],
            '4222' => ['2026-12-21' => 5, '2026-12-23' => 3],
            '4233' => ['2026-12-21' => 3, '2026-12-22' => 3],
            '4235' => ['2026-12-21' => 1, '2026-12-22' => 1],
            '4242' => ['2026-12-22' => 3],
            '4249' => ['2026-12-21' => 5, '2026-12-22' => 5, '2026-12-23' => 5],
            '4250' => ['2026-12-22' => 3],
            '4258' => ['2026-12-21' => 1, '2026-12-22' => 1, '2026-12-23' => 1],
            '4262' => ['2026-12-21' => 4, '2026-12-23' => 5],
            '4263' => ['2026-12-21' => 5, '2026-12-23' => 4],
            '4274' => ['2026-12-21' => 7, '2026-12-22' => 7, '2026-12-23' => 7],
            '6108' => ['2026-12-21' => 30],
            '6118' => ['2026-12-23' => 3],
            '6128' => ['2026-12-23' => 45],
            '6132' => ['2026-12-22' => 30],
            '6240' => ['2026-12-23' => 50],
        ];

        DB::transaction(function () use ($slIssues, $unIssues, $noteSl, $noteUn) {
            if (!RationIssue::where('notes', $noteSl)->exists()) {
                foreach ($slIssues as $code => $dates) {
                    $item = RationItem::where('item_code', $code)->first();
                    if (!$item) continue;
                    foreach ($dates as $date => $qty) {
                        $qty = round((float) $qty, 2);
                        $quantityToIssue = $qty;
                        $batches = $item->batches()->where('remaining_quantity', '>', 0)->orderBy('created_at', 'asc')->get();
                        foreach ($batches as $batch) {
                            if ($quantityToIssue <= 0) break;
                            $remaining = (float) $batch->remaining_quantity;
                            if ($remaining <= $quantityToIssue) {
                                $quantityToIssue = round($quantityToIssue - $remaining, 2);
                                $batch->remaining_quantity = 0;
                                $batch->save();
                            } else {
                                $batch->remaining_quantity = round($remaining - $quantityToIssue, 2);
                                $batch->save();
                                $quantityToIssue = 0;
                            }
                        }
                        $item->stock_level = max(0, round((float) $item->stock_level - $qty, 2));
                        $item->save();

                        RationIssue::create([
                            'ration_item_id' => $item->id,
                            'quantity' => $qty,
                            'issued_date' => $date,
                            'notes' => $noteSl,
                        ]);
                    }
                }
            }

            if (!UnRationIssue::where('notes', $noteUn)->exists()) {
                foreach ($unIssues as $unNo => $dates) {
                    $item = UnRationItem::where('unrs_code', (string) $unNo)->first();
                    if (!$item) continue;
                    foreach ($dates as $date => $qty) {
                        $qty = round((float) $qty, 2);
                        $item->stock_level = max(0, round((float) $item->stock_level - $qty, 2));
                        $item->save();

                        UnRationIssue::create([
                            'un_ration_item_id' => $item->id,
                            'quantity' => $qty,
                            'issued_date' => $date,
                            'notes' => $noteUn,
                        ]);
                    }
                }
            }
        });
    }

    public function down(): void
    {
        //
    }
};
