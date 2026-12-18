<?php

namespace App\Http\Controllers;

use App\Models\Officer;
use App\Models\MedicalRecord;
use Illuminate\Http\Request;

class OfficerMedicalRecordController extends Controller
{
    public function index($officerId)
    {
        $officer = Officer::findOrFail($officerId);
        return response()->json($officer->medicalRecords()->orderBy('date_administered', 'desc')->get());
    }

    public function store(Request $request, $officerId)
    {
        $request->validate([
            'type' => 'required|string',
            'date_administered' => 'required|date',
            'next_due_date' => 'nullable|date',
            'status' => 'nullable|string',
            'notes' => 'nullable|string',
        ]);

        $officer = Officer::findOrFail($officerId);

        $record = $officer->medicalRecords()->create($request->all());

        return response()->json($record, 201);
    }

    public function destroy($officerId, $id)
    {
        $record = MedicalRecord::where('officer_id', $officerId)->findOrFail($id);
        $record->delete();

        return response()->json(['message' => 'Record deleted']);
    }
}
