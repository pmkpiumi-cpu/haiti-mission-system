<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\DutyLocation;
use App\Models\DutyRoster;
use App\Models\DutyLog;
use App\Models\Officer;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class DutyRosterController extends Controller
{
    // ==========================================
    // 1. LOCATIONS / POSTS
    // ==========================================

    public function locations(Request $request)
    {
        $query = DutyLocation::query();
        if ($request->has('active_only')) {
            $query->where('is_active', true);
        }
        if ($request->filled('category')) {
            $query->where('category', $request->category);
        }

        return response()->json($query->orderBy('order', 'asc')->orderBy('id', 'asc')->get());
    }

    public function storeLocation(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'code' => 'required|string|max:50|unique:duty_locations,code',
            'category' => 'required|in:guard_point,operation,convoy,drone,admin',
            'default_shift_hours' => 'nullable|integer|min:1|max:24',
            'required_rank_level' => 'nullable|string',
            'requires_weapon' => 'boolean',
            'requires_radio' => 'boolean',
            'location_description' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        $maxOrder = DutyLocation::max('order') ?? 0;
        $validated['order'] = $maxOrder + 1;

        $location = DutyLocation::create($validated);
        return response()->json([
            'message' => 'Duty post / guard location registered successfully.',
            'location' => $location
        ], 201);
    }

    public function updateLocation(Request $request, $id)
    {
        $location = DutyLocation::findOrFail($id);
        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'code' => 'sometimes|required|string|max:50|unique:duty_locations,code,' . $id,
            'category' => 'sometimes|required|in:guard_point,operation,convoy,drone,admin',
            'default_shift_hours' => 'nullable|integer|min:1|max:24',
            'required_rank_level' => 'nullable|string',
            'requires_weapon' => 'boolean',
            'requires_radio' => 'boolean',
            'location_description' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        $location->update($validated);
        return response()->json([
            'message' => 'Duty post updated successfully.',
            'location' => $location
        ]);
    }

    public function deleteLocation($id)
    {
        $location = DutyLocation::findOrFail($id);
        $location->update(['is_active' => false]);
        return response()->json(['message' => 'Duty post deactivated successfully.']);
    }

    // ==========================================
    // 2. DUTY ROSTER ASSIGNMENTS
    // ==========================================

    public function index(Request $request)
    {
        $date = $request->input('duty_date', Carbon::today()->toDateString());

        $query = DutyRoster::with(['location', 'officer', 'relievedBy'])
            ->where('duty_date', $date);

        if ($request->filled('category')) {
            $query->whereHas('location', function ($q) use ($request) {
                $q->where('category', $request->category);
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('officer_id')) {
            $query->where('officer_id', $request->officer_id);
        }

        $roster = $query->orderBy('start_time', 'asc')
            ->orderBy('duty_location_id', 'asc')
            ->get();

        return response()->json([
            'duty_date' => $date,
            'total_assigned' => $roster->count(),
            'on_duty_count' => $roster->where('status', 'on_duty')->count(),
            'scheduled_count' => $roster->where('status', 'scheduled')->count(),
            'completed_count' => $roster->whereIn('status', ['completed', 'relieved'])->count(),
            'roster' => $roster
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'duty_date' => 'required|date',
            'duty_location_id' => 'required|exists:duty_locations,id',
            'officer_id' => 'required|exists:officers,id',
            'shift_name' => 'required|string|max:100',
            'start_time' => 'required|string|max:10',
            'end_time' => 'required|string|max:10',
            'weapon_assigned' => 'nullable|string|max:100',
            'comms_callsign' => 'nullable|string|max:100',
            'operational_notes' => 'nullable|string',
            'status' => 'nullable|in:scheduled,on_duty,relieved,completed,replaced',
        ]);

        $officer = Officer::find($validated['officer_id']);
        if ($officer && $officer->on_leave) {
            return response()->json([
                'message' => "Warning: Officer {$officer->rank} {$officer->name} is currently marked as ON LEAVE. Re-assign or verify duty clearance.",
            ], 422);
        }

        // Conflict check: overlapping assignment
        $existing = DutyRoster::where('duty_date', $validated['duty_date'])
            ->where('officer_id', $validated['officer_id'])
            ->where('start_time', $validated['start_time'])
            ->first();

        if ($existing && !$request->boolean('force_override')) {
            return response()->json([
                'message' => "Conflict: Officer is already scheduled on duty ({$existing->shift_name}) at this time slot.",
                'conflict' => $existing
            ], 409);
        }

        $validated['created_by'] = $request->user() ? $request->user()->id : null;
        if (!isset($validated['status'])) {
            $validated['status'] = 'scheduled';
        }

        $roster = DutyRoster::create($validated);
        $roster->load(['location', 'officer']);

        return response()->json([
            'message' => 'Officer assigned to duty roster successfully.',
            'entry' => $roster
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $roster = DutyRoster::findOrFail($id);
        $validated = $request->validate([
            'duty_date' => 'sometimes|required|date',
            'duty_location_id' => 'sometimes|required|exists:duty_locations,id',
            'officer_id' => 'sometimes|required|exists:officers,id',
            'shift_name' => 'sometimes|required|string|max:100',
            'start_time' => 'sometimes|required|string|max:10',
            'end_time' => 'sometimes|required|string|max:10',
            'weapon_assigned' => 'nullable|string|max:100',
            'comms_callsign' => 'nullable|string|max:100',
            'operational_notes' => 'nullable|string',
            'status' => 'sometimes|required|in:scheduled,on_duty,relieved,completed,replaced',
            'relieved_by_officer_id' => 'nullable|exists:officers,id',
        ]);

        $roster->update($validated);
        $roster->load(['location', 'officer', 'relievedBy']);

        return response()->json([
            'message' => 'Duty roster entry updated successfully.',
            'entry' => $roster
        ]);
    }

    public function destroy($id)
    {
        $roster = DutyRoster::findOrFail($id);
        $roster->delete();
        return response()->json(['message' => 'Duty slot removed from roster.']);
    }

    // ==========================================
    // 3. LIVE GUARD ROOM MONITOR & TELEMETRY
    // ==========================================

    public function liveStatus()
    {
        $today = Carbon::today()->toDateString();
        $currentTime = Carbon::now()->format('H:i');

        $activeLocations = DutyLocation::where('is_active', true)
            ->orderBy('order', 'asc')
            ->get();

        $todayAssignments = DutyRoster::with(['officer', 'location', 'relievedBy'])
            ->where('duty_date', $today)
            ->get();

        $activeSentries = [];
        $unmannedPosts = [];

        foreach ($activeLocations as $loc) {
            // Find assignment currently on_duty or scheduled for right now
            $current = $todayAssignments->where('duty_location_id', $loc->id)
                ->first(function ($r) {
                    return $r->status === 'on_duty';
                });

            if (!$current) {
                // Check if any scheduled around current time
                $current = $todayAssignments->where('duty_location_id', $loc->id)
                    ->sortBy('start_time')
                    ->first();
            }

            if ($current && $current->officer) {
                $activeSentries[] = [
                    'location' => $loc,
                    'roster' => $current,
                    'officer' => $current->officer,
                    'status' => $current->status,
                    'shift' => $current->shift_name,
                    'start_time' => $current->start_time,
                    'end_time' => $current->end_time,
                    'weapon' => $current->weapon_assigned,
                    'callsign' => $current->comms_callsign,
                ];
            } else {
                $unmannedPosts[] = $loc;
            }
        }

        $totalLocations = $activeLocations->count();
        $mannedCount = count($activeSentries);
        $coveragePercent = $totalLocations > 0 ? round(($mannedCount / $totalLocations) * 100) : 0;

        return response()->json([
            'server_time' => Carbon::now()->toIso8601String(),
            'current_time_display' => Carbon::now()->format('H:i:s'),
            'duty_date' => $today,
            'total_guard_posts' => $totalLocations,
            'manned_posts' => $mannedCount,
            'unmanned_posts_count' => count($unmannedPosts),
            'coverage_percentage' => $coveragePercent,
            'active_sentries' => $activeSentries,
            'unmanned_posts' => $unmannedPosts,
        ]);
    }

    // ==========================================
    // 4. QUICK SENTRY RELIEF & ACTIONS
    // ==========================================

    public function quickSentryAction(Request $request, $id)
    {
        $roster = DutyRoster::with(['location', 'officer'])->findOrFail($id);
        $action = $request->input('action'); // 'mount', 'relieve', 'complete'

        if ($action === 'mount') {
            $roster->status = 'on_duty';
            $roster->mounted_at = Carbon::now();
            $roster->save();

            DutyLog::create([
                'duty_roster_id' => $roster->id,
                'log_time' => Carbon::now(),
                'log_type' => 'sentry_mounted',
                'location_name' => $roster->location->name,
                'description' => "Sentry {$roster->officer->rank} {$roster->officer->name} mounted at {$roster->location->name}.",
                'reported_by' => $request->user() ? $request->user()->name : 'Duty Officer',
                'created_by' => $request->user() ? $request->user()->id : null,
            ]);

            return response()->json(['message' => 'Sentry marked as MOUNTED (On Duty).', 'entry' => $roster]);
        }

        if ($action === 'relieve') {
            $relieverId = $request->input('relieved_by_officer_id');
            $reliever = $relieverId ? Officer::find($relieverId) : null;

            $roster->status = 'relieved';
            $roster->dismounted_at = Carbon::now();
            if ($relieverId) {
                $roster->relieved_by_officer_id = $relieverId;
            }
            $roster->save();

            DutyLog::create([
                'duty_roster_id' => $roster->id,
                'log_time' => Carbon::now(),
                'log_type' => 'sentry_relieved',
                'location_name' => $roster->location->name,
                'description' => "Sentry {$roster->officer->rank} {$roster->officer->name} relieved from {$roster->location->name}" . ($reliever ? " by {$reliever->rank} {$reliever->name}." : "."),
                'reported_by' => $request->user() ? $request->user()->name : 'Duty Officer',
                'created_by' => $request->user() ? $request->user()->id : null,
            ]);

            return response()->json(['message' => 'Sentry marked as RELIEVED.', 'entry' => $roster]);
        }

        if ($action === 'complete') {
            $roster->status = 'completed';
            $roster->dismounted_at = Carbon::now();
            $roster->save();

            return response()->json(['message' => 'Duty marked as COMPLETED.', 'entry' => $roster]);
        }

        return response()->json(['message' => 'Invalid action specified.'], 400);
    }

    // ==========================================
    // 5. AUTO-SCHEDULE TEMPLATE GENERATOR
    // ==========================================

    public function generateDailyTemplate(Request $request)
    {
        $targetDate = $request->input('duty_date', Carbon::today()->toDateString());
        
        // Advance Party troops in theater (or all active)
        $officers = Officer::where('contingent_party', 'Advance Party')
            ->where('on_leave', false)
            ->get();

        if ($officers->count() < 10) {
            $officers = Officer::where('on_leave', false)->take(45)->get();
        }

        if ($officers->isEmpty()) {
            return response()->json(['message' => 'No available officers found to populate roster.'], 422);
        }

        $mainLocations = DutyLocation::where('is_active', true)
            ->where('category', 'guard_point')
            ->orderBy('order', 'asc')
            ->get();

        $watches = [
            ['name' => '1st Watch', 'start' => '06:00', 'end' => '10:00'],
            ['name' => '2nd Watch', 'start' => '10:00', 'end' => '14:00'],
            ['name' => '3rd Watch', 'start' => '14:00', 'end' => '18:00'],
            ['name' => '4th Watch (First Night)', 'start' => '18:00', 'end' => '22:00'],
            ['name' => '5th Watch (Midnight)', 'start' => '22:00', 'end' => '02:00'],
            ['name' => '6th Watch (Dawn)', 'start' => '02:00', 'end' => '06:00'],
        ];

        $officerPool = $officers->shuffle();
        $officerIndex = 0;
        $createdCount = 0;

        DB::transaction(function () use ($targetDate, $mainLocations, $watches, $officerPool, &$officerIndex, &$createdCount, $request) {
            foreach ($mainLocations as $loc) {
                foreach ($watches as $w) {
                    $existing = DutyRoster::where('duty_date', $targetDate)
                        ->where('duty_location_id', $loc->id)
                        ->where('start_time', $w['start'])
                        ->first();

                    if (!$existing) {
                        $assignedOfficer = $officerPool[$officerIndex % $officerPool->count()];
                        $officerIndex++;

                        DutyRoster::create([
                            'duty_date' => $targetDate,
                            'duty_location_id' => $loc->id,
                            'officer_id' => $assignedOfficer->id,
                            'shift_name' => "{$w['name']} ({$w['start']} - {$w['end']})",
                            'start_time' => $w['start'],
                            'end_time' => $w['end'],
                            'status' => 'scheduled',
                            'weapon_assigned' => $loc->requires_weapon ? 'T-56 Type 2 Rifle' : null,
                            'comms_callsign' => "{$loc->code}-NET",
                            'operational_notes' => 'Generated via Haiti Camp Standard Defense Template',
                            'created_by' => $request->user() ? $request->user()->id : null,
                        ]);
                        $createdCount++;
                    }
                }
            }
        });

        return response()->json([
            'message' => "Standard Defense Template executed: {$createdCount} duty slots auto-scheduled for {$targetDate}.",
            'duty_date' => $targetDate,
            'slots_created' => $createdCount
        ]);
    }

    // ==========================================
    // 6. DO OCCURRENCE BOOK & NIGHT ROUNDS LOGS
    // ==========================================

    public function logs(Request $request)
    {
        $query = DutyLog::with(['roster.location', 'roster.officer', 'creator'])
            ->orderBy('log_time', 'desc');

        if ($request->filled('log_type')) {
            $query->where('log_type', $request->log_type);
        }

        if ($request->filled('date')) {
            $query->whereDate('log_time', $request->date);
        }

        $logs = $query->take(100)->get();
        return response()->json($logs);
    }

    public function storeLog(Request $request)
    {
        $validated = $request->validate([
            'log_type' => 'required|in:sentry_mounted,sentry_relieved,night_rounds_check,incident,drone_flight,convoy_movement,general_observation',
            'location_name' => 'nullable|string|max:255',
            'description' => 'required|string',
            'reported_by' => 'nullable|string|max:255',
            'duty_roster_id' => 'nullable|exists:duty_rosters,id',
            'log_time' => 'nullable|date',
        ]);

        if (!isset($validated['log_time'])) {
            $validated['log_time'] = Carbon::now();
        }
        $validated['created_by'] = $request->user() ? $request->user()->id : null;

        $log = DutyLog::create($validated);
        $log->load(['roster.location', 'roster.officer']);

        return response()->json([
            'message' => 'Occurrence log recorded in DO Logbook.',
            'log' => $log
        ], 201);
    }
}
