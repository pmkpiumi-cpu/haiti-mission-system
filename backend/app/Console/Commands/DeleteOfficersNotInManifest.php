<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Officer;
use App\Models\AuditLog;
use Illuminate\Support\Facades\DB;

class DeleteOfficersNotInManifest extends Command
{
    protected $signature = 'officers:cleanup';
    protected $description = 'Delete officers not in the manifest list';

    public function handle()
    {
        $json = file_get_contents(base_path('../scratch/passports_to_keep.json'));
        $passportsToKeep = json_decode($json, true);

        $officers = Officer::all();
        $deletedCount = 0;

        foreach ($officers as $officer) {
            $passportDetails = $officer->passport_details;
            // The accessor for passport_details automatically decrypts it, but we can verify
            // Actually, because we added the trait, we should just check the attribute.
            $p = strtoupper(trim($passportDetails));
            
            if (!$p || !in_array($p, $passportsToKeep)) {
                // Not in list, delete!
                // We should also delete related records. We can delete them directly using Eloquent.
                $officer->documents()->delete();
                $officer->medicalRecords()->delete();
                $officer->leaveRequests()->delete();
                DB::table('weapon_issues')->where('officer_id', $officer->id)->delete();
                
                // Delete from audit logs to avoid foreign key issues
                AuditLog::where('model_type', get_class($officer))->where('model_id', $officer->id)->delete();

                $officer->delete();
                $deletedCount++;
            }
        }

        $this->info("Deleted {$deletedCount} officers successfully.");
    }
}
