<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class UpdateOfficerRanksCommand extends Command
{
    protected $signature = 'update:ranks {file}';
    protected $description = 'Update officer ranks from a CSV file';

    public function handle()
    {
        $file = $this->argument('file');

        if (!file_exists($file) || !is_readable($file)) {
            $this->error("CSV file not found or is not readable: {$file}");
            return;
        }

        $header = null;
        $data = [];
        if (($handle = fopen($file, 'r')) !== false) {
            while (($row = fgetcsv($handle, 1000, ',')) !== false) {
                if (!$header) {
                    $header = $row;
                } else {
                    $data[] = $row;
                }
            }
            fclose($handle);
        }

        $this->info("Processing " . count($data) . " records...");

        $updatedCount = 0;
        $notFoundCount = 0;

        foreach ($data as $row) {
            $rank = trim($row[1] ?? '');
            $serviceNumber = trim($row[2] ?? '');

            if (!empty($serviceNumber) && !empty($rank)) {
                $officer = DB::table('officers')->where('service_number', $serviceNumber)->first();

                if ($officer) {
                    DB::table('officers')
                        ->where('id', $officer->id)
                        ->update(['rank' => $rank, 'updated_at' => now()]);
                    $updatedCount++;
                } else {
                    $notFoundCount++;
                }
            }
        }

        $this->info("Successfully updated ranks for {$updatedCount} officers.");
        if ($notFoundCount > 0) {
            $this->warn("{$notFoundCount} officers from the CSV were not found in the database by Service Number.");
        }
    }
}
