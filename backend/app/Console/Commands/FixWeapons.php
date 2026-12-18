<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use App\Models\Weapon;

class FixWeapons extends Command
{
    protected $signature = 'weapons:fix';
    protected $description = 'Fix wrongly categorized weapons';

    public function handle()
    {
        $jsonWeapons = file_get_contents(base_path('../scratch/extracted_weapons3.json'));
        $weaponsData = json_decode($jsonWeapons, true);

        $wCount = 0;
        foreach ($weaponsData as $w) {
            $existing = Weapon::where('serial_number', $w['serial_number'])->first();
            if ($existing) {
                // Update type and butt number just in case
                $existing->update([
                    'type' => $w['type'],
                    'butt_number' => $w['butt_number']
                ]);
            } else {
                Weapon::create([
                    'type' => $w['type'],
                    'butt_number' => $w['butt_number'],
                    'serial_number' => $w['serial_number'],
                    'category' => 'Weapon',
                    'stock' => 1,
                    'is_issued' => false
                ]);
            }
            $wCount++;
        }
        $this->info("Processed {$wCount} weapons.");
    }
}
