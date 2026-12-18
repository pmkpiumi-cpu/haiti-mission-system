<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use App\Models\Weapon;

class ImportWeapons extends Command
{
    protected $signature = 'weapons:import';
    protected $description = 'Import weapons from extracted JSON file';

    public function handle()
    {
        $json = file_get_contents(base_path('../scratch/extracted_weapons.json'));
        $weaponsData = json_decode($json, true);

        $count = 0;
        foreach ($weaponsData as $w) {
            // Check if weapon with this serial number already exists
            $existing = Weapon::where('serial_number', $w['serial_number'])->first();

            if (!$existing) {
                Weapon::create([
                    'type' => $w['type'],
                    'butt_number' => $w['butt_number'],
                    'serial_number' => $w['serial_number'],
                    'category' => 'Weapon',
                    'stock' => 1,
                    'is_issued' => false
                ]);
                $count++;
            }
        }

        $this->info("Imported {$count} weapons successfully.");
    }
}
