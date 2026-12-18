<?php

namespace App\Http\Controllers;

use App\Models\Vehicle;
use Illuminate\Http\Request;

class VehicleProfileController extends Controller
{
    public function show($id)
    {
        $vehicle = Vehicle::with([
            'fuelLogs' => function($q) { $q->orderBy('date', 'desc'); },
            'serviceRepairs' => function($q) { $q->orderBy('date', 'desc'); },
            'duties' => function($q) { $q->orderBy('departure_time', 'desc'); },
            'documents' => function($q) { $q->orderBy('expiry_date', 'asc'); }
        ])->findOrFail($id);

        return response()->json($vehicle);
    }

    public function storeFuel(Request $request, $id)
    {
        $data = $request->validate([
            'date' => 'required|date',
            'liters' => 'required|numeric|min:0.1',
            'current_mileage' => 'required|integer',
            'driver' => 'nullable|string',
            'notes' => 'nullable|string',
        ]);
        
        $vehicle = Vehicle::findOrFail($id);
        $fuelType = $vehicle->fuel_type ?? 'Diesel';
        $data['fuel_type'] = $fuelType;
        
        // Find active fuel lots
        $lots = \App\Models\FuelLot::where('status', 'Active')
            ->where('fuel_type', $fuelType)
            ->where('quantity_remaining', '>', 0)
            ->orderBy('date_received', 'asc')
            ->get();
            
        $totalAvailable = $lots->sum('quantity_remaining');
        
        if ($totalAvailable < $data['liters']) {
            return response()->json(['message' => "Not enough {$fuelType} in stock. Available: {$totalAvailable}L"], 400);
        }
        
        $log = $vehicle->fuelLogs()->create($data);

        // Deduct from lots
        $remainingToDeduct = $data['liters'];
        foreach ($lots as $lot) {
            if ($remainingToDeduct <= 0) break;
            
            $deduct = min($lot->quantity_remaining, $remainingToDeduct);
            
            $lot->quantity_remaining -= $deduct;
            if ($lot->quantity_remaining <= 0) {
                $lot->status = 'Depleted';
            }
            $lot->save();
            
            \App\Models\FuelTransaction::create([
                'fuel_lot_id' => $lot->id,
                'reference_type' => 'Vehicle',
                'reference_id' => $vehicle->id,
                'quantity_issued' => $deduct,
                'issued_date' => $data['date'],
                'issued_by' => $request->user()->id ?? null
            ]);
            
            $remainingToDeduct -= $deduct;
        }

        // Update vehicle's current mileage if it's higher
        if ($request->current_mileage > $vehicle->current_mileage) {
            $vehicle->update(['current_mileage' => $request->current_mileage]);
        }

        return response()->json($log, 201);
    }

    public function updateFuel(Request $request, $id, $logId)
    {
        $vehicle = Vehicle::findOrFail($id);
        $log = $vehicle->fuelLogs()->findOrFail($logId);
        
        $log->update($request->validate([
            'date' => 'required|date',
            'liters' => 'required|numeric',
            'current_mileage' => 'required|integer',
            'driver' => 'nullable|string',
            'notes' => 'nullable|string',
            'fuel_type' => 'nullable|string'
        ]));

        if ($request->current_mileage > $vehicle->current_mileage) {
            $vehicle->update(['current_mileage' => $request->current_mileage]);
        }

        return response()->json($log);
    }

    public function destroyFuel($id, $logId)
    {
        $vehicle = Vehicle::findOrFail($id);
        $log = $vehicle->fuelLogs()->findOrFail($logId);
        $log->delete();

        return response()->json(['message' => 'Deleted']);
    }

    public function storeService(Request $request, $id)
    {
        $vehicle = Vehicle::findOrFail($id);
        $service = $vehicle->serviceRepairs()->create($request->validate([
            'date' => 'required|date',
            'type' => 'required|in:Service,Repair,Breakdown,Other',
            'description' => 'required|string',
            'cost' => 'required|numeric',
            'garage' => 'nullable|string',
            'current_mileage' => 'required|integer',
            'next_due_mileage' => 'nullable|integer',
        ]));
        if ($request->current_mileage > $vehicle->current_mileage) {
            $vehicle->update(['current_mileage' => $request->current_mileage]);
        }
        if ($request->next_due_mileage) {
            $vehicle->update(['next_service_mileage' => $request->next_due_mileage]);
        }
        return response()->json($service, 201);
    }

    public function storeDuty(Request $request, $id)
    {
        $vehicle = Vehicle::findOrFail($id);
        $duty = $vehicle->duties()->create($request->validate([
            'departure_time' => 'required|date',
            'driver' => 'required|string',
            'destination' => 'required|string',
            'purpose' => 'nullable|string',
            'start_mileage' => 'required|integer',
        ]));
        // Update vehicle status
        $vehicle->update([
            'status' => 'Out',
            'current_driver' => $request->driver,
            'destination' => $request->destination,
            'current_mileage' => $request->start_mileage,
            'last_out_time' => $request->departure_time
        ]);
        return response()->json($duty, 201);
    }

    public function completeDuty(Request $request, $id, $dutyId)
    {
        $vehicle = Vehicle::findOrFail($id);
        $duty = $vehicle->duties()->findOrFail($dutyId);
        
        $validated = $request->validate([
            'arrival_time' => 'required|date',
            'end_mileage' => 'required|integer',
        ]);

        $duty->update($validated);
        
        // Update vehicle status
        $vehicle->update([
            'status' => 'In',
            'current_driver' => null,
            'destination' => null,
            'current_mileage' => $request->end_mileage,
            'last_in_time' => $request->arrival_time
        ]);

        return response()->json($duty);
    }

    public function storeDocument(Request $request, $id)
    {
        $vehicle = Vehicle::findOrFail($id);
        $doc = $vehicle->documents()->create($request->validate([
            'type' => 'required|in:Insurance,Revenue License,Emission Test,Other',
            'document_number' => 'nullable|string',
            'issue_date' => 'nullable|date',
            'expiry_date' => 'required|date',
            'notes' => 'nullable|string',
        ]));
        return response()->json($doc, 201);
    }
}
