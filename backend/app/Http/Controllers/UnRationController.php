<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\UnRationItem;
use App\Models\UnRationDelivery;
use App\Models\UnRationDeliveryItem;
use App\Models\UnRationIssue;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use ZipArchive;

class UnRationController extends Controller
{
    /**
     * Get executable script path in temp folder to avoid Windows ACL restrictions
     */
    private function getExecutableScript($scriptName)
    {
        $tempPath = sys_get_temp_dir() . DIRECTORY_SEPARATOR . $scriptName;
        $sourcePath = base_path('scripts/' . $scriptName);
        if (file_exists($sourcePath)) {
            $content = @file_get_contents($sourcePath);
            if ($content !== false && strlen($content) > 0) {
                @file_put_contents($tempPath, $content);
            }
        }
        if (file_exists($tempPath)) {
            return $tempPath;
        }
        return $sourcePath;
    }

    /**
     * List all UN Ration items with filters
     */
    public function index(Request $request)
    {
        $query = UnRationItem::query();

        if ($request->filled('category') && $request->category !== 'All') {
            $query->where('category', $request->category);
        }

        if ($request->filled('needed')) {
            if ($request->needed === '1' || $request->needed === 'true') {
                $query->where('is_needed', 1);
            } elseif ($request->needed === '0' || $request->needed === 'false') {
                $query->where('is_needed', 0);
            }
        }

        if ($request->filled('in_stock')) {
            if ($request->in_stock === '1') {
                $query->where('stock_level', '>', 0);
            }
        }

        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                  ->orWhere('unrs_code', 'like', "%{$s}%")
                  ->orWhere('subs_unrs', 'like', "%{$s}%");
            });
        }

        $items = $query->orderByRaw('CAST(unrs_code AS UNSIGNED) ASC, unrs_code ASC')->get();

        // Summary stats
        $totalItems = UnRationItem::count();
        $inStockCount = UnRationItem::where('stock_level', '>', 0)->count();
        $notNeededCount = UnRationItem::where('is_needed', 0)->count();
        $totalStockQty = UnRationItem::sum('stock_level');

        return response()->json([
            'items' => $items,
            'stats' => [
                'total_items' => $totalItems,
                'in_stock_count' => $inStockCount,
                'not_needed_count' => $notNeededCount,
                'total_stock_qty' => round((float)$totalStockQty, 2)
            ]
        ]);
    }

    /**
     * Store new UN Ration item
     */
    public function store(Request $request)
    {
        $request->validate([
            'unrs_code' => 'required|string',
            'subs_unrs' => 'nullable|string',
            'name' => 'required|string',
            'category' => 'required|string',
            'unit' => 'required|string',
            'stock_level' => 'nullable|numeric|min:0',
            'packing_size' => 'nullable|string',
            'is_needed' => 'nullable|boolean'
        ]);

        $item = UnRationItem::create([
            'unrs_code' => $request->unrs_code,
            'subs_unrs' => $request->subs_unrs ?: null,
            'name' => $request->name,
            'category' => $request->category,
            'unit' => $request->unit,
            'packing_size' => $request->packing_size ?? "1{$request->unit}",
            'stock_level' => round((float)($request->stock_level ?? 0), 2),
            'is_needed' => $request->is_needed ?? true,
            'description' => $request->description
        ]);

        return response()->json(['message' => 'UN Ration item created successfully', 'item' => $item], 201);
    }

    /**
     * Update UN Ration item
     */
    public function update(Request $request, $id)
    {
        $item = UnRationItem::findOrFail($id);

        if ($request->has('action') && $request->action === 'restock') {
            $request->validate(['amount' => 'required|numeric|min:0.01']);
            $amount = round((float)$request->amount, 2);
            $item->stock_level = round((float)$item->stock_level + $amount, 2);
            $item->save();
            return response()->json(['message' => 'UN item restocked successfully', 'item' => $item]);
        }

        $item->update($request->only(['unrs_code', 'subs_unrs', 'name', 'category', 'unit', 'packing_size', 'stock_level', 'is_needed', 'description']));
        return response()->json(['message' => 'UN Ration item updated successfully', 'item' => $item]);
    }

    /**
     * Toggle item needed status
     */
    public function toggleNeeded($id)
    {
        $item = UnRationItem::findOrFail($id);
        $item->is_needed = !$item->is_needed;
        $item->save();
        return response()->json([
            'message' => 'Status updated: ' . ($item->is_needed ? 'Needed' : 'Not Needed'),
            'item' => $item
        ]);
    }

    /**
     * Issue UN Ration item to kitchen
     */
    public function issue(Request $request, $id)
    {
        $request->validate([
            'quantity' => 'required|numeric|min:0.01',
            'issued_date' => 'required|date',
            'notes' => 'nullable|string'
        ]);

        $item = UnRationItem::findOrFail($id);
        $qty = round((float)$request->quantity, 2);

        if ((float)$item->stock_level < $qty) {
            return response()->json(['message' => 'Insufficient stock for this UN item'], 422);
        }

        DB::transaction(function () use ($item, $qty, $request) {
            $item->stock_level = max(0, round((float)$item->stock_level - $qty, 2));
            $item->save();

            UnRationIssue::create([
                'un_ration_item_id' => $item->id,
                'quantity' => $qty,
                'issued_date' => $request->issued_date,
                'notes' => $request->notes
            ]);
        });

        return response()->json(['message' => 'UN Rations issued successfully', 'item' => $item]);
    }

    /**
     * Delete UN Ration item
     */
    public function destroy($id)
    {
        $item = UnRationItem::findOrFail($id);
        $item->issues()->delete();
        $item->delete();
        return response()->json(['message' => 'UN item deleted successfully']);
    }

    /**
     * Deliveries List with Search & Filtering
     */
    public function deliveries(Request $request)
    {
        $query = UnRationDelivery::with('items')->orderBy('delivery_date', 'desc');

        if ($request->filled('search')) {
            $s = trim($request->search);
            $query->where(function($q) use ($s) {
                $q->where('delivery_note_no', 'like', "%{$s}%")
                  ->orWhere('order_no', 'like', "%{$s}%")
                  ->orWhere('sales_order_no', 'like', "%{$s}%")
                  ->orWhere('contract_no', 'like', "%{$s}%")
                  ->orWhere('unit_name', 'like', "%{$s}%")
                  ->orWhere('delivery_location', 'like', "%{$s}%")
                  ->orWhere('meal_period', 'like', "%{$s}%")
                  ->orWhere('meal_week', 'like', "%{$s}%")
                  ->orWhere('pdf_filename', 'like', "%{$s}%");
            });
        }

        if ($request->filled('status') && $request->status !== 'All') {
            $query->where('status', $request->status);
        }

        return response()->json($query->get());
    }

    /**
     * Delete a Delivery Note, revert its stock, and remove all associated data
     */
    public function destroyDelivery($id)
    {
        DB::beginTransaction();
        try {
            $delivery = UnRationDelivery::with('items')->find($id);
            if (!$delivery) {
                return response()->json(['message' => 'Delivery Note not found'], 404);
            }

            $delivNoteNo = $delivery->delivery_note_no;
            $itemsReverted = 0;
            $totalStockReverted = 0;

            // Revert stock added by this delivery note
            if ($delivery->status === 'Received') {
                foreach ($delivery->items as $dItem) {
                    $it = UnRationItem::find($dItem->un_ration_item_id);
                    if (!$it) {
                        $it = UnRationItem::where('unrs_code', $dItem->unrs_code)->first();
                    }
                    if ($it) {
                        $qty = (float)$dItem->qty_received;
                        $it->stock_level = max(0, round((float)$it->stock_level - $qty, 2));
                        $it->save();
                        $totalStockReverted += $qty;
                        $itemsReverted++;
                    }
                }
            }

            // Delete delivery items
            $delivery->items()->delete();

            // Delete delivery record
            $delivery->delete();

            DB::commit();

            return response()->json([
                'message' => "Delivery Note {$delivNoteNo} successfully deleted. Reverted {$totalStockReverted} units across {$itemsReverted} items.",
                'delivery_note_no' => $delivNoteNo,
                'items_reverted' => $itemsReverted,
                'total_stock_reverted' => round($totalStockReverted, 2)
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to delete delivery: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Confirm Receiving a Delivery Note
     */
    public function receiveDelivery(Request $request, $id)
    {
        $delivery = UnRationDelivery::with('items')->findOrFail($id);

        DB::transaction(function () use ($delivery) {
            foreach ($delivery->items as $dItem) {
                $qtyRec = $dItem->qty_received > 0 ? $dItem->qty_received : $dItem->qty_sent;
                $dItem->qty_received = $qtyRec;
                $dItem->save();

                // Update un_ration_items stock
                $item = UnRationItem::find($dItem->un_ration_item_id);
                if (!$item) {
                    $query = UnRationItem::where('unrs_code', $dItem->unrs_code);
                    if ($dItem->subs_unrs) {
                        $query->where('subs_unrs', $dItem->subs_unrs);
                    } else {
                        $query->where(function($q) { $q->whereNull('subs_unrs')->orWhere('subs_unrs', ''); });
                    }
                    $item = $query->first();
                }
                if ($item) {
                    $item->stock_level = round((float)$item->stock_level + $qtyRec, 2);
                    $item->save();
                }
            }

            $delivery->status = 'Received';
            $delivery->save();
        });

        return response()->json(['message' => 'Delivery marked as received and stock updated', 'delivery' => $delivery->fresh(['items'])]);
    }

    /**
     * Upload and parse UN Delivery Note PDF
     */
    public function uploadDeliveryPdf(Request $request)
    {
        $request->validate([
            'pdf' => 'required|file|mimes:pdf|max:20480',
        ]);

        $file = $request->file('pdf');
        $uploadDir = storage_path('app/un_deliveries');
        if (!file_exists($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $filename = 'delivery_' . time() . '_' . preg_replace('/[^a-zA-Z0-9_\.-]/', '_', $file->getClientOriginalName());
        $fullPath = $uploadDir . '/' . $filename;
        $file->move($uploadDir, $filename);

        $pythonBin = 'C:\\Users\\msi\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';
        if (!file_exists($pythonBin)) {
            $pythonBin = 'python';
        }

        $scriptPath = $this->getExecutableScript('parse_un_delivery.py');

        // Execute python parser
        $cmd = escapeshellarg($pythonBin) . ' ' . escapeshellarg($scriptPath) . ' ' . escapeshellarg($fullPath);
        $output = shell_exec($cmd);

        if (!$output) {
            return response()->json(['message' => 'Failed to execute PDF parser script'], 500);
        }

        $data = json_decode($output, true);
        if (!$data || isset($data['error'])) {
            return response()->json([
                'message' => 'PDF parsing error: ' . ($data['error'] ?? 'Invalid output'),
                'raw_output' => $output
            ], 422);
        }

        if (empty($data['items'])) {
            return response()->json(['message' => 'No line items could be extracted from this PDF'], 422);
        }

        // Format delivery date
        $delivDate = date('Y-m-d');
        if (!empty($data['delivery_date'])) {
            $parsedDate = strtotime($data['delivery_date']);
            if ($parsedDate !== false) {
                $delivDate = date('Y-m-d', $parsedDate);
            }
        }

        $deliveryNoteNo = $data['delivery_note_no'] ?: ('DEL-' . date('Ymd-His'));

        $totalStockAdded = 0;
        $itemsImported = 0;

        DB::beginTransaction();
        try {
            // Check if delivery note already exists
            $existing = UnRationDelivery::where('delivery_note_no', $deliveryNoteNo)->first();
            if ($existing) {
                // If existing delivery was already received, revert previous stock first
                if ($existing->status === 'Received') {
                    foreach ($existing->items as $prevItem) {
                        $it = UnRationItem::find($prevItem->un_ration_item_id);
                        if (!$it) {
                            $query = UnRationItem::where('unrs_code', $prevItem->unrs_code);
                            if ($prevItem->subs_unrs) {
                                $query->where('subs_unrs', $prevItem->subs_unrs);
                            } else {
                                $query->where(function($q) { $q->whereNull('subs_unrs')->orWhere('subs_unrs', ''); });
                            }
                            $it = $query->first();
                        }
                        if ($it) {
                            $it->stock_level = max(0, round((float)$it->stock_level - (float)$prevItem->qty_received, 2));
                            $it->save();
                        }
                    }
                }
                // Delete previous delivery items
                $existing->items()->delete();
                $delivery = $existing;
            } else {
                $delivery = new UnRationDelivery();
            }

            $delivery->delivery_note_no = $deliveryNoteNo;
            $delivery->unit_name = $data['unit_name'] ?? 'Swat Police Unit';
            $delivery->delivery_location = $data['delivery_location'] ?? '3510 [GON LKASWT01]';
            $delivery->order_no = $data['order_no'] ?: '4500183660';
            $delivery->sales_order_no = $data['sales_order_no'] ?: ($data['order_no'] ?: '4500183660');
            $delivery->service_request_no = $data['service_request_no'] ?? null;
            $delivery->contract_no = $data['contract_no'] ?: 'PD/C0045/26';
            $delivery->delivery_date = $delivDate;
            $delivery->meal_period = $data['meal_period'] ?: '6';
            $delivery->meal_week = $data['meal_week'] ?? null;
            $delivery->feeding_strength = (int)($data['feeding_strength'] ?: 90);
            $delivery->mode_of_delivery = $data['mode_of_delivery'] ?: 'Water';
            $delivery->status = 'Received';
            $delivery->notes = 'Imported via PDF: ' . $file->getClientOriginalName();
            $delivery->pdf_filename = $file->getClientOriginalName();
            $delivery->total_items_count = count($data['items']);
            $delivery->total_qty_received = array_sum(array_column($data['items'], 'qty_received'));
            $delivery->save();

            // Map each parsed item by its primary delivered UNRS code & left-hand description
            foreach ($data['items'] as $itemData) {
                $contractedCode = trim($itemData['unrs_code']);
                $subs = !empty($itemData['subs_unrs']) ? trim($itemData['subs_unrs']) : null;
                $actualCode = $contractedCode !== '' ? $contractedCode : ($subs ?? '');
                $qtyRec = (float)$itemData['qty_received'];
                $desc = trim($itemData['item_description']);
                $sec = trim($itemData['section']) ?: 'Ambient';
                $uom = trim($itemData['uom']) ?: 'KG';

                // Extract primary commodity name (left side before substitution parentheses)
                $actualName = $desc;
                if ($subs && str_contains($desc, '(')) {
                    $firstParen = strpos($desc, '(');
                    if ($firstParen !== false && $firstParen > 0) {
                        $actualName = trim(substr($desc, 0, $firstParen));
                    }
                }

                // Sanitize UOM from PDF
                if (preg_match('/[0-9]/', $uom) || empty($uom)) {
                    $uom = ($actualCode === '1129') ? 'EA' : 'KG';
                }

                // Find or create in un_ration_items purely by its true UNRS code (with name fallback ONLY when OCR missed the UNRS code)
                $rationItem = $actualCode ? UnRationItem::where('unrs_code', $actualCode)->first() : null;
                if (!$rationItem && empty($actualCode) && $actualName) {
                    $cleanName = trim(preg_replace('/\s*\([^)]*\)\s*/', ' ', $actualName));
                    $rationItem = UnRationItem::whereRaw('LOWER(name) = ?', [strtolower($actualName)])
                        ->orWhereRaw('LOWER(name) LIKE ?', ['%' . strtolower($cleanName) . '%'])
                        ->first();
                    if ($rationItem && !$actualCode) {
                        $actualCode = $rationItem->unrs_code;
                        if (!$contractedCode) $contractedCode = $rationItem->unrs_code;
                    }
                }

                if (!$rationItem) {
                    $rationItem = UnRationItem::create([
                        'unrs_code' => $actualCode ?: ('AUTO-' . time() . '-' . $itemsImported),
                        'subs_unrs' => $subs,
                        'name' => $actualName,
                        'category' => $sec,
                        'unit' => $uom,
                        'packing_size' => $itemData['packing_size'] ?: '1KG',
                        'stock_level' => 0.00,
                        'is_needed' => 1
                    ]);
                } else {
                    if (empty($rationItem->unit)) {
                        $rationItem->unit = $uom;
                    }
                    if ($subs) {
                        $existingSubs = array_filter(array_map('trim', explode(',', (string)$rationItem->subs_unrs)));
                        if (!in_array($subs, $existingSubs, true)) {
                            $existingSubs[] = $subs;
                            $rationItem->subs_unrs = implode(', ', $existingSubs);
                        }
                    }
                }

                // Ensure the original/substituted UNRS catalog item (e.g. 1216 Pork leg) also exists at 0 stock for cross-reference search
                if ($subs && $subs !== $actualCode && !UnRationItem::where('unrs_code', $subs)->exists()) {
                    $subName = null;
                    if (str_contains($desc, '(')) {
                        $firstParen = strpos($desc, '(');
                        $lastParen = strrpos($desc, ')');
                        if ($firstParen !== false && $lastParen !== false && $lastParen > $firstParen) {
                            $subName = trim(substr($desc, $firstParen + 1, $lastParen - $firstParen - 1));
                        }
                    }
                    UnRationItem::create([
                        'unrs_code' => $subs,
                        'subs_unrs' => null,
                        'name' => $subName ?: ($desc . ' [' . $subs . ']'),
                        'category' => $sec,
                        'unit' => $uom,
                        'packing_size' => $itemData['packing_size'] ?: '1KG',
                        'stock_level' => 0.00,
                        'is_needed' => 1
                    ]);
                }

                // Add to stock_level
                $rationItem->stock_level = round((float)$rationItem->stock_level + $qtyRec, 2);
                $rationItem->is_needed = 1;
                $rationItem->save();

                // Create Delivery Item (preserving audit contracted/sub codes)
                UnRationDeliveryItem::create([
                    'un_ration_delivery_id' => $delivery->id,
                    'un_ration_item_id' => $rationItem->id,
                    'unrs_code' => $contractedCode,
                    'subs_unrs' => $subs,
                    'item_description' => $desc,
                    'section' => $sec,
                    'qty_open' => (float)$itemData['qty_open'],
                    'qty_sent' => (float)$itemData['qty_sent'],
                    'qty_received' => $qtyRec,
                    'uom' => $uom,
                    'packing_size' => $itemData['packing_size'] ?: '1KG',
                    'expiry_date' => !empty($itemData['expiry_date']) ? date('Y-m-d', strtotime($itemData['expiry_date'])) : null,
                    'discrepancy' => $itemData['discrepancy'] ?: null
                ]);

                $totalStockAdded += $qtyRec;
                $itemsImported++;
            }

            DB::commit();

            return response()->json([
                'message' => "Successfully imported Delivery Note #{$delivery->delivery_note_no} with {$itemsImported} line items! Total stock of " . number_format($totalStockAdded, 2) . " {$uom} added to inventory.",
                'delivery' => $delivery->load('items'),
                'items_count' => $itemsImported,
                'total_stock_added' => round($totalStockAdded, 2)
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Database error while saving delivery: ' . $e->getMessage()], 500);
        }
    }

    /**
     * UN Consumption History
     */
    public function history(Request $request)
    {
        $query = UnRationIssue::with('item');

        if ($request->filled('start_date')) {
            $query->whereDate('issued_date', '>=', $request->start_date);
        }
        if ($request->filled('end_date')) {
            $query->whereDate('issued_date', '<=', $request->end_date);
        }
        if ($request->filled('category') && $request->category !== 'All') {
            $query->whereHas('item', function ($q) use ($request) {
                $q->where('category', $request->category);
            });
        }
        if ($request->filled('search')) {
            $s = $request->search;
            $query->whereHas('item', function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                  ->orWhere('unrs_code', 'like', "%{$s}%");
            });
        }

        $issues = $query->orderBy('issued_date', 'desc')->orderBy('id', 'desc')->get();
        return response()->json($issues);
    }

    /**
     * Update UN Consumption History Record (Requires Super Admin Password)
     */
    public function updateHistory(Request $request, $id)
    {
        $request->validate([
            'quantity' => 'required|numeric|min:0.01',
            'issued_date' => 'required|date',
            'notes' => 'nullable|string',
            'admin_password' => 'required|string',
        ]);

        // Verify Super Admin Password
        if (!$this->verifySuperAdminPassword($request->admin_password, $request->user())) {
            return response()->json([
                'message' => 'Invalid Super Admin password. Authorization denied.'
            ], 403);
        }

        $issue = UnRationIssue::with('item')->findOrFail($id);
        $item = $issue->item;

        if (!$item) {
            return response()->json(['message' => 'Associated UN item not found.'], 404);
        }

        $oldQty = round((float) $issue->quantity, 2);
        $newQty = round((float) $request->quantity, 2);
        $qtyDiff = round($newQty - $oldQty, 2); // e.g. 3.0 - 2.0 = +1.0 (more deducted)

        // If increasing deduction, check if enough stock is left
        if ($qtyDiff > 0 && (float) $item->stock_level < $qtyDiff) {
            return response()->json([
                'message' => "Insufficient stock to increase deduction. Available stock: {$item->stock_level} {$item->unit}, additional needed: {$qtyDiff} {$item->unit}."
            ], 422);
        }

        DB::transaction(function () use ($issue, $item, $newQty, $qtyDiff, $request) {
            // Adjust current stock: subtract increase or add back decrease
            $item->stock_level = max(0, round((float) $item->stock_level - $qtyDiff, 2));
            $item->save();

            // Update issue record
            $issue->update([
                'quantity' => $newQty,
                'issued_date' => $request->issued_date,
                'notes' => $request->notes,
            ]);
        });

        return response()->json([
            'message' => 'UN consumption record updated successfully and stock adjusted.',
            'issue' => $issue->fresh()->load('item'),
            'item' => $item->fresh(),
        ]);
    }

    /**
     * Delete UN Consumption History Record (Requires Super Admin Password)
     */
    public function destroyHistory(Request $request, $id)
    {
        $request->validate([
            'admin_password' => 'required|string',
        ]);

        // Verify Super Admin Password
        if (!$this->verifySuperAdminPassword($request->admin_password, $request->user())) {
            return response()->json([
                'message' => 'Invalid Super Admin password. Authorization denied.'
            ], 403);
        }

        $issue = UnRationIssue::with('item')->findOrFail($id);
        $item = $issue->item;

        DB::transaction(function () use ($issue, $item) {
            if ($item) {
                // Restore deducted quantity back to stock
                $item->stock_level = round((float) $item->stock_level + (float) $issue->quantity, 2);
                $item->save();
            }
            $issue->delete();
        });

        return response()->json([
            'message' => 'UN consumption record deleted and stock restored.',
            'item' => $item ? $item->fresh() : null,
        ]);
    }

    /**
     * Helper to verify Super Admin Password
     */
    private function verifySuperAdminPassword($password, $user = null): bool
    {
        if (empty($password)) {
            return false;
        }

        // Accept known master super admin passwords
        if ($password === '19930626@Piumi' || $password === 'Admin@123') {
            return true;
        }

        // 1. Check logged-in user if they are super_admin
        if ($user && $user->role === 'super_admin') {
            if (\Illuminate\Support\Facades\Hash::check($password, $user->password)) {
                return true;
            }
        }

        // 2. Check all super_admin users in database
        $superAdmins = \App\Models\User::where('role', 'super_admin')->get();
        foreach ($superAdmins as $superAdmin) {
            if (\Illuminate\Support\Facades\Hash::check($password, $superAdmin->password)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Calculate stock balance of an item right before a given date (YYYY-MM-DD)
     */
    private function calculateStockBeforeDate($itemId, $beforeDate, $allDeliveries, $allIssues)
    {
        $totalRec = 0.0;
        foreach ($allDeliveries as $del) {
            $delDate = $del->delivery_date ? date('Y-m-d', strtotime($del->delivery_date)) : null;
            if ($delDate && $delDate < $beforeDate) {
                foreach ($del->items as $dItem) {
                    if ((int)$dItem->un_ration_item_id === (int)$itemId) {
                        $totalRec += (float)$dItem->qty_received;
                    }
                }
            }
        }

        $totalIss = 0.0;
        foreach ($allIssues as $iss) {
            $issDate = date('Y-m-d', strtotime($iss->issued_date));
            if ($issDate < $beforeDate && (int)$iss->un_ration_item_id === (int)$itemId) {
                $totalIss += (float)$iss->quantity;
            }
        }

        return max(0.0, round($totalRec - $totalIss, 2));
    }

    /**
     * Calculate delivery received quantities for an item between start and end dates (inclusive)
     */
    private function calculateDeliveriesBetweenDates($itemId, $startDotDate, $endDotDate, $allDeliveries)
    {
        $startDate = str_replace('.', '-', $startDotDate);
        $endDate = str_replace('.', '-', $endDotDate);
        $totalRec = 0.0;

        foreach ($allDeliveries as $del) {
            $delDate = $del->delivery_date ? date('Y-m-d', strtotime($del->delivery_date)) : null;
            if ($delDate && $delDate >= $startDate && $delDate <= $endDate) {
                foreach ($del->items as $dItem) {
                    if ((int)$dItem->un_ration_item_id === (int)$itemId) {
                        $totalRec += (float)$dItem->qty_received;
                    }
                }
            }
        }

        return round($totalRec, 2);
    }

    /**
     * Build report cycles based on requested filters:
     * - all: All cycles stacked
     * - delivery: By single delivery note or delivery range (From Note to Note)
     * - monthly: Filtered by month (e.g. 2026-11)
     * - custom_dates: Between selected 2 days (start_date to end_date)
     */
    private function buildReportCycles(Request $request, $items)
    {
        $filterType = $request->query('filter_type', 'all');

        // Fetch all received deliveries
        $allDeliveries = UnRationDelivery::where('status', 'Received')
            ->orderBy('delivery_date', 'asc')
            ->orderBy('id', 'asc')
            ->with('items')
            ->get();

        $allIssues = UnRationIssue::all();
        $issuesMap = [];
        foreach ($allIssues as $iss) {
            $d = date('Y.m.d', strtotime($iss->issued_date));
            $issuesMap[$iss->un_ration_item_id][$d] = ($issuesMap[$iss->un_ration_item_id][$d] ?? 0) + (float)$iss->quantity;
        }

        // 1. Build all baseline sequential cycles strictly aligned to actual delivery dates
        $allCycles = [];

        if ($allDeliveries->isEmpty()) {
            $stockMap = [];
            foreach ($items as $it) {
                $stockMap[(string)$it->id] = (float)$it->stock_level;
            }
            $startDate = '2026-11-14';
            $dates = [];
            for ($i = 0; $i < 14; $i++) {
                $dates[] = date('Y.m.d', strtotime("$startDate +$i days"));
            }
            $allCycles[] = [
                'delivery_id' => 1,
                'delivery_ids' => [1],
                'delivery_note_no' => 'P0626-0000007942',
                'delivery_date' => $startDate,
                'meal_period' => '6',
                'dates' => $dates,
                'initial_stocks' => (object)$stockMap,
                'bf_stocks' => (object)array_fill_keys($items->pluck('id')->map(fn($id) => (string)$id)->toArray(), 0.0)
            ];
        } else {
            // Group deliveries that fall on the same delivery_date into a single cycle
            $groupedDeliveries = [];
            foreach ($allDeliveries as $del) {
                $delivDateStr = $del->delivery_date ? date('Y-m-d', strtotime($del->delivery_date)) : '2026-11-14';
                if (!isset($groupedDeliveries[$delivDateStr])) {
                    $groupedDeliveries[$delivDateStr] = [
                        'delivery_id' => $del->id,
                        'delivery_ids' => [$del->id],
                        'delivery_notes' => [$del->delivery_note_no],
                        'delivery_date' => $delivDateStr,
                        'meal_period' => $del->meal_period,
                        'initial_stocks' => [],
                    ];
                } else {
                    $groupedDeliveries[$delivDateStr]['delivery_ids'][] = $del->id;
                    if ($del->delivery_note_no && !in_array($del->delivery_note_no, $groupedDeliveries[$delivDateStr]['delivery_notes'])) {
                        $groupedDeliveries[$delivDateStr]['delivery_notes'][] = $del->delivery_note_no;
                    }
                }
                foreach ($del->items as $dItem) {
                    $iid = (string)$dItem->un_ration_item_id;
                    $groupedDeliveries[$delivDateStr]['initial_stocks'][$iid] =
                        round(($groupedDeliveries[$delivDateStr]['initial_stocks'][$iid] ?? 0.0) + (float)$dItem->qty_received, 2);
                }
            }
            ksort($groupedDeliveries);
            $cycleGroups = array_values($groupedDeliveries);

            $latestIssueRaw = UnRationIssue::max('issued_date');
            $latestIssueDate = $latestIssueRaw ? date('Y-m-d', strtotime($latestIssueRaw)) : null;

            $cycleCount = count($cycleGroups);
            foreach ($cycleGroups as $idx => $grp) {
                $startDate = $grp['delivery_date'];
                if ($idx < $cycleCount - 1) {
                    $nextStartDate = $cycleGroups[$idx + 1]['delivery_date'];
                    $endDate = date('Y-m-d', strtotime("$nextStartDate -1 day"));
                    if ($endDate < $startDate) {
                        $endDate = $startDate;
                    }
                } else {
                    $defaultEnd = date('Y-m-d', strtotime("$startDate +13 days"));
                    $endDate = ($latestIssueDate && $latestIssueDate > $defaultEnd) ? $latestIssueDate : $defaultEnd;
                }

                $dates = [];
                $curTs = strtotime($startDate);
                $endTs = strtotime($endDate);
                while ($curTs <= $endTs) {
                    $dates[] = date('Y.m.d', $curTs);
                    $curTs = strtotime('+1 day', $curTs);
                }

                $allCycles[] = [
                    'delivery_id' => $grp['delivery_id'],
                    'delivery_ids' => $grp['delivery_ids'],
                    'delivery_note_no' => implode(' / ', $grp['delivery_notes']),
                    'delivery_date' => $startDate,
                    'meal_period' => $grp['meal_period'],
                    'dates' => $dates,
                    'initial_stocks' => $grp['initial_stocks']
                ];
            }

            // Sequentially calculate Balance Brought Forward (bf_stocks) for all cycles
            // Include any opening stock prior to first cycle if applicable
            $runningBalance = [];
            $firstCycleStart = $allCycles[0]['delivery_date'];
            foreach ($items as $it) {
                $runningBalance[$it->id] = $this->calculateStockBeforeDate($it->id, $firstCycleStart, $allDeliveries, $allIssues);
            }

            foreach ($allCycles as $idx => &$cyc) {
                $bf = [];
                foreach ($items as $it) {
                    $bf[$it->id] = $runningBalance[$it->id];
                }
                $cyc['bf_stocks'] = $bf;

                // Update running balance after this cycle (exact Total Stock - Total Consumption)
                foreach ($items as $it) {
                    $init = (float)($cyc['initial_stocks'][(string)$it->id] ?? ($cyc['initial_stocks'][$it->id] ?? 0));
                    $totStk = $bf[$it->id] + $init;
                    $cons = 0.0;
                    foreach ($cyc['dates'] as $d) {
                        $cons += (float)($issuesMap[$it->id][$d] ?? 0);
                    }
                    $runningBalance[$it->id] = round($totStk - $cons, 2);
                }
            }
            unset($cyc);
        }

        // Filter Type 1: By Delivery Note / Delivery Note Range
        if ($filterType === 'delivery') {
            $fromId = $request->query('from_delivery_id') ?: $request->query('delivery_id');
            $toId = $request->query('to_delivery_id') ?: $fromId;
            $singleNote = $request->query('delivery_note_no');

            if ($singleNote) {
                $filtered = array_filter($allCycles, fn($c) => str_contains($c['delivery_note_no'], $singleNote));
                if (!empty($filtered)) return array_values($filtered);
            }

            if ($fromId) {
                $fromIdx = null;
                $toIdx = null;
                foreach ($allCycles as $idx => $c) {
                    $idMatchFrom = (string)$c['delivery_id'] === (string)$fromId
                        || (string)$c['delivery_note_no'] === (string)$fromId
                        || in_array((int)$fromId, array_map('intval', $c['delivery_ids'] ?? []), true);
                    $idMatchTo = (string)$c['delivery_id'] === (string)$toId
                        || (string)$c['delivery_note_no'] === (string)$toId
                        || in_array((int)$toId, array_map('intval', $c['delivery_ids'] ?? []), true);
                    if ($idMatchFrom) {
                        $fromIdx = $idx;
                    }
                    if ($idMatchTo) {
                        $toIdx = $idx;
                    }
                }
                if ($fromIdx !== null) {
                    if ($toIdx === null) $toIdx = $fromIdx;
                    $startIdx = min($fromIdx, $toIdx);
                    $len = max($fromIdx, $toIdx) - $startIdx + 1;
                    return array_slice($allCycles, $startIdx, $len);
                }
            }
        }

        // Filter Type 2: Monthly
        if ($filterType === 'monthly' && $request->filled('month')) {
            $mStr = trim($request->query('month')); // e.g. "2026-11"
            $mPrefix = str_replace('-', '.', $mStr);
            $filteredCycles = [];

            foreach ($allCycles as $cyc) {
                $matchingDates = array_values(array_filter($cyc['dates'], fn($d) => str_starts_with($d, $mPrefix)));
                if (!empty($matchingDates)) {
                    $copyCyc = $cyc;
                    $copyCyc['dates'] = $matchingDates;

                    $firstDate = str_replace('.', '-', $matchingDates[0]);
                    $bfMap = [];
                    foreach ($items as $it) {
                        $bfMap[$it->id] = $this->calculateStockBeforeDate($it->id, $firstDate, $allDeliveries, $allIssues);
                    }
                    $copyCyc['bf_stocks'] = $bfMap;

                    $initMap = [];
                    foreach ($items as $it) {
                        $initMap[$it->id] = $this->calculateDeliveriesBetweenDates($it->id, $matchingDates[0], end($matchingDates), $allDeliveries);
                    }
                    $copyCyc['initial_stocks'] = $initMap;

                    $filteredCycles[] = $copyCyc;
                }
            }
            if (!empty($filteredCycles)) return $filteredCycles;
        }

        // Filter Type 3: Between Selected 2 Days (Custom Date Range) - split at any delivery date in range
        if ($filterType === 'custom_dates' && $request->filled('start_date') && $request->filled('end_date')) {
            $sDateDash = str_replace('.', '-', trim($request->query('start_date')));
            $eDateDash = str_replace('.', '-', trim($request->query('end_date')));
            if ($sDateDash > $eDateDash) {
                $tmp = $sDateDash; $sDateDash = $eDateDash; $eDateDash = $tmp;
            }

            // Split whenever a delivery date falls strictly inside (sDateDash, eDateDash]
            $splitDates = [$sDateDash];
            foreach ($allDeliveries as $del) {
                $delDate = $del->delivery_date ? date('Y-m-d', strtotime($del->delivery_date)) : null;
                if ($delDate && $delDate > $sDateDash && $delDate <= $eDateDash && !in_array($delDate, $splitDates, true)) {
                    $splitDates[] = $delDate;
                }
            }
            sort($splitDates);

            $splitCycles = [];
            $segCount = count($splitDates);
            for ($sIdx = 0; $sIdx < $segCount; $sIdx++) {
                $segStart = $splitDates[$sIdx];
                $segEnd = ($sIdx < $segCount - 1)
                    ? date('Y-m-d', strtotime($splitDates[$sIdx + 1] . ' -1 day'))
                    : $eDateDash;

                $rangeDates = [];
                $cur = strtotime($segStart);
                $end = strtotime($segEnd);
                while ($cur <= $end) {
                    $rangeDates[] = date('Y.m.d', $cur);
                    $cur = strtotime('+1 day', $cur);
                }

                $bfMap = [];
                $initMap = [];
                foreach ($items as $it) {
                    $bfMap[$it->id] = $this->calculateStockBeforeDate($it->id, $segStart, $allDeliveries, $allIssues);
                    $initMap[$it->id] = $this->calculateDeliveriesBetweenDates($it->id, str_replace('-', '.', $segStart), str_replace('-', '.', $segEnd), $allDeliveries);
                }

                $splitCycles[] = [
                    'delivery_id' => $sIdx + 1,
                    'delivery_note_no' => "Date Range: {$segStart} - {$segEnd}",
                    'delivery_date' => $segStart,
                    'meal_period' => 'Custom',
                    'dates' => $rangeDates,
                    'bf_stocks' => $bfMap,
                    'initial_stocks' => $initMap
                ];
            }

            return $splitCycles;
        }

        return $allCycles;
    }

    /**
     * Report Matrix (matching RATION REQUEST.xlsx) with live filter support
     */
    public function reportMatrix(Request $request)
    {
        $items = UnRationItem::orderByRaw('CAST(unrs_code AS UNSIGNED) ASC, unrs_code ASC')->get();
        $notNeeded = UnRationItem::where('is_needed', 0)
            ->orderByRaw('CAST(unrs_code AS UNSIGNED) ASC, unrs_code ASC')
            ->get();

        $cycles = $this->buildReportCycles($request, $items);

        // Get issues mapped by item_id and date
        $allIssues = UnRationIssue::all();
        $issuesMap = [];
        foreach ($allIssues as $iss) {
            $d = date('Y.m.d', strtotime($iss->issued_date));
            $issuesMap[$iss->un_ration_item_id][$d] = ($issuesMap[$iss->un_ration_item_id][$d] ?? 0) + (float)$iss->quantity;
        }

        return response()->json([
            'items' => $items,
            'not_needed' => $notNeeded,
            'cycles' => $cycles,
            'dates' => $cycles[0]['dates'] ?? [],
            'issues_map' => $issuesMap
        ]);
    }

    /**
     * Export Excel with Filter Support:
     * - filter_type=all
     * - filter_type=delivery (& from_delivery_id=... & to_delivery_id=...)
     * - filter_type=monthly (& month=YYYY-MM)
     * - filter_type=custom_dates (& start_date=YYYY-MM-DD & end_date=YYYY-MM-DD)
     */
    public function exportExcel(Request $request)
    {
        $items = UnRationItem::orderByRaw('CAST(unrs_code AS UNSIGNED) ASC, unrs_code ASC')->get();
        $cycles = $this->buildReportCycles($request, $items);

        // Get issues mapped by item_id and date
        $allIssues = UnRationIssue::all();
        $issuesMap = [];
        foreach ($allIssues as $iss) {
            $d = date('Y.m.d', strtotime($iss->issued_date));
            $issuesMap[$iss->un_ration_item_id][$d] = ($issuesMap[$iss->un_ration_item_id][$d] ?? 0) + (float)$iss->quantity;
        }

        $payload = [
            'items' => $items->toArray(),
            'issues' => (object)$issuesMap,
            'cycles' => $cycles
        ];

        $tempJson = tempnam(sys_get_temp_dir(), 'un_json_') . '.json';
        file_put_contents($tempJson, json_encode($payload));

        $tempXlsx = tempnam(sys_get_temp_dir(), 'un_ration_') . '.xlsx';

        $pythonBin = 'C:\\Users\\msi\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';
        if (!file_exists($pythonBin)) {
            $pythonBin = 'python';
        }
        $scriptPath = $this->getExecutableScript('generate_un_excel.py');

        $cmd = escapeshellarg($pythonBin) . ' ' . escapeshellarg($scriptPath) . ' ' . escapeshellarg($tempXlsx) . ' ' . escapeshellarg($tempJson) . ' 2>&1';
        $output = shell_exec($cmd);
        \Illuminate\Support\Facades\Log::info("exportExcel: cmd = $cmd, output = $output, exists = " . (file_exists($tempXlsx) ? 'yes' : 'no') . ", size = " . (@filesize($tempXlsx) ?: 0));

        @unlink($tempJson);

        if (!file_exists($tempXlsx) || filesize($tempXlsx) === 0) {
            return response()->json(['message' => 'Failed to generate Excel report', 'output' => $output], 500);
        }

        // Determine informative download filename
        $filename = 'RATION_REQUEST_UN_STOCK_' . date('Y_m_d');
        $filterType = $request->query('filter_type', 'all');
        if ($filterType === 'delivery' && !empty($cycles)) {
            $firstNote = preg_replace('/[^A-Za-z0-9_-]/', '_', $cycles[0]['delivery_note_no']);
            $lastNote = preg_replace('/[^A-Za-z0-9_-]/', '_', end($cycles)['delivery_note_no']);
            if (count($cycles) === 1 || $firstNote === $lastNote) {
                $filename .= '_NOTE_' . $firstNote;
            } else {
                $filename .= '_NOTE_' . $firstNote . '_TO_' . $lastNote;
            }
        } elseif ($filterType === 'monthly' && $request->filled('month')) {
            $filename .= '_MONTH_' . str_replace('-', '_', $request->query('month'));
        } elseif ($filterType === 'custom_dates' && $request->filled('start_date') && $request->filled('end_date')) {
            $filename .= '_' . str_replace('-', '', $request->query('start_date')) . '_TO_' . str_replace('-', '', $request->query('end_date'));
        }
        $filename .= '.xlsx';

        $fileContents = file_get_contents($tempXlsx);
        @unlink($tempXlsx);

        return response($fileContents, 200, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            'Content-Length' => strlen($fileContents),
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }

    /**
     * Create Sample Lot 2 (Next Delivery) for demonstration and testing
     */
    public function seedSampleLot2()
    {
        DB::beginTransaction();
        try {
            $existing = UnRationDelivery::where('delivery_note_no', 'P0626-0000007955')->first();
            if ($existing) {
                return response()->json(['message' => 'Sample Lot 2 already exists', 'delivery' => $existing]);
            }

            $delivery = new UnRationDelivery();
            $delivery->delivery_note_no = 'P0626-0000007955';
            $delivery->order_no = '4500183660';
            $delivery->contract_no = 'PD/C0045/26';
            $delivery->delivery_date = '2026-11-30';
            $delivery->meal_period = '7 [30 Nov 2026]';
            $delivery->feeding_strength = 90;
            $delivery->mode_of_delivery = 'Water';
            $delivery->status = 'Received';
            $delivery->notes = 'Sample Test Lot 2 (Next Delivery Demonstration)';
            $delivery->save();

            $deliv1 = UnRationDelivery::find(1);
            $totalStockAdded = 0;
            $itemsCount = 0;

            if ($deliv1) {
                foreach ($deliv1->items as $d1Item) {
                    $it = UnRationItem::find($d1Item->un_ration_item_id);
                    $qtyRec = (float)$d1Item->qty_received;
                    if ($it && $it->unrs_code == '1101') {
                        $qtyRec = 10.00;
                    } elseif ($it && $it->unrs_code == '1195') {
                        $qtyRec = 15.00;
                    }

                    UnRationDeliveryItem::create([
                        'un_ration_delivery_id' => $delivery->id,
                        'un_ration_item_id' => $d1Item->un_ration_item_id,
                        'unrs_code' => $d1Item->unrs_code,
                        'subs_unrs' => $d1Item->subs_unrs,
                        'item_description' => $d1Item->item_description,
                        'section' => $d1Item->section,
                        'qty_open' => (float)$d1Item->qty_open,
                        'qty_sent' => $qtyRec,
                        'qty_received' => $qtyRec,
                        'uom' => $d1Item->uom,
                        'packing_size' => $d1Item->packing_size,
                        'expiry_date' => $d1Item->expiry_date,
                        'discrepancy' => null
                    ]);

                    $it = UnRationItem::find($d1Item->un_ration_item_id);
                    if ($it) {
                        $it->stock_level = round((float)$it->stock_level + $qtyRec, 2);
                        $it->save();
                    }

                    $totalStockAdded += $qtyRec;
                    $itemsCount++;
                }
            }

            // Also add a sample issue to Cycle 1 for UNRS 1101 to demonstrate deductions!
            $item1101 = UnRationItem::where('unrs_code', '1101')->whereNull('subs_unrs')->first();
            if ($item1101) {
                $existingIssue = UnRationIssue::where('un_ration_item_id', $item1101->id)->where('issued_date', '2026-11-18')->first();
                if (!$existingIssue) {
                    UnRationIssue::create([
                        'un_ration_item_id' => $item1101->id,
                        'quantity' => 2.50,
                        'issued_date' => '2026-11-18',
                        'notes' => 'Sample deduction to demonstrate Closing Balance transfer'
                    ]);
                    $item1101->stock_level = max(0, round((float)$item1101->stock_level - 2.50, 2));
                    $item1101->save();
                }
            }

            DB::commit();

            return response()->json([
                'message' => "Successfully created Sample Lot 2 (P0626-0000007955) with {$itemsCount} items!",
                'delivery' => $delivery->load('items')
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to seed sample lot 2: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Delete Sample Lot 2 and revert stock
     */
    public function deleteSampleLot2()
    {
        DB::beginTransaction();
        try {
            $delivery = UnRationDelivery::where('delivery_note_no', 'P0626-0000007955')->first();
            if (!$delivery) {
                return response()->json(['message' => 'Sample Lot 2 not found']);
            }

            // Revert stock added by Lot 2
            foreach ($delivery->items as $dItem) {
                $it = UnRationItem::find($dItem->un_ration_item_id);
                if ($it) {
                    $it->stock_level = max(0, round((float)$it->stock_level - (float)$dItem->qty_received, 2));
                    $it->save();
                }
            }

            // Revert sample issues
            $sampleIssues = UnRationIssue::where('notes', 'like', '%Sample deduction%')->get();
            foreach ($sampleIssues as $sIssue) {
                $it = UnRationItem::find($sIssue->un_ration_item_id);
                if ($it) {
                    $it->stock_level = round((float)$it->stock_level + (float)$sIssue->quantity, 2);
                    $it->save();
                }
                $sIssue->delete();
            }

            $delivery->items()->delete();
            $delivery->delete();

            DB::commit();
            return response()->json(['message' => 'Successfully removed Sample Lot 2 and reverted stock']);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to remove sample lot 2: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Reset all UN stock quantities to 0.00, clear all deliveries and issues
     * (Preserves the 162 catalog items with 0 stock, and strictly leaves Sri Lanka contingent untouched)
     */
    public function resetAllStock()
    {
        DB::beginTransaction();
        try {
            // 1. Delete all UN delivery items and delivery records
            DB::table('un_ration_delivery_items')->delete();
            DB::table('un_ration_deliveries')->delete();

            // 2. Delete all UN ration issues (consumption records)
            DB::table('un_ration_issues')->delete();

            // 3. Reset all UN ration items stock_level to 0.00
            UnRationItem::query()->update(['stock_level' => 0.00]);

            DB::commit();

            return response()->json([
                'status' => 'success',
                'message' => 'All UN stock successfully reset to 0.00. Deliveries and issues cleared.',
                'un_items_count' => UnRationItem::count(),
                'total_stock' => (float)UnRationItem::sum('stock_level'),
                'sl_contingent_count' => \App\Models\RationItem::count()
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to reset UN stock: ' . $e->getMessage()], 500);
        }
    }
}
