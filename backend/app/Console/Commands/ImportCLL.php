<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use App\Models\Weapon;

class ImportCLL extends Command
{
    protected $signature = 'cll:import';
    protected $description = 'Import weapons and ammo from CLL';

    public function handle()
    {
        // Import Weapons
        $jsonWeapons = file_get_contents(base_path('../scratch/extracted_weapons2.json'));
        $weaponsData = json_decode($jsonWeapons, true);

        $wCount = 0;
        foreach ($weaponsData as $w) {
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
                $wCount++;
            }
        }
        $this->info("Imported {$wCount} new weapons.");

        // Import Ammunition
        $jsonAmmo = file_get_contents(base_path('../scratch/extracted_ammo.json'));
        $ammoData = json_decode($jsonAmmo, true);

        $aCount = 0;
        foreach ($ammoData as $a) {
            $existing = Weapon::where('type', $a['type'])->where('category', 'Ammunition')->first();
            if ($existing) {
                $existing->update(['stock' => $a['stock']]);
                $aCount++;
            } else {
                Weapon::create([
                    'type' => $a['type'],
                    'category' => 'Ammunition',
                    'stock' => $a['stock'],
                    'is_issued' => false
                ]);
                $aCount++;
            }
        }
        $this->info("Imported/Updated {$aCount} ammunition types.");
    }
}
