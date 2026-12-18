<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Vehicle;
use App\Models\Generator;

class MigrateGenerators extends Command
{
    protected $signature = 'generators:migrate';
    protected $description = 'Move generators from vehicles table to generators table';

    public function handle()
    {
        $generatorPlates = [
            "CMR-3742", "CMD-0686", "CMR-3743", "CMR-3715", "CMR-3714", 
            "DG201700011", "DG201700010", "DG201700009", "DG201700008"
        ];

        $vehicles = Vehicle::whereIn('vehicle_number', $generatorPlates)
            ->orWhereIn('vehicle_number', array_map(fn($p) => "WP " . $p, $generatorPlates))
            ->get();

        foreach ($vehicles as $v) {
            Generator::create([
                'serial_number' => $v->engine_number ?? $v->vehicle_number, // Usually engine number has the serial for generators
                'type' => $v->type_of_body ?? 'Generator',
                'status' => 'Operational',
                'total_running_hours' => 0,
                'next_service_hours' => 250,
                'container_number' => null,
            ]);
            $v->delete();
        }

        $this->info("Migrated {$vehicles->count()} generators.");
    }
}
