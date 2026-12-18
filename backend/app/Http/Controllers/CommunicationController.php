<?php

namespace App\Http\Controllers;

use App\Models\CommunicationItem;
use App\Models\CommunicationIssue;
use App\Models\Officer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CommunicationController extends Controller
{
    /**
     * Get aggregate statistics for communication assets.
     */
    public function stats()
    {
        $total = CommunicationItem::count();
        $available = CommunicationItem::where('status', 'Available')->where('is_issued', false)->count();
        $issued = CommunicationItem::where('is_issued', true)->count();
        $maintenance = CommunicationItem::where('status', 'Under Maintenance')->count();
        $damaged = CommunicationItem::where('status', 'Damaged')->count();

        $vhfHandheld = CommunicationItem::where('category', 'VHF Handheld')->count();
        $vhfMobile = CommunicationItem::where('category', 'VHF Mobile Set')->count();
        $vhfBase = CommunicationItem::where('category', 'VHF Base Station')->count();
        $vhfManpack = CommunicationItem::where('category', 'VHF Man Pack')->count();
        $repeater = CommunicationItem::where('category', 'Repeater Station')->count();
        $hfRadio = CommunicationItem::where('category', 'HF Radio')->count();
        $searchLight = CommunicationItem::where('category', 'Search Light')->count();
        $uhfHandheld = CommunicationItem::where('category', 'UHF Handheld')->count();
        $uhfBase = CommunicationItem::where('category', 'UHF Base/Vehicle')->count();
        $other = CommunicationItem::whereNotIn('category', [
            'VHF Handheld', 'VHF Mobile Set', 'VHF Base Station', 'VHF Man Pack', 
            'Repeater Station', 'HF Radio', 'Search Light', 'UHF Handheld', 'UHF Base/Vehicle'
        ])->count();

        $activeIssues = CommunicationIssue::whereNull('returned_at')->count();
        $issuedToOfficer = CommunicationItem::where('is_issued', true)->where(function($q) {
            $q->where('recipient_type', 'officer')->orWhereNull('recipient_type');
        })->count();
        $issuedToArmy = CommunicationItem::where('is_issued', true)->where('recipient_type', 'army')->count();

        return response()->json([
            'total' => $total,
            'available' => $available,
            'issued' => $issued,
            'issued_to_officer' => $issuedToOfficer,
            'issued_to_army' => $issuedToArmy,
            'maintenance' => $maintenance,
            'damaged' => $damaged,
            'active_issues' => $activeIssues,
            'by_category' => [
                'vhf_handheld' => $vhfHandheld,
                'vhf_mobile' => $vhfMobile,
                'vhf_base' => $vhfBase,
                'vhf_manpack' => $vhfManpack,
                'repeater' => $repeater,
                'hf_radio' => $hfRadio,
                'search_light' => $searchLight,
                'uhf_handheld' => $uhfHandheld,
                'uhf_base' => $uhfBase,
                'other' => $other,
            ]
        ]);
    }

    /**
     * List all communication items with optional filters.
     */
    public function index(Request $request)
    {
        $query = CommunicationItem::with(['officer', 'activeIssue.officer', 'activeIssue.issuer']);

        if ($request->filled('category') && $request->category !== 'all') {
            $query->where('category', $request->category);
        }

        if ($request->filled('status') && $request->status !== 'all') {
            if ($request->status === 'issued') {
                $query->where('is_issued', true);
            } elseif ($request->status === 'available') {
                $query->where('is_issued', false)->where('status', 'Available');
            } else {
                $query->where('status', $request->status);
            }
        }

        if ($request->filled('recipient_type') && $request->recipient_type !== 'all') {
            $query->where('recipient_type', $request->recipient_type);
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('serial_number', 'like', "%{$search}%")
                  ->orWhere('brand_model', 'like', "%{$search}%")
                  ->orWhere('location', 'like', "%{$search}%")
                  ->orWhere('recipient_name', 'like', "%{$search}%")
                  ->orWhere('recipient_rank', 'like', "%{$search}%")
                  ->orWhere('recipient_phone', 'like', "%{$search}%")
                  ->orWhere('recipient_unit', 'like', "%{$search}%")
                  ->orWhere('recipient_regt_no', 'like', "%{$search}%")
                  ->orWhereHas('officer', function ($oq) use ($search) {
                      $oq->where('name', 'like', "%{$search}%")
                         ->orWhere('service_number', 'like', "%{$search}%");
                  });
            });
        }

        return response()->json($query->orderBy('created_at', 'desc')->get());
    }

    /**
     * Register a new communication item.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:191',
            'category' => 'required|string|max:191',
            'brand_model' => 'nullable|string|max:191',
            'serial_number' => 'required|string|max:191|unique:communication_items,serial_number',
            'frequency_band' => 'nullable|string|max:191',
            'power_source' => 'nullable|string|max:191',
            'accessories' => 'nullable|string',
            'location' => 'nullable|string|max:191',
            'condition' => 'nullable|string|in:Good,Fair,Faulty',
            'status' => 'nullable|string|in:Available,Issued,Under Maintenance,Damaged,Decommissioned',
            'notes' => 'nullable|string',
        ]);

        $validated['condition'] = $validated['condition'] ?? 'Good';
        $validated['status'] = $validated['status'] ?? 'Available';
        $validated['is_issued'] = false;

        $item = CommunicationItem::create($validated);

        return response()->json([
            'message' => 'Communication item registered successfully',
            'item' => $item
        ], 201);
    }

    /**
     * Get details of a single communication item with complete history.
     */
    public function show(string $id)
    {
        $item = CommunicationItem::with([
            'officer',
            'issues.officer',
            'issues.issuer',
            'issues.returnReceiver'
        ])->findOrFail($id);

        return response()->json($item);
    }

    /**
     * Update equipment details.
     */
    public function update(Request $request, string $id)
    {
        $item = CommunicationItem::findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:191',
            'category' => 'required|string|max:191',
            'brand_model' => 'nullable|string|max:191',
            'serial_number' => 'required|string|max:191|unique:communication_items,serial_number,' . $item->id,
            'frequency_band' => 'nullable|string|max:191',
            'power_source' => 'nullable|string|max:191',
            'accessories' => 'nullable|string',
            'location' => 'nullable|string|max:191',
            'condition' => 'nullable|string|in:Good,Fair,Faulty',
            'status' => 'nullable|string|in:Available,Issued,Under Maintenance,Damaged,Decommissioned',
            'notes' => 'nullable|string',
        ]);

        // If currently issued, do not allow changing status to Available directly without return
        if ($item->is_issued && isset($validated['status']) && $validated['status'] === 'Available') {
            unset($validated['status']);
        }

        $item->update($validated);

        return response()->json([
            'message' => 'Equipment details updated successfully',
            'item' => $item->load('officer')
        ]);
    }

    /**
     * Delete equipment.
     */
    public function destroy(string $id)
    {
        $item = CommunicationItem::findOrFail($id);

        if ($item->is_issued) {
            return response()->json(['message' => 'Cannot delete equipment that is currently issued. Please return it first.'], 400);
        }

        $item->delete();

        return response()->json(['message' => 'Equipment deleted successfully']);
    }

    /**
     * Issue communication item(s) to an officer or army personnel.
     * Supports single or multi-item batch issue to the same person.
     */
    public function issue(Request $request)
    {
        $validated = $request->validate([
            'communication_item_id' => 'nullable|exists:communication_items,id',
            'communication_item_ids' => 'nullable|array',
            'communication_item_ids.*' => 'exists:communication_items,id',
            'recipient_type' => 'nullable|string|in:officer,army',
            'officer_id' => 'nullable|exists:officers,id',
            'recipient_name' => 'nullable|string|max:191',
            'recipient_rank' => 'nullable|string|max:100',
            'recipient_phone' => 'nullable|string|max:100',
            'recipient_unit' => 'nullable|string|max:191',
            'recipient_regt_no' => 'nullable|string|max:100',
            'expected_return_at' => 'nullable|date',
            'duty_type' => 'nullable|string|max:191',
            'battery_serial' => 'nullable|string|max:191',
            'condition_on_issue' => 'nullable|string|max:191',
            'notes' => 'nullable|string',
        ]);

        // Gather all item IDs
        $itemIds = [];
        if (!empty($validated['communication_item_ids'])) {
            $itemIds = array_unique(array_filter($validated['communication_item_ids']));
        } elseif (!empty($validated['communication_item_id'])) {
            $itemIds = [$validated['communication_item_id']];
        }

        if (empty($itemIds)) {
            return response()->json(['message' => 'Please select at least one communication equipment set.'], 422);
        }

        $recipientType = $validated['recipient_type'] ?? 'officer';
        $officerId = null;
        $recipientName = null;
        $recipientRank = null;
        $recipientPhone = $validated['recipient_phone'] ?? null;
        $recipientUnit = $validated['recipient_unit'] ?? null;
        $recipientRegtNo = $validated['recipient_regt_no'] ?? null;

        if ($recipientType === 'officer') {
            if (empty($validated['officer_id'])) {
                return response()->json(['message' => 'Please select the receiving officer.'], 422);
            }
            $officer = Officer::findOrFail($validated['officer_id']);
            $officerId = $officer->id;
            $recipientName = $officer->name;
            $recipientRank = $officer->rank;
            $recipientRegtNo = $officer->service_number;
            $recipientPhone = $recipientPhone ?: ($officer->contact_number ?? null);
            $recipientUnit = $recipientUnit ?: 'Sri Lanka Contingent';
        } else {
            // Army recipient
            if (empty(trim($validated['recipient_name'] ?? ''))) {
                return response()->json(['message' => 'Please enter the Army Soldier Name.'], 422);
            }
            if (empty(trim($validated['recipient_rank'] ?? ''))) {
                return response()->json(['message' => 'Please enter the Soldier Rank.'], 422);
            }
            $recipientName = trim($validated['recipient_name']);
            $recipientRank = trim($validated['recipient_rank']);
            $recipientUnit = trim($validated['recipient_unit'] ?? '') ?: 'Sri Lanka Army';
        }

        // Validate all items before making changes
        $items = CommunicationItem::whereIn('id', $itemIds)->get();
        if ($items->count() !== count($itemIds)) {
            return response()->json(['message' => 'One or more selected equipment items could not be found.'], 404);
        }

        $alreadyIssued = $items->filter(fn($i) => $i->is_issued)->pluck('name', 'serial_number')->toArray();
        if (!empty($alreadyIssued)) {
            $serials = implode(', ', array_keys($alreadyIssued));
            return response()->json(['message' => "The following set(s) are already issued: {$serials}"], 400);
        }

        $unavailable = $items->filter(fn($i) => in_array($i->status, ['Damaged', 'Decommissioned', 'Under Maintenance']))->pluck('name', 'serial_number')->toArray();
        if (!empty($unavailable)) {
            $serials = implode(', ', array_keys($unavailable));
            return response()->json(['message' => "The following set(s) cannot be issued due to maintenance/damage status: {$serials}"], 400);
        }

        $batchCode = count($itemIds) > 1 ? 'BAT-' . strtoupper(dechex(time())) . '-' . rand(100, 999) : null;
        $createdIssues = [];

        $serverNow = now()->timezone(config('app.timezone', 'America/Port-au-Prince'));

        return DB::transaction(function () use (
            $items, $recipientType, $officerId, $recipientName, $recipientRank, 
            $recipientPhone, $recipientUnit, $recipientRegtNo, $batchCode, 
            $validated, $request, $serverNow, &$createdIssues
        ) {
            foreach ($items as $item) {
                $issue = CommunicationIssue::create([
                    'communication_item_id' => $item->id,
                    'officer_id' => $officerId,
                    'recipient_type' => $recipientType,
                    'recipient_name' => $recipientName,
                    'recipient_rank' => $recipientRank,
                    'recipient_phone' => $recipientPhone,
                    'recipient_unit' => $recipientUnit,
                    'recipient_regt_no' => $recipientRegtNo,
                    'batch_issue_code' => $batchCode,
                    'issued_by' => $request->user()->id ?? null,
                    'issued_at' => $serverNow,
                    'expected_return_at' => $validated['expected_return_at'] ?? null,
                    'duty_type' => $validated['duty_type'] ?? ($recipientType === 'army' ? 'Army Joint Ops' : 'Duty Assignment'),
                    'battery_serial' => $validated['battery_serial'] ?? null,
                    'condition_on_issue' => $validated['condition_on_issue'] ?? $item->condition ?? 'Good',
                    'notes' => $validated['notes'] ?? null,
                ]);

                $item->update([
                    'is_issued' => true,
                    'status' => 'Issued',
                    'officer_id' => $officerId,
                    'recipient_type' => $recipientType,
                    'recipient_name' => $recipientName,
                    'recipient_rank' => $recipientRank,
                    'recipient_phone' => $recipientPhone,
                    'recipient_unit' => $recipientUnit,
                    'recipient_regt_no' => $recipientRegtNo,
                ]);

                $createdIssues[] = $issue;
            }

            $count = count($createdIssues);
            $target = $recipientType === 'army' ? "Army Personnel ({$recipientRank} {$recipientName})" : "Officer ({$recipientName})";
            $msg = $count === 1 
                ? "Equipment set issued successfully to {$target}." 
                : "Successfully issued {$count} equipment sets in batch to {$target}.";

            return response()->json([
                'message' => $msg,
                'count' => $count,
                'batch_issue_code' => $batchCode,
                'issues' => $createdIssues
            ], 201);
        });
    }

    /**
     * Return issued equipment.
     */
    public function returnItem(Request $request, string $id)
    {
        $issue = CommunicationIssue::with('item')->findOrFail($id);

        if ($issue->returned_at !== null) {
            return response()->json(['message' => 'This issue record has already been marked as returned.'], 400);
        }

        $validated = $request->validate([
            'condition_on_return' => 'required|string|in:Good,Fair,Faulty,Damaged',
            'item_status' => 'nullable|string|in:Available,Under Maintenance,Damaged',
            'notes' => 'nullable|string',
        ]);

        return DB::transaction(function () use ($issue, $validated, $request) {
            $serverNow = now()->timezone(config('app.timezone', 'America/Port-au-Prince'));
            $issueNotes = $issue->notes;
            if (!empty($validated['notes'])) {
                $issueNotes = ($issueNotes ? $issueNotes . "\n" : '') . "Return note: " . $validated['notes'];
            }

            $issue->update([
                'returned_at' => $serverNow,
                'condition_on_return' => $validated['condition_on_return'],
                'return_received_by' => $request->user()->id ?? null,
                'notes' => $issueNotes,
            ]);

            $nextStatus = $validated['item_status'] ?? ($validated['condition_on_return'] === 'Damaged' ? 'Damaged' : ($validated['condition_on_return'] === 'Faulty' ? 'Under Maintenance' : 'Available'));

            $item = $issue->item;
            if ($item) {
                $item->update([
                    'is_issued' => false,
                    'officer_id' => null,
                    'recipient_type' => 'officer',
                    'recipient_name' => null,
                    'recipient_rank' => null,
                    'recipient_phone' => null,
                    'recipient_unit' => null,
                    'recipient_regt_no' => null,
                    'condition' => in_array($validated['condition_on_return'], ['Good', 'Fair']) ? $validated['condition_on_return'] : 'Faulty',
                    'status' => $nextStatus,
                ]);
            }

            return response()->json([
                'message' => 'Equipment returned successfully',
                'issue' => $issue->load(['item', 'officer', 'issuer', 'returnReceiver'])
            ]);
        });
    }

    /**
     * Batch return multiple issued items at once.
     */
    public function batchReturn(Request $request)
    {
        $validated = $request->validate([
            'issue_ids' => 'required|array|min:1',
            'issue_ids.*' => 'exists:communication_issues,id',
            'condition_on_return' => 'required|string|in:Good,Fair,Faulty,Damaged',
            'item_status' => 'nullable|string|in:Available,Under Maintenance,Damaged',
            'notes' => 'nullable|string',
        ]);

        $issues = CommunicationIssue::with('item')->whereIn('id', $validated['issue_ids'])->whereNull('returned_at')->get();

        if ($issues->isEmpty()) {
            return response()->json(['message' => 'No active unreturned issue records found for given IDs.'], 400);
        }

        return DB::transaction(function () use ($issues, $validated, $request) {
            $serverNow = now()->timezone(config('app.timezone', 'America/Port-au-Prince'));
            $nextStatus = $validated['item_status'] ?? ($validated['condition_on_return'] === 'Damaged' ? 'Damaged' : ($validated['condition_on_return'] === 'Faulty' ? 'Under Maintenance' : 'Available'));
            $condition = in_array($validated['condition_on_return'], ['Good', 'Fair']) ? $validated['condition_on_return'] : 'Faulty';

            foreach ($issues as $issue) {
                $issueNotes = $issue->notes;
                if (!empty($validated['notes'])) {
                    $issueNotes = ($issueNotes ? $issueNotes . "\n" : '') . "Batch return note: " . $validated['notes'];
                }

                $issue->update([
                    'returned_at' => $serverNow,
                    'condition_on_return' => $validated['condition_on_return'],
                    'return_received_by' => $request->user()->id ?? null,
                    'notes' => $issueNotes,
                ]);

                if ($issue->item) {
                    $issue->item->update([
                        'is_issued' => false,
                        'officer_id' => null,
                        'recipient_type' => 'officer',
                        'recipient_name' => null,
                        'recipient_rank' => null,
                        'recipient_phone' => null,
                        'recipient_unit' => null,
                        'recipient_regt_no' => null,
                        'condition' => $condition,
                        'status' => $nextStatus,
                    ]);
                }
            }

            return response()->json([
                'message' => "Successfully returned " . $issues->count() . " equipment set(s).",
                'returned_count' => $issues->count()
            ]);
        });
    }

    /**
     * Issue history ledger.
     */
    public function issues(Request $request)
    {
        $query = CommunicationIssue::with(['item', 'officer', 'issuer', 'returnReceiver']);

        if ($request->filled('type')) {
            if ($request->type === 'active') {
                $query->whereNull('returned_at');
            } elseif ($request->type === 'returned') {
                $query->whereNotNull('returned_at');
            }
        }

        if ($request->filled('recipient_type') && $request->recipient_type !== 'all') {
            $query->where('recipient_type', $request->recipient_type);
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('duty_type', 'like', "%{$search}%")
                  ->orWhere('battery_serial', 'like', "%{$search}%")
                  ->orWhere('recipient_name', 'like', "%{$search}%")
                  ->orWhere('recipient_rank', 'like', "%{$search}%")
                  ->orWhere('recipient_phone', 'like', "%{$search}%")
                  ->orWhere('recipient_unit', 'like', "%{$search}%")
                  ->orWhere('recipient_regt_no', 'like', "%{$search}%")
                  ->orWhere('batch_issue_code', 'like', "%{$search}%")
                  ->orWhereHas('officer', function ($oq) use ($search) {
                      $oq->where('name', 'like', "%{$search}%")
                         ->orWhere('service_number', 'like', "%{$search}%");
                  })
                  ->orWhereHas('item', function ($iq) use ($search) {
                      $iq->where('name', 'like', "%{$search}%")
                         ->orWhere('serial_number', 'like', "%{$search}%");
                  });
            });
        }

        return response()->json($query->orderBy('created_at', 'desc')->get());
    }

    /**
     * Bulk insert / update Communication & Tactical Equipment.
     */
    public function seedEquipment()
    {
        $inserted = 0;
        $updated = 0;

        // 1. VHF Mobile Radio (Hand Held) - Hytera PD 688 (140 units: 17D16A1821 to 17D16A1960)
        $vhfHandheldSerials = [];
        for ($i = 1821; $i <= 1960; $i++) {
            $vhfHandheldSerials[] = '17D16A' . $i;
        }

        foreach ($vhfHandheldSerials as $sn) {
            $item = CommunicationItem::updateOrCreate(
                ['serial_number' => $sn],
                [
                    'name' => 'VHF Mobile Radio (Hand Held)',
                    'category' => 'VHF Handheld',
                    'brand_model' => 'Hytera PD 688',
                    'frequency_band' => 'VHF 136-174 MHz Handheld',
                    'power_source' => 'Rechargeable Li-ion Battery Pack',
                    'accessories' => 'Antenna, Li-ion Battery Pack, Belt Clip, Desktop Charger Adapter',
                    'location' => 'Comm Room / Handheld Armory',
                    'condition' => 'Good',
                    'status' => 'Available',
                    'is_issued' => false,
                ]
            );
            $item->wasRecentlyCreated ? $inserted++ : $updated++;
        }

        // 2. VHF Base Station - Hytera MD 788G (10 units)
        $vhfBaseStationSerials = [
            'A0790', 'A0788', 'A0065', 'A0359', 'A0094',
            'A0787', 'A0785', 'A0786', 'A0093', 'A0091'
        ];

        foreach ($vhfBaseStationSerials as $sn) {
            $item = CommunicationItem::updateOrCreate(
                ['serial_number' => $sn],
                [
                    'name' => 'VHF Base Station',
                    'category' => 'VHF Base Station',
                    'brand_model' => 'Hytera MD 788G',
                    'frequency_band' => 'VHF 136-174 MHz Base Station',
                    'power_source' => 'Base Power Supply 13.8V DC',
                    'accessories' => 'Base Station Power Supply, Palm Microphone, External Base Antenna, Mounting Bracket',
                    'location' => 'Command Center / Base Radio Room',
                    'condition' => 'Good',
                    'status' => 'Available',
                    'is_issued' => false,
                ]
            );
            $item->wasRecentlyCreated ? $inserted++ : $updated++;
        }

        // 3. VHF Mobile Set - Hytera MD 788 (40 units)
        $vhfMobileSetSerials = [
            'A0089', 'A0358', 'A0783', 'A0784', 'A0791', 'A0789', 'A0781',
            'A0062', 'A0068', 'A0779', 'A0777', 'A0774', 'A0066', 'A0778',
            'A0072', 'A0341', 'A0350', 'A0670', 'A0792', 'A0775', 'A0773',
            'A0663', 'A0062-2', 'A0083', 'A0073', 'D0067', 'A0664', 'A0776',
            'A0352', 'A0662', 'D0064', 'A0782', 'A0672', 'A0348', 'A0086',
            'A0347', 'A0668', 'D0063', 'A0780', 'A0353'
        ];

        foreach ($vhfMobileSetSerials as $sn) {
            $item = CommunicationItem::updateOrCreate(
                ['serial_number' => $sn],
                [
                    'name' => 'VHF Mobile Set',
                    'category' => 'VHF Mobile Set',
                    'brand_model' => 'Hytera MD 788',
                    'frequency_band' => 'VHF 136-174 MHz Vehicle Mobile',
                    'power_source' => 'Vehicle 12V DC System',
                    'accessories' => 'Vehicle Palm Microphone, Mobile Mount Bracket, DC Power Cable, Vehicle Whip Antenna',
                    'location' => 'Vehicle Fleet / Comm Store',
                    'condition' => 'Good',
                    'status' => 'Available',
                    'is_issued' => false,
                    'notes' => $sn === 'A0062-2' ? 'Duplicate serial S/N: A0662/A0062 in original equipment sheet' : null,
                ]
            );
            $item->wasRecentlyCreated ? $inserted++ : $updated++;
        }

        // 4. VHF Repeaters - Hytera (3 units)
        $vhfRepeaterSerials = [
            '17D06A1675', '17D06A1676', '17D16A1677'
        ];

        foreach ($vhfRepeaterSerials as $sn) {
            $item = CommunicationItem::updateOrCreate(
                ['serial_number' => $sn],
                [
                    'name' => 'VHF Repeater',
                    'category' => 'Repeater Station',
                    'brand_model' => 'Hytera',
                    'frequency_band' => 'VHF Repeater Duplex (Tx/Rx)',
                    'power_source' => 'Continuous AC/DC Backed Power Supply with UPS',
                    'accessories' => 'Internal/External Duplexer, High-gain Mast Antenna, Power Supply, Grounding Kit',
                    'location' => 'Main Repeater Tower / Comm Hill Site',
                    'condition' => 'Good',
                    'status' => 'Available',
                    'is_issued' => false,
                ]
            );
            $item->wasRecentlyCreated ? $inserted++ : $updated++;
        }

        // 5. VHF Man pack - Hytera (16 units)
        $vhfManpackSerials = [
            '17D15A02332', '17D15A2343', '17D15A2336', '17D15A2340',
            '17D15A2337', '17D15A2335', '17D15A2334', '17D15A2342',
            '17D15A2341', '17D15A2331', '17D15A2346', '17D15A2345',
            '17D15A2344', '17D15A2333', '17D15A2339', '17D15A2338',
        ];

        foreach ($vhfManpackSerials as $sn) {
            $item = CommunicationItem::updateOrCreate(
                ['serial_number' => $sn],
                [
                    'name' => 'VHF Man pack',
                    'category' => 'VHF Man Pack',
                    'brand_model' => 'Hytera',
                    'frequency_band' => 'VHF 136-174 MHz',
                    'power_source' => 'Rechargeable Li-ion Battery Pack',
                    'accessories' => 'Tactical Antenna, Battery Pack, Charger, Carrying Holster',
                    'location' => 'Comm Room / Tactical Armory',
                    'condition' => 'Good',
                    'status' => 'Available',
                    'is_issued' => false,
                ]
            );
            $item->wasRecentlyCreated ? $inserted++ : $updated++;
        }

        // 6. HF Man Pack - Codan 2110 M (20 units)
        $hfManPackSerials = [
            'J540174Q0021', 'J540174Q0022', 'J540174Q0034', 'J540174Q0023',
            'J540174Q0027', 'J540174Q0016', 'J540174Q0030', 'J540174Q0019',
            'J540174Q0026', 'J540174Q0031', 'J540174Q0025', 'J540174Q0033',
            'J540174Q0018', 'J540174Q0017', 'J540174Q0029', 'J540174Q0015',
            'J540174Q0032', 'J540174Q0028', 'J540174Q0020', 'J540174Q0024',
        ];

        foreach ($hfManPackSerials as $sn) {
            $item = CommunicationItem::updateOrCreate(
                ['serial_number' => $sn],
                [
                    'name' => 'HF Man Pack',
                    'category' => 'HF Radio',
                    'brand_model' => 'Codan 2110 M',
                    'frequency_band' => 'HF 1.6-30 MHz Tactical',
                    'power_source' => 'Rechargeable 12V Tactical Battery Pack',
                    'accessories' => 'Tactical Backpack Frame, Whip Antenna, Military Handset, Battery Charger',
                    'location' => 'Comm Room / Tactical Armory',
                    'condition' => 'Good',
                    'status' => 'Available',
                    'is_issued' => false,
                ]
            );
            $item->wasRecentlyCreated ? $inserted++ : $updated++;
        }

        // 7. HF Base station - Codan 2310 (4 units)
        $hfBaseSerials = [
            'J240794D0006',
            'J240794D0007',
            'J240794D0008',
            'J240794D0009',
        ];

        foreach ($hfBaseSerials as $sn) {
            $item = CommunicationItem::updateOrCreate(
                ['serial_number' => $sn],
                [
                    'name' => 'HF Base station',
                    'category' => 'HF Radio',
                    'brand_model' => 'Codan 2310',
                    'frequency_band' => 'HF 1.6-30 MHz Base Station',
                    'power_source' => 'AC/DC Base Station Power Supply 13.8V',
                    'accessories' => 'Base Power Supply, Desk Microphone, External Speaker, Dipole Antenna',
                    'location' => 'Base Operations / Comm Center',
                    'condition' => 'Good',
                    'status' => 'Available',
                    'is_issued' => false,
                ]
            );
            $item->wasRecentlyCreated ? $inserted++ : $updated++;
        }

        // 8. Search Light (60 units) - Generated S/N: SL-001 to SL-060
        for ($i = 1; $i <= 60; $i++) {
            $sn = sprintf('SL-%03d', $i);
            $item = CommunicationItem::updateOrCreate(
                ['serial_number' => $sn],
                [
                    'name' => 'Search Light',
                    'category' => 'Search Light',
                    'brand_model' => 'High-Power Tactical Search Light',
                    'frequency_band' => 'N/A',
                    'power_source' => 'Heavy-Duty Rechargeable Battery',
                    'accessories' => 'Shoulder Strap, AC Charging Adapter, DC Vehicle Adapter',
                    'location' => 'Comm Room / Equipment Store',
                    'condition' => 'Good',
                    'status' => 'Available',
                    'is_issued' => false,
                ]
            );
            $item->wasRecentlyCreated ? $inserted++ : $updated++;
        }

        return response()->json([
            'message' => 'Communication & Tactical Equipment seeded successfully',
            'inserted' => $inserted,
            'updated' => $updated,
            'total_items' => CommunicationItem::count(),
            'breakdown' => [
                'vhf_handheld' => count($vhfHandheldSerials),
                'vhf_mobile_set' => count($vhfMobileSetSerials),
                'vhf_base_station' => count($vhfBaseStationSerials),
                'vhf_repeaters' => count($vhfRepeaterSerials),
                'vhf_manpack' => count($vhfManpackSerials),
                'hf_manpack' => count($hfManPackSerials),
                'hf_base' => count($hfBaseSerials),
                'search_light' => 60,
                'total_seeded' => count($vhfHandheldSerials) + count($vhfMobileSetSerials) + count($vhfBaseStationSerials) + count($vhfRepeaterSerials) + count($vhfManpackSerials) + count($hfManPackSerials) + count($hfBaseSerials) + 60,
            ]
        ]);
    }
}
