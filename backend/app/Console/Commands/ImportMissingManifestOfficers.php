<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Officer;
use Carbon\Carbon;
use Illuminate\Support\Str;

class ImportMissingManifestOfficers extends Command
{
    protected $signature = 'officers:import-missing';
    protected $description = 'Import missing officers from manifest JSON';

    public function handle()
    {
        $json = file_get_contents(base_path('../scratch/manifest_officers.json'));
        $manifestOfficers = json_decode($json, true);

        $existingOfficers = Officer::all();
        $existingPassports = [];

        // Build array of existing passports for fast lookup
        foreach ($existingOfficers as $officer) {
            $p = strtoupper(trim($officer->passport_details ?? ''));
            if ($p) {
                $existingPassports[] = $p;
            }
        }

        $addedCount = 0;

        foreach ($manifestOfficers as $mo) {
            $passportNo = strtoupper(trim($mo['passport_no']));

            if (!in_array($passportNo, $existingPassports)) {
                // Determine DOB formatting
                // Excel dates might come as numbers or string. Let's try to parse if it's a string,
                // or just store it as null if parsing fails.
                $dob = null;
                if (!empty(trim($mo['date_of_birth']))) {
                    try {
                        // Sometimes it's Y-m-d, sometimes d/m/Y. Let's use strtotime.
                        $time = strtotime($mo['date_of_birth']);
                        if ($time) {
                            $dob = date('Y-m-d', $time);
                        } else {
                            // If it was a number (Excel serial date)
                            if (is_numeric($mo['date_of_birth'])) {
                                $dob = \Carbon\Carbon::createFromTimestamp(($mo['date_of_birth'] - 25569) * 86400)->format('Y-m-d');
                            }
                        }
                    } catch (\Exception $e) {
                        // ignore
                    }
                }

                $name = trim($mo['surname'] . ' ' . $mo['other_names']);
                if (empty($name)) {
                    $name = 'Unknown ' . Str::random(5);
                }

                $officer = new Officer();
                $officer->surname = $mo['surname'];
                $officer->other_names = $mo['other_names'];
                $officer->name = $name;
                $officer->rank = !empty($mo['rank']) ? $mo['rank'] : 'Unknown';
                $officer->passport_details = $passportNo;
                $officer->date_of_birth = $dob;
                // Generate a dummy service number or NIC since they might be unique/required
                // The table has unique 'service_number'. So we must make sure it's unique.
                // Let's generate a temporary unique service number.
                $officer->service_number = 'TMP-' . $passportNo;
                $officer->save();

                $addedCount++;
                $existingPassports[] = $passportNo; // prevent duplicates
            }
        }

        $this->info("Successfully added {$addedCount} missing officers.");
    }
}
