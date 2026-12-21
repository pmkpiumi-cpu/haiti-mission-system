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
        $noteSl = 'Imported from SL Daily Issue Sheet (2026.12.15 - 2026.12.17)';
        $noteUn = 'Imported from UN Daily Issue Sheet (2026.12.15 - 2026.12.17)';

        $slIssues = [
            'SLRS-001' => ['2026-12-15' => 45, '2026-12-16' => 40, '2026-12-17' => 130],
            'SLRS-003' => ['2026-12-17' => 2.00],
            'SLRS-008' => ['2026-12-15' => 15, '2026-12-16' => 7, '2026-12-17' => 15],
            'SLRS-012' => ['2026-12-15' => 45],
            'SLRS-013' => ['2026-12-15' => 1],
            'SLRS-016' => ['2026-12-15' => 2, '2026-12-16' => 2, '2026-12-17' => 2],
            'SLRS-017' => ['2026-12-15' => 2.00, '2026-12-16' => 2.00, '2026-12-17' => 2.00],
            'SLRS-025' => ['2026-12-16' => 1.00],
            'SLRS-027' => ['2026-12-15' => 2, '2026-12-16' => 2],
            'SLRS-030' => ['2026-12-17' => 2.00],
            'SLRS-032' => ['2026-12-15' => 10, '2026-12-16' => 10, '2026-12-17' => 10],
            'SLRS-038' => ['2026-12-15' => 2],
            'SLRS-045' => ['2026-12-15' => 2.00, '2026-12-16' => 2.00, '2026-12-17' => 2.00],
            'SLRS-047' => ['2026-12-17' => 1.00],
            'SLRS-050' => ['2026-12-17' => 1.00],
            'SLRS-052' => ['2026-12-15' => 0.50],
            'SLRS-053' => ['2026-12-15' => 20.00, '2026-12-16' => 20.00, '2026-12-17' => 20.00],
            'SLRS-055' => ['2026-12-17' => 1],
            'SLRS-057' => ['2026-12-15' => 1.00],
            'SLRS-059' => ['2026-12-15' => 2.00],
            'SLRS-060' => ['2026-12-15' => 3.00, '2026-12-16' => 3.00, '2026-12-17' => 3.00],
            'SLRS-061' => ['2026-12-17' => 1.00],
            'SLRS-063' => ['2026-12-15' => 0.50],
            'SLRS-067' => ['2026-12-15' => 2.00],
        ];

        $unIssues = [
            '1101' => ['2026-12-15' => 1.00],
            '1116' => ['2026-12-17' => 3.00],
            '1128' => ['2026-12-16' => 5.00],
            '1129' => ['2026-12-15' => 100, '2026-12-16' => 100, '2026-12-17' => 275],
            '1132' => ['2026-12-16' => 10.00],
            '1154' => ['2026-12-15' => 2.00, '2026-12-17' => 3.00],
            '1156' => ['2026-12-16' => 5.00, '2026-12-17' => 2.00],
            '1162' => ['2026-12-17' => 8.00],
            '1180' => ['2026-12-17' => 7.00],
            '1187' => ['2026-12-16' => 7.00],
            '1191' => ['2026-12-15' => 7.00],
            '1203' => ['2026-12-15' => 1.50],
            '2100' => ['2026-12-15' => 1.00],
            '2101' => ['2026-12-16' => 0.95],
            '2125' => ['2026-12-15' => 10.00, '2026-12-16' => 10.00],
            '2136' => ['2026-12-15' => 1.00],
            '2148' => ['2026-12-17' => 10.00],
            '3101' => ['2026-12-17' => 2.00],
            '3117' => ['2026-12-17' => 2.00],
            '3130' => ['2026-12-15' => 2.00, '2026-12-16' => 2.00, '2026-12-17' => 2.00],
            '3147' => ['2026-12-16' => 1.00],
            '3149' => ['2026-12-16' => 1.00],
            '3156' => ['2026-12-15' => 2.00, '2026-12-17' => 2.00],
            '4114' => ['2026-12-16' => 7.00],
            '4124' => ['2026-12-15' => 9.00, '2026-12-16' => 9.00],
            '4125' => ['2026-12-15' => 1.00, '2026-12-16' => 7.00],
            '4150' => ['2026-12-17' => 4.00],
            '4152' => ['2026-12-17' => 4.00],
            '4156' => ['2026-12-17' => 4.00],
            '4163' => ['2026-12-16' => 2.00],
            '4168' => ['2026-12-16' => 0.30],
            '4222' => ['2026-12-16' => 2.00],
            '4233' => ['2026-12-17' => 11.00],
            '4235' => ['2026-12-17' => 5.00],
            '4249' => ['2026-12-15' => 5.00],
            '4250' => ['2026-12-15' => 3.00, '2026-12-16' => 3.00],
            '4258' => ['2026-12-15' => 7.00, '2026-12-16' => 10.00],
            '4262' => ['2026-12-17' => 2.00],
            '4263' => ['2026-12-17' => 3.00],
            '4267' => ['2026-12-15' => 4.00],
            '4274' => ['2026-12-15' => 2.00, '2026-12-16' => 4.00, '2026-12-17' => 3.00],
            '6118' => ['2026-12-16' => 1.00],
            '6191' => ['2026-12-15' => 7.00],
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
