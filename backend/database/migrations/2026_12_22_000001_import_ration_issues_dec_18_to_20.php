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
        $noteSl = 'Imported from SL Daily Issue Sheet (2026.12.18 - 2026.12.20)';
        $noteUn = 'Imported from UN Daily Issue Sheet (2026.12.18 - 2026.12.20)';

        $slIssues = [
            'SLRS-001' => ['2026-12-18' => 50, '2026-12-19' => 50],
            'SLRS-008' => ['2026-12-18' => 15, '2026-12-19' => 10, '2026-12-20' => 5],
            'SLRS-009' => ['2026-12-19' => 5],
            'SLRS-011' => ['2026-12-19' => 0.5],
            'SLRS-012' => ['2026-12-18' => 50, '2026-12-19' => 10],
            'SLRS-013' => ['2026-12-19' => 1],
            'SLRS-016' => ['2026-12-18' => 2, '2026-12-19' => 2, '2026-12-20' => 2],
            'SLRS-017' => ['2026-12-18' => 16],
            'SLRS-020' => ['2026-12-20' => 10],
            'SLRS-021' => ['2026-12-19' => 2],
            'SLRS-022' => ['2026-12-19' => 1],
            'SLRS-031' => ['2026-12-19' => 5],
            'SLRS-032' => ['2026-12-18' => 16, '2026-12-19' => 16, '2026-12-20' => 16],
            'SLRS-034' => ['2026-12-20' => 1],
            'SLRS-040' => ['2026-12-18' => 1, '2026-12-19' => 1, '2026-12-20' => 1],
            'SLRS-045' => ['2026-12-18' => 2, '2026-12-20' => 2],
            'SLRS-053' => ['2026-12-18' => 7, '2026-12-19' => 7, '2026-12-20' => 18],
            'SLRS-055' => ['2026-12-19' => 1],
            'SLRS-060' => ['2026-12-18' => 3, '2026-12-19' => 3, '2026-12-20' => 3],
        ];

        $unIssues = [
            '1101' => ['2026-12-20' => 6],
            '1129' => ['2026-12-18' => 75, '2026-12-19' => 75, '2026-12-20' => 120],
            '1157' => ['2026-12-19' => 5],
            '2100' => ['2026-12-18' => 1],
            '2101' => ['2026-12-19' => 1],
            '2125' => ['2026-12-18' => 15],
            '2136' => ['2026-12-18' => 1],
            '2155' => ['2026-12-18' => 20],
            '2170' => ['2026-12-19' => 1],
            '3101' => ['2026-12-19' => 2],
            '3107' => ['2026-12-19' => 4],
            '3113' => ['2026-12-18' => 1],
            '3115' => ['2026-12-19' => 1],
            '3130' => ['2026-12-18' => 10],
            '3149' => ['2026-12-20' => 1],
            '3153' => ['2026-12-18' => 1],
            '3156' => ['2026-12-18' => 2, '2026-12-19' => 2, '2026-12-20' => 2],
            '4104' => ['2026-12-18' => 10],
            '4125' => ['2026-12-19' => 2, '2026-12-20' => 2],
            '4150' => ['2026-12-18' => 2, '2026-12-20' => 1],
            '4249' => ['2026-12-18' => 10, '2026-12-19' => 7, '2026-12-20' => 7],
            '4258' => ['2026-12-18' => 2, '2026-12-19' => 1],
            '4262' => ['2026-12-18' => 10],
            '4263' => ['2026-12-20' => 1],
            '6108' => ['2026-12-19' => 10],
            '6132' => ['2026-12-20' => 27],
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
