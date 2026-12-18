<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class LogisticItemController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = \App\Models\LogisticItem::query()->with(['transactions' => function ($q) {
            $q->orderBy('created_at', 'desc');
        }, 'transactions.officer', 'transactions.serials', 'serials', 'batches']);
        if ($request->has('category')) {
            $query->where('category', $request->category);
        }
        return response()->json($query->orderBy('created_at', 'desc')->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string',
            'category' => 'required|in:Permanent,Consumables,Mess,Temporary',
            'sub_category' => 'nullable|string',
            'is_serialized' => 'boolean',
            'serial_numbers' => 'nullable|array',
            'serial_numbers.*' => 'string',
            'stock_level' => 'integer',
            'expiry_date' => 'nullable|date',
            'condition' => 'string'
        ]);

        $isSerialized = $validated['is_serialized'] ?? false;
        if ($isSerialized && isset($validated['serial_numbers'])) {
            $validated['stock_level'] = count($validated['serial_numbers']);
        }

        $itemData = collect($validated)->except(['serial_numbers'])->toArray();
        $item = \App\Models\LogisticItem::create($itemData);

        if ($isSerialized && isset($validated['serial_numbers'])) {
            foreach ($validated['serial_numbers'] as $serialNum) {
                if (trim($serialNum)) {
                    \App\Models\LogisticItemSerial::create([
                        'logistic_item_id' => $item->id,
                        'serial_number' => trim($serialNum),
                        'status' => 'Available'
                    ]);
                }
            }
            // Recount stock accurately
            $item->stock_level = $item->serials()->count();
            $item->save();
        } else {
            // Create initial batch for non-serialized items if stock > 0
            if ($item->stock_level > 0) {
                \App\Models\LogisticItemBatch::create([
                    'logistic_item_id' => $item->id,
                    'initial_quantity' => $item->stock_level,
                    'remaining_quantity' => $item->stock_level
                ]);
            }
        }

        return response()->json(['message' => 'Item registered', 'item' => $item->load('serials', 'batches')], 201);
    }

    public function show(string $id)
    {
        return response()->json(\App\Models\LogisticItem::findOrFail($id));
    }

    public function update(Request $request, string $id)
    {
        $item = \App\Models\LogisticItem::findOrFail($id);

        if ($request->has('action')) {
            if ($request->action === 'restock') {
                $request->validate(['amount' => 'required|integer|min:1']);
                \App\Models\LogisticItemBatch::create([
                    'logistic_item_id' => $item->id,
                    'initial_quantity' => $request->amount,
                    'remaining_quantity' => $request->amount
                ]);
                $item->stock_level += $request->amount;
                $item->save();
                
                \App\Models\LogisticTransaction::create([
                    'logistic_item_id' => $item->id,
                    'type' => 'Add Stock',
                    'quantity' => $request->amount,
                    'user_id' => $request->user() ? $request->user()->id : null,
                    'balance_stock' => $item->stock_level,
                    'notes' => $request->notes ?? 'Restocked item'
                ]);
                return response()->json(['message' => 'Stock added successfully', 'item' => $item->load('batches')]);
            }

            if ($request->action === 'adjust_stock') {
                $request->validate(['amount' => 'required|integer']); // can be negative for deduction
                $item->stock_level += $request->amount;
                $item->save();
                return response()->json(['message' => 'Stock adjusted', 'item' => $item]);
            }
            
            if ($request->action === 'change_condition') {
                $request->validate(['condition' => 'required|string']);
                $item->condition = $request->condition;
                $item->save();
                return response()->json(['message' => 'Condition updated', 'item' => $item]);
            }

            if ($request->action === 'report_damage') {
                $request->validate([
                    'quantity' => 'required|integer|min:1',
                    'serial_ids' => 'nullable|array',
                    'serial_ids.*' => 'integer|exists:logistic_item_serials,id'
                ]);

                if ($item->is_serialized && $request->has('serial_ids')) {
                    \App\Models\LogisticItemSerial::whereIn('id', $request->serial_ids)->update(['status' => 'Damaged']);
                    $item->stock_level = $item->serials()->where('status', 'Available')->count();
                    $item->damaged_stock = $item->serials()->where('status', 'Damaged')->count();
                } else {
                    if ($item->stock_level < $request->quantity) {
                        return response()->json(['message' => 'Not enough working stock to mark as damaged'], 422);
                    }
                    $item->stock_level -= $request->quantity;
                    $item->damaged_stock += $request->quantity;
                }
                $item->save();
                
                \App\Models\LogisticTransaction::create([
                    'logistic_item_id' => $item->id,
                    'type' => 'Damage',
                    'quantity' => $request->quantity,
                    'user_id' => $request->user() ? $request->user()->id : null,
                    'balance_stock' => $item->stock_level,
                    'notes' => $request->notes ?? 'Reported as damaged'
                ]);
                return response()->json(['message' => 'Damage reported', 'item' => $item->load('serials')]);
            }

            if ($request->action === 'repair_damage') {
                $request->validate([
                    'quantity' => 'required|integer|min:1',
                    'serial_ids' => 'nullable|array',
                    'serial_ids.*' => 'integer|exists:logistic_item_serials,id'
                ]);

                if ($item->is_serialized && $request->has('serial_ids')) {
                    \App\Models\LogisticItemSerial::whereIn('id', $request->serial_ids)->update(['status' => 'Available']);
                    $item->stock_level = $item->serials()->where('status', 'Available')->count();
                    $item->damaged_stock = $item->serials()->where('status', 'Damaged')->count();
                } else {
                    if ($item->damaged_stock < $request->quantity) {
                        return response()->json(['message' => 'Not enough damaged stock to repair'], 422);
                    }
                    $item->damaged_stock -= $request->quantity;
                    $item->stock_level += $request->quantity;
                }
                $item->save();
                
                \App\Models\LogisticTransaction::create([
                    'logistic_item_id' => $item->id,
                    'type' => 'Repair',
                    'quantity' => $request->quantity,
                    'user_id' => $request->user() ? $request->user()->id : null,
                    'balance_stock' => $item->stock_level,
                    'notes' => $request->notes ?? 'Repaired damaged stock'
                ]);
                return response()->json(['message' => 'Stock repaired', 'item' => $item->load('serials')]);
            }
        }

        $validated = $request->validate([
            'name' => 'required|string',
            'stock_level' => 'integer',
            'expiry_date' => 'nullable|date',
            'condition' => 'string',
            'sub_category' => 'nullable|string',
            'is_serialized' => 'boolean',
            'serial_numbers' => 'nullable|array',
            'serial_numbers.*' => 'string',
            'unit' => 'nullable|string'
        ]);

        if (empty($validated['unit'])) {
            $validated['unit'] = 'Nos';
        }

        $itemData = collect($validated)->except(['serial_numbers'])->toArray();
        
        // If it's serialized, stock_level might be overridden later
        $item->update($itemData);

        if ($request->has('is_serialized') && $request->is_serialized && isset($validated['serial_numbers'])) {
            $existingSerials = $item->serials()->pluck('serial_number')->toArray();
            $newSerials = array_map('trim', $validated['serial_numbers']);

            $toAdd = array_diff($newSerials, $existingSerials);
            $toRemove = array_diff($existingSerials, $newSerials);

            // Remove available serials that were removed from the input
            if (!empty($toRemove)) {
                \App\Models\LogisticItemSerial::where('logistic_item_id', $item->id)
                    ->whereIn('serial_number', $toRemove)
                    ->where('status', 'Available')
                    ->delete();
            }

            // Add new serials
            foreach ($toAdd as $serial) {
                if ($serial) {
                    \App\Models\LogisticItemSerial::create([
                        'logistic_item_id' => $item->id,
                        'serial_number' => $serial,
                        'status' => 'Available'
                    ]);
                }
            }

            // Recount stock
            $item->stock_level = $item->serials()->where('status', 'Available')->count();
            $item->damaged_stock = $item->serials()->where('status', 'Damaged')->count();
            $item->save();
        }

        return response()->json(['message' => 'Item updated', 'item' => $item->load('serials')]);
    }

    public function destroy(string $id)
    {
        $item = \App\Models\LogisticItem::findOrFail($id);
        $item->delete();
        return response()->json(['message' => 'Item deleted']);
    }
}
