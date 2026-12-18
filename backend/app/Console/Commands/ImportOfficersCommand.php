<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ImportOfficersCommand extends Command
{
    protected $signature = 'import:officers {file}';
    protected $description = 'Import officers data from CSV file';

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
                    $data[] = array_combine($header, $row);
                }
            }
            fclose($handle);
        }

        $this->info("Importing " . count($data) . " records...");

        $count = 0;
        foreach ($data as $row) {
            // Helper function to format MM/DD/YYYY to YYYY-MM-DD
            $formatDate = function($dateStr) {
                if (empty(trim($dateStr))) return null;
                try {
                    return Carbon::createFromFormat('m/d/Y', trim($dateStr))->format('Y-m-d');
                } catch (\Exception $e) {
                    return null;
                }
            };

            $surname = $row['surname'] ?? null;
            $otherNames = $row['Other Name'] ?? null;
            $name = trim($surname . ' ' . $otherNames);
            if (empty($name)) {
                $name = 'Unknown';
            }

            $serviceNumber = $row['Police ID No'] ?? null;
            if (empty(trim($serviceNumber))) {
                $serviceNumber = null;
            }

            $nic = $row['NIC Number'] ?? null;
            if (empty(trim($nic))) {
                $nic = 'UNKNOWN-' . uniqid();
            }

            $rank = $row['Rank'] ?? null;
            if (empty(trim($rank))) {
                $rank = 'Unknown';
            }

            $updateData = [
                'surname' => $surname,
                'other_names' => $otherNames,
                'name' => $name,
                'rank' => $rank,
                'nic_issue_date' => $formatDate($row['NIC Issue Date'] ?? ''),
                'passport_details' => $row['pAssport Number'] ?? null,
                'passport_issue_date' => $formatDate($row['Passport isue Date'] ?? ''),
                'passport_expiry' => $formatDate($row['passport expairy date'] ?? ''),
                'date_of_birth' => $formatDate($row['Birthday'] ?? ''),
                'driving_license_no' => $row['Driving License No'] ?? null,
                'updated_at' => Carbon::now(),
            ];

            // Try to find by service_number first
            $existing = null;
            if ($serviceNumber) {
                $existing = DB::table('officers')->where('service_number', $serviceNumber)->first();
            }
            // If not found, try by NIC
            if (!$existing && $nic && !str_starts_with($nic, 'UNKNOWN-')) {
                $existing = DB::table('officers')->where('nic', $nic)->first();
            }

            if ($existing) {
                // update
                if ($serviceNumber && !$existing->service_number) {
                    $updateData['service_number'] = $serviceNumber;
                }
                if ($nic && !$existing->nic) {
                    $updateData['nic'] = $nic;
                }
                DB::table('officers')->where('id', $existing->id)->update($updateData);
            } else {
                // insert
                $updateData['service_number'] = $serviceNumber;
                $updateData['nic'] = $nic;
                $updateData['created_at'] = Carbon::now();
                DB::table('officers')->insert($updateData);
            }
            $count++;
        }

        $this->info("Successfully imported {$count} records into the officers table.");
    }
}
