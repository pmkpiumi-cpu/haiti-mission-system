<?php

namespace App\Http\Controllers;

use App\Models\Officer;
use App\Models\OfficerMovement;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OfficerController extends Controller
{
    /**
     * Display a listing of the resource with flexible filtering.
     */
    public function index(Request $request)
    {
        $query = Officer::query();
        
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('service_number', 'like', "%{$search}%")
                  ->orWhere('rg_number', 'like', "%{$search}%")
                  ->orWhere('gsf_id', 'like', "%{$search}%")
                  ->orWhere('rank', 'like', "%{$search}%")
                  ->orWhere('passport_details', 'like', "%{$search}%")
                  ->orWhere('current_location', 'like', "%{$search}%");
            });
        }

        if ($request->filled('contingent_party')) {
            $query->where('contingent_party', $request->contingent_party);
        }

        if ($request->filled('deployment_status')) {
            $query->where('deployment_status', $request->deployment_status);
        }

        if ($request->filled('current_location')) {
            $query->where('current_location', $request->current_location);
        }

        if ($request->filled('operational_stage')) {
            $query->where('operational_stage', $request->operational_stage);
        }

        if ($request->filled('unit')) {
            $query->where('unit', $request->unit);
        }

        if ($request->filled('rank')) {
            $query->where('rank', $request->rank);
        }

        return response()->json($query->with('movements')->orderBy('created_at', 'desc')->get());
    }

    /**
     * Get deployment situational statistics.
     */
    public function deploymentStats()
    {
        $total = Officer::count();
        $advanceCount = Officer::where('contingent_party', 'Advance Team')->count();
        $mainBodyCount = Officer::where('contingent_party', 'Main Body')->count();
        
        $arrivedCount = Officer::where('deployment_status', 'Arrived in Haiti')->count();
        $pendingCount = Officer::where('deployment_status', '!=', 'Arrived in Haiti')->count();

        // Location Breakdown
        $locations = [
            'Port-au-Prince' => Officer::where('current_location', 'Port-au-Prince')->count(),
            'Estrella UN HQ' => Officer::where('current_location', 'Estrella UN HQ')->count(),
            'Gonaïves' => Officer::where('current_location', 'Gonaïves')->count(),
            'Sri Lanka (Home Base)' => Officer::where(function($q) {
                $q->where('current_location', 'Sri Lanka (Home Base)')
                  ->orWhereNull('current_location')
                  ->orWhere('current_location', '');
            })->count(),
        ];

        // Stage Breakdown
        $stages = [
            'Induction Training' => Officer::where('operational_stage', 'Induction Training')->count(),
            'Base Operations' => Officer::where('operational_stage', 'Base Operations')->count(),
            'Forward Detachment' => Officer::where('operational_stage', 'Forward Detachment')->count(),
            'Awaiting Deployment' => Officer::where(function($q) {
                $q->where('operational_stage', 'Awaiting Deployment')
                  ->orWhereNull('operational_stage')
                  ->orWhere('operational_stage', '');
            })->count(),
        ];

        return response()->json([
            'total' => $total,
            'advance_team' => $advanceCount,
            'main_body' => $mainBodyCount,
            'arrived_in_haiti' => $arrivedCount,
            'pending_arrival' => $pendingCount,
            'locations' => $locations,
            'stages' => $stages,
        ]);
    }

    /**
     * Bulk update deployment attributes for selected officers.
     */
    public function batchDeployment(Request $request)
    {
        $validated = $request->validate([
            'officer_ids' => 'required|array|min:1',
            'officer_ids.*' => 'exists:officers,id',
            'contingent_party' => 'nullable|string|in:Advance Team,Main Body',
            'deployment_status' => 'nullable|string|in:Arrived in Haiti,Pending Arrival',
            'arrival_date' => 'nullable|date',
            'current_location' => 'nullable|string|max:100',
            'operational_stage' => 'nullable|string|max:100',
            'record_movement' => 'nullable|boolean',
            'movement_type' => 'nullable|string|max:100',
            'notes' => 'nullable|string',
        ]);

        $officerIds = $validated['officer_ids'];
        $recordMovement = $validated['record_movement'] ?? true;
        $now = now()->timezone(config('app.timezone', 'America/Port-au-Prince'))->toDateString();
        $date = $validated['arrival_date'] ?? $now;

        $updates = [];
        if (!empty($validated['contingent_party'])) {
            $updates['contingent_party'] = $validated['contingent_party'];
        }
        if (!empty($validated['deployment_status'])) {
            $updates['deployment_status'] = $validated['deployment_status'];
        }
        if (!empty($validated['arrival_date'])) {
            $updates['arrival_date'] = $validated['arrival_date'];
        }
        if (!empty($validated['current_location'])) {
            $updates['current_location'] = $validated['current_location'];
        }
        if (!empty($validated['operational_stage'])) {
            $updates['operational_stage'] = $validated['operational_stage'];
        }

        DB::transaction(function () use ($officerIds, $updates, $recordMovement, $validated, $date, $request) {
            $targetLocation = $validated['current_location'] ?? null;
            $stage = $validated['operational_stage'] ?? null;
            $type = $validated['movement_type'] ?? 'Deployment Update';
            $notes = $validated['notes'] ?? null;
            $userId = $request->user()->id ?? null;

            foreach ($officerIds as $id) {
                $officer = Officer::find($id);
                if (!$officer) continue;

                $oldLocation = $officer->current_location ?: 'Sri Lanka (Home Base)';

                // Record movement history if target location specified and different or if requested
                if ($recordMovement && $targetLocation && $targetLocation !== $oldLocation) {
                    OfficerMovement::create([
                        'officer_id' => $officer->id,
                        'from_location' => $oldLocation,
                        'to_location' => $targetLocation,
                        'movement_date' => $date,
                        'movement_type' => $type,
                        'operational_stage' => $stage ?: ($targetLocation === 'Port-au-Prince' ? 'Induction Training' : ($targetLocation === 'Gonaïves' ? 'Forward Detachment' : 'Base Operations')),
                        'notes' => $notes,
                        'recorded_by' => $userId,
                    ]);
                }

                $officer->update($updates);
            }
        });

        return response()->json([
            'message' => 'Successfully updated deployment status for ' . count($officerIds) . ' officer(s).',
            'count' => count($officerIds),
        ]);
    }

    /**
     * Record single officer location transfer with movement log.
     */
    public function relocate(Request $request, string $id)
    {
        $officer = Officer::findOrFail($id);

        $validated = $request->validate([
            'to_location' => 'required|string|max:100',
            'movement_date' => 'required|date',
            'movement_type' => 'nullable|string|max:100',
            'operational_stage' => 'nullable|string|max:100',
            'order_reference' => 'nullable|string|max:100',
            'notes' => 'nullable|string',
        ]);

        $fromLocation = $officer->current_location ?: 'Sri Lanka (Home Base)';

        DB::transaction(function () use ($officer, $validated, $fromLocation, $request) {
            OfficerMovement::create([
                'officer_id' => $officer->id,
                'from_location' => $fromLocation,
                'to_location' => $validated['to_location'],
                'movement_date' => $validated['movement_date'],
                'movement_type' => $validated['movement_type'] ?? 'Transfer',
                'operational_stage' => $validated['operational_stage'] ?? null,
                'order_reference' => $validated['order_reference'] ?? null,
                'notes' => $validated['notes'] ?? null,
                'recorded_by' => $request->user()->id ?? null,
            ]);

            $officer->update([
                'current_location' => $validated['to_location'],
                'operational_stage' => $validated['operational_stage'] ?? $officer->operational_stage,
                'deployment_status' => 'Arrived in Haiti',
            ]);
        });

        return response()->json([
            'message' => "Officer successfully transferred to {$validated['to_location']}.",
            'officer' => $officer->load('movements')
        ]);
    }

    /**
     * Get movements for single officer.
     */
    public function movements(string $id)
    {
        $officer = Officer::findOrFail($id);
        $movements = $officer->movements()->with('recorder')->get();
        return response()->json($movements);
    }

    /**
     * Get all movements across contingent.
     */
    public function allMovements(Request $request)
    {
        $query = OfficerMovement::with(['officer', 'recorder'])->orderBy('movement_date', 'desc')->orderBy('id', 'desc');

        if ($request->filled('location')) {
            $loc = $request->location;
            $query->where(function($q) use ($loc) {
                $q->where('from_location', $loc)->orWhere('to_location', $loc);
            });
        }

        if ($request->filled('officer_id')) {
            $query->where('officer_id', $request->officer_id);
        }

        return response()->json($query->paginate(30));
    }

    /**
     * Update an existing movement record (e.g. movement_date, notes, order_reference).
     */
    public function updateMovement(Request $request, string $id)
    {
        $movement = OfficerMovement::with('officer')->findOrFail($id);

        $validated = $request->validate([
            'movement_date' => 'required|date',
            'notes' => 'nullable|string',
            'order_reference' => 'nullable|string|max:100',
            'operational_stage' => 'nullable|string|max:100',
            'movement_type' => 'nullable|string|max:100',
        ]);

        $movement->update($validated);

        return response()->json([
            'message' => 'Movement record updated successfully.',
            'movement' => $movement
        ]);
    }

    /**
     * Batch update movement date for selected officers (e.g. Port-au-Prince to Estrella UN HQ in batches).
     */
    public function batchUpdateMovementDate(Request $request)
    {
        $validated = $request->validate([
            'officer_ids' => 'required|array',
            'officer_ids.*' => 'exists:officers,id',
            'from_location' => 'nullable|string',
            'to_location' => 'nullable|string',
            'movement_date' => 'required|date',
            'order_reference' => 'nullable|string|max:100',
            'notes' => 'nullable|string',
        ]);

        $fromLoc = $validated['from_location'] ?? 'Port-au-Prince';
        $toLoc = $validated['to_location'] ?? 'Estrella UN HQ';
        $date = $validated['movement_date'];

        $updatedCount = 0;
        foreach ($validated['officer_ids'] as $officerId) {
            $movement = OfficerMovement::where('officer_id', $officerId)
                ->where('to_location', $toLoc)
                ->latest('id')
                ->first();

            if ($movement) {
                $movement->movement_date = $date;
                if (!empty($validated['order_reference'])) {
                    $movement->order_reference = $validated['order_reference'];
                }
                if (!empty($validated['notes'])) {
                    $movement->notes = $validated['notes'];
                }
                $movement->save();
                $updatedCount++;
            } else {
                OfficerMovement::create([
                    'officer_id' => $officerId,
                    'from_location' => $fromLoc,
                    'to_location' => $toLoc,
                    'movement_date' => $date,
                    'movement_type' => 'Base HQ Deployment',
                    'operational_stage' => 'Base Operations',
                    'order_reference' => $validated['order_reference'] ?? 'HQ-EST-ESTAB/BATCH',
                    'notes' => $validated['notes'] ?? 'Batch deployment to Estrella UN HQ.',
                    'recorded_by' => $request->user()->id ?? null,
                ]);
                $updatedCount++;
            }
        }

        return response()->json([
            'message' => "Successfully updated Estrella UN HQ arrival date for {$updatedCount} officers.",
            'updated_count' => $updatedCount
        ]);
    }

    /**
     * Quick toggle / update contingent party (Advance Team vs Main Body) for a single officer.
     */
    public function quickPartyUpdate(Request $request, string $id)
    {
        $officer = Officer::findOrFail($id);

        $validated = $request->validate([
            'contingent_party' => 'required|string|in:Advance Team,Main Body',
            'current_location' => 'nullable|string|max:100',
        ]);

        $party = $validated['contingent_party'];
        $isAdvance = ($party === 'Advance Team');

        $updates = [
            'contingent_party' => $party,
            'deployment_status' => $isAdvance ? 'Arrived in Haiti' : 'Pending Arrival',
        ];

        if ($isAdvance) {
            if (!$officer->arrival_date) {
                $updates['arrival_date'] = '2026-09-15';
            }
            if (!$officer->current_location || $officer->current_location === 'Sri Lanka (Home Base)') {
                $updates['current_location'] = $validated['current_location'] ?? 'Estrella UN HQ';
                $updates['operational_stage'] = 'Base Operations';
            }
        } else {
            $updates['current_location'] = 'Sri Lanka (Home Base)';
            $updates['operational_stage'] = 'Awaiting Deployment';
        }

        $officer->update($updates);

        return response()->json([
            'message' => "Officer {$officer->name} marked as {$party}.",
            'officer' => $officer
        ]);
    }

    public function store(Request $request)
    {
        if ($request->has('nic') && $request->nic !== null) {
            $cleanNic = trim(str_replace(['=', '"', "'"], '', $request->nic));
            $request->merge(['nic' => $cleanNic === '' ? null : $cleanNic]);
        }

        $validated = $request->validate([
            'service_number' => 'nullable|string|unique:officers',
            'rg_number' => 'nullable|string|max:50',
            'gsf_id' => 'nullable|string|max:50',
            'rank' => 'required|string',
            'name' => 'required|string',
            'blood_group' => 'nullable|string',
            'passport_details' => 'nullable|string',
            'next_of_kin' => 'nullable|string',
            'emergency_contact' => 'nullable|string',
            'contingent_party' => 'nullable|string|in:Advance Team,Main Body',
            'deployment_status' => 'nullable|string|in:Arrived in Haiti,Pending Arrival',
            'arrival_date' => 'nullable|date',
            'current_location' => 'nullable|string|max:100',
            'current_duty' => 'nullable|string|max:100',
            'operational_stage' => 'nullable|string|max:100',
            'on_leave' => 'boolean',
            'nic' => ['nullable', 'string', 'regex:/^([0-9]{9}[vVxX]|[0-9]{12})$/'],
            'date_of_birth' => 'nullable|date',
            'birthplace' => 'nullable|string',
            'date_of_enlistment' => 'nullable|date',
            'unit' => 'nullable|string',
            'address' => 'nullable|string',
            'passport_expiry' => 'nullable|date',
            'whatsapp_number' => 'nullable|string',
        ]);

        $officer = Officer::create($validated);
        return response()->json(['message' => 'Officer created successfully', 'officer' => $officer], 201);
    }

    public function show(string $id)
    {
        $officer = Officer::with(['movements.recorder', 'documents', 'medicalRecords', 'leaveRequests'])->findOrFail($id);
        return response()->json($officer);
    }

    public function update(Request $request, string $id)
    {
        $officer = Officer::findOrFail($id);
        
        if ($request->has('nic') && $request->nic !== null) {
            $cleanNic = trim(str_replace(['=', '"', "'"], '', $request->nic));
            $request->merge(['nic' => $cleanNic === '' ? null : $cleanNic]);
        }

        $validated = $request->validate([
            'service_number' => 'nullable|string|unique:officers,service_number,'.$officer->id,
            'rg_number' => 'nullable|string|max:50',
            'gsf_id' => 'nullable|string|max:50',
            'rank' => 'required|string',
            'name' => 'required|string',
            'blood_group' => 'nullable|string',
            'passport_details' => 'nullable|string',
            'next_of_kin' => 'nullable|string',
            'emergency_contact' => 'nullable|string',
            'contingent_party' => 'nullable|string|in:Advance Team,Main Body',
            'deployment_status' => 'nullable|string|in:Arrived in Haiti,Pending Arrival',
            'arrival_date' => 'nullable|date',
            'current_location' => 'nullable|string|max:100',
            'current_duty' => 'nullable|string|max:100',
            'operational_stage' => 'nullable|string|max:100',
            'on_leave' => 'boolean',
            'nic' => ['nullable', 'string', 'regex:/^([0-9]{9}[vVxX]|[0-9]{12})$/'],
            'date_of_birth' => 'nullable|date',
            'birthplace' => 'nullable|string',
            'date_of_enlistment' => 'nullable|date',
            'unit' => 'nullable|string',
            'address' => 'nullable|string',
            'passport_expiry' => 'nullable|date',
            'whatsapp_number' => 'nullable|string',
        ]);

        $oldLocation = $officer->current_location;
        $newLocation = $validated['current_location'] ?? null;

        // If location changed via edit form, automatically log a movement
        if ($newLocation && $oldLocation && $newLocation !== $oldLocation) {
            OfficerMovement::create([
                'officer_id' => $officer->id,
                'from_location' => $oldLocation,
                'to_location' => $newLocation,
                'movement_date' => now()->toDateString(),
                'movement_type' => 'Profile Location Update',
                'operational_stage' => $validated['operational_stage'] ?? $officer->operational_stage,
                'recorded_by' => $request->user()->id ?? null,
            ]);
        }

        $officer->update($validated);
        return response()->json(['message' => 'Officer updated successfully', 'officer' => $officer]);
    }

    public function destroy(string $id)
    {
        $officer = Officer::findOrFail($id);
        $officer->delete();
        return response()->json(['message' => 'Officer deleted successfully']);
    }

    public function toggleStatus(string $id)
    {
        $officer = Officer::findOrFail($id);
        $officer->is_active = !$officer->is_active;
        $officer->save();

        $status = $officer->is_active ? 'activated' : 'deactivated';
        return response()->json([
            'message' => "Officer {$status} successfully",
            'officer' => $officer
        ]);
    }
}
