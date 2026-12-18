<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class WeaponController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = \App\Models\Weapon::with('officer');
        if ($request->has('category')) {
            $query->where('category', $request->category);
        }
        return response()->json($query->orderBy('created_at', 'desc')->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'type' => 'required|string',
            'category' => 'required|string|in:Weapon,Ammunition',
            'butt_number' => 'nullable|string',
            'serial_number' => 'nullable|string',
            'lot_number' => 'nullable|string',
            'stock' => 'integer|default:0'
        ]);

        $weapon = \App\Models\Weapon::create($validated);
        return response()->json(['message' => 'Asset registered', 'weapon' => $weapon], 201);
    }

    public function show(string $id)
    {
        return response()->json(\App\Models\Weapon::with('officer')->findOrFail($id));
    }

    public function update(Request $request, string $id)
    {
        $weapon = \App\Models\Weapon::findOrFail($id);
        
        // Custom logic for issue/return
        if ($request->has('action')) {
            if ($request->action === 'issue') {
                $request->validate(['officer_id' => 'required|exists:officers,id']);
                $weapon->update([
                    'is_issued' => true,
                    'officer_id' => $request->officer_id,
                    'issued_at' => now()
                ]);
                return response()->json(['message' => 'Asset issued successfully', 'weapon' => $weapon]);
            }
            if ($request->action === 'return') {
                $weapon->update([
                    'is_issued' => false,
                    'officer_id' => null,
                    'issued_at' => null
                ]);
                return response()->json(['message' => 'Asset returned successfully', 'weapon' => $weapon]);
            }
            if ($request->action === 'update_ammo') {
                $request->validate(['stock' => 'required|integer']);
                $weapon->update(['stock' => $request->stock]);
                return response()->json(['message' => 'Ammunition stock updated', 'weapon' => $weapon]);
            }
        }

        // Standard update
        $validated = $request->validate([
            'type' => 'required|string',
            'butt_number' => 'nullable|string',
            'serial_number' => 'nullable|string',
            'lot_number' => 'nullable|string',
            'stock' => 'integer'
        ]);

        $weapon->update($validated);
        return response()->json(['message' => 'Asset updated successfully', 'weapon' => $weapon]);
    }

    public function destroy(string $id)
    {
        $weapon = \App\Models\Weapon::findOrFail($id);
        $weapon->delete();
        return response()->json(['message' => 'Asset destroyed']);
    }
}
