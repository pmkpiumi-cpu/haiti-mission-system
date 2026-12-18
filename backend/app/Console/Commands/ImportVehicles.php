<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Vehicle;

class ImportVehicles extends Command
{
    protected $signature = 'vehicles:import';
    protected $description = 'Import missing vehicles from excel extraction';

    public function handle()
    {
        $json = file_get_contents(base_path('../scratch/extracted_vehicles.json'));
        $vehicles = json_decode($json, true);

        $added = [];
        foreach ($vehicles as $v) {
            $plate = $v['plate'];
            if (!$plate || $plate === 'ˉ') continue; // skip generators with no plate

            // In DB they might have 'WP ' prefix
            $exists = Vehicle::where('vehicle_number', $plate)->orWhere('vehicle_number', 'WP ' . $plate)->exists();

            if (!$exists) {
                Vehicle::create([
                    'vehicle_number' => $plate,
                    'type_of_body' => $v['description'],
                    'chassis_number' => $v['chassis'],
                    'engine_number' => $v['engine'],
                    'year_of_manufacture' => $v['year'],
                    'status' => 'In',
                    'current_mileage' => 0
                ]);
                $added[] = $plate;
            }
        }
        
        $this->info(json_encode($added));
    }
}
