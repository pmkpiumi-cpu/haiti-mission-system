<?php

namespace App\Http\Controllers;

use App\Models\WeaponIssue;
use App\Models\Weapon;
use Illuminate\Http\Request;

class WeaponIssueController extends Controller
{
    public function index()
    {
        return response()->json(WeaponIssue::with(['weapon', 'officer', 'issuer'])->orderBy('created_at', 'desc')->get());
    }

    public function store(Request $request)
    {
        $request->validate([
            'weapon_id' => 'required|exists:weapons,id',
            'officer_id' => 'required|exists:officers,id',
            'ammo_issued' => 'required|integer|min:0',
            'notes' => 'nullable|string',
        ]);

        $weapon = Weapon::findOrFail($request->weapon_id);
        
        if ($weapon->is_issued) {
            return response()->json(['message' => 'Weapon is already issued'], 400);
        }

        $issue = WeaponIssue::create([
            'weapon_id' => $request->weapon_id,
            'officer_id' => $request->officer_id,
            'issued_at' => now(),
            'ammo_issued' => $request->ammo_issued,
            'notes' => $request->notes,
            'issued_by' => $request->user()->id ?? null,
        ]);

        $weapon->update([
            'is_issued' => true,
            'officer_id' => $request->officer_id,
            'issued_at' => now()
        ]);

        return response()->json($issue->load(['weapon', 'officer', 'issuer']), 201);
    }

    public function update(Request $request, $id)
    {
        $request->validate([
            'ammo_returned' => 'required|integer|min:0',
            'notes' => 'nullable|string',
        ]);

        $issue = WeaponIssue::findOrFail($id);
        
        if ($issue->returned_at !== null) {
            return response()->json(['message' => 'Weapon already returned'], 400);
        }

        $issue->update([
            'returned_at' => now(),
            'ammo_returned' => $request->ammo_returned,
            'notes' => $request->notes,
        ]);

        $issue->weapon->update([
            'is_issued' => false,
            'officer_id' => null,
            'issued_at' => null
        ]);

        return response()->json($issue->load(['weapon', 'officer', 'issuer']));
    }
}
