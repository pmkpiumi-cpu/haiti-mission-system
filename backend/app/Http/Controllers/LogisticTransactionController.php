<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class LogisticTransactionController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = \App\Models\LogisticTransaction::with(['logisticItem', 'officer', 'user']);
        if ($request->has('item_id')) {
            $query->where('logistic_item_id', $request->item_id);
        }
        return response()->json($query->orderBy('created_at', 'desc')->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'logistic_item_id' => 'required|exists:logistic_items,id',
            'officer_id' => 'nullable|required_without:location|exists:officers,id',
            'location' => 'nullable|required_without:officer_id|string',
            'type' => 'required|string',
            'quantity' => 'required|integer|min:1',
            'expected_return_date' => 'nullable|date',
            'serial_ids' => 'nullable|array',
            'serial_ids.*' => 'integer|exists:logistic_item_serials,id',
            'notes' => 'nullable|string'
        ]);

        $serialIds = $validated['serial_ids'] ?? [];
        $txData = collect($validated)->except(['serial_ids', 'issue_transaction_id'])->toArray();
        $txData['user_id'] = $request->user() ? $request->user()->id : null;

        $transaction = \App\Models\LogisticTransaction::create($txData);
        $item = \App\Models\LogisticItem::find($validated['logistic_item_id']);

        if ($request->has('issue_transaction_id') && $validated['type'] === 'Return') {
            \App\Models\LogisticTransaction::where('id', $request->issue_transaction_id)->update(['is_returned' => true]);
        }

        if ($item->is_serialized && !empty($serialIds)) {
            if ($validated['type'] === 'Issue') {
                \App\Models\LogisticItemSerial::whereIn('id', $serialIds)->update([
                    'status' => 'Issued',
                    'logistic_transaction_id' => $transaction->id
                ]);
            } else {
                \App\Models\LogisticItemSerial::whereIn('id', $serialIds)->update([
                    'status' => 'Available',
                    'logistic_transaction_id' => null
                ]);
                // If it's a partial return, maybe we shouldn't wipe transaction_id?
                // But for now, returning means it's available.
            }
            $item->stock_level = $item->serials()->where('status', 'Available')->count();
        } else {
            // Auto adjust bulk stock using FIFO batch logic
            if ($validated['type'] === 'Issue') {
                $qtyNeeded = $validated['quantity'];
                
                $batches = $item->batches()->where('remaining_quantity', '>', 0)->orderBy('created_at', 'asc')->get();
                
                foreach ($batches as $batch) {
                    if ($qtyNeeded <= 0) break;
                    
                    if ($batch->remaining_quantity >= $qtyNeeded) {
                        $batch->remaining_quantity -= $qtyNeeded;
                        $batch->save();
                        $qtyNeeded = 0;
                    } else {
                        $qtyNeeded -= $batch->remaining_quantity;
                        $batch->remaining_quantity = 0;
                        $batch->save();
                    }
                }
                
                $item->stock_level -= $validated['quantity'];
            } else {
                $item->stock_level += $validated['quantity'];
            }
        }
        
        $item->save();
        
        $transaction->balance_stock = $item->stock_level;
        $transaction->save();

        return response()->json(['message' => 'Transaction recorded', 'transaction' => $transaction->load('user', 'officer')], 201);
    }

    public function show(string $id)
    {
        return response()->json(\App\Models\LogisticTransaction::with(['logisticItem', 'officer'])->findOrFail($id));
    }

    public function update(Request $request, string $id)
    {
        // Transactions usually shouldn't be updated directly, but leaving stub
        return response()->json(['message' => 'Not allowed'], 403);
    }

    public function destroy(string $id)
    {
        return response()->json(['message' => 'Not allowed'], 403);
    }
}
