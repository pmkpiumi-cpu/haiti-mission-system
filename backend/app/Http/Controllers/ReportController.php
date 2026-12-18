<?php

namespace App\Http\Controllers;

use App\Models\Officer;
use App\Models\LeaveRequest;
use Illuminate\Http\Request;
use Carbon\Carbon;

class ReportController extends Controller
{
    public function alerts()
    {
        $expiringPassports = Officer::where('is_active', true)
            ->whereNotNull('passport_expiry')
            ->where('passport_expiry', '<=', Carbon::now()->addMonths(3))
            ->get();

        $pendingLeaves = LeaveRequest::with('officer')
            ->where('status', 'Pending')
            ->get();

        return response()->json([
            'expiring_passports' => $expiringPassports,
            'pending_leaves' => $pendingLeaves,
        ]);
    }

    public function exportNominalRoll(Request $request)
    {
        $format = $request->query('format', 'json');
        $officers = Officer::where('is_active', true)->get();

        if ($format === 'csv') {
            $csvHeader = [
                'ID', 'Service Number', 'Rank', 'Name', 
                'Blood Group', 'NIC', 'Date of Birth', 
                'Unit', 'Current Duty', 'Current Location',
                'Passport Expiry', 'Contact Number'
            ];
            $callback = function() use ($officers, $csvHeader) {
                $file = fopen('php://output', 'w');
                fputcsv($file, $csvHeader);
                foreach ($officers as $officer) {
                    fputcsv($file, [
                        $officer->id,
                        $officer->service_number,
                        $officer->rank,
                        $officer->name,
                        $officer->blood_group,
                        $officer->nic,
                        $officer->date_of_birth,
                        $officer->unit,
                        $officer->current_duty,
                        $officer->current_location,
                        $officer->passport_expiry,
                        $officer->whatsapp_number ?? $officer->emergency_contact
                    ]);
                }
                fclose($file);
            };

            return response()->stream($callback, 200, [
                'Content-Type' => 'text/csv',
                'Content-Disposition' => 'attachment; filename="nominal_roll.csv"',
            ]);
        }

        return response()->json($officers);
    }
}
