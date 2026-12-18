<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class VehicleController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        return response()->json(\App\Models\Vehicle::orderBy('created_at', 'desc')->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'vehicle_number' => 'required|string|unique:vehicles',
            'current_mileage' => 'integer|default:0',
            'next_service_mileage' => 'nullable|integer',
            'chassis_number' => 'nullable|string',
            'engine_number' => 'nullable|string',
            'make' => 'nullable|string',
            'class_of_vehicle' => 'nullable|string',
            'type_of_body' => 'nullable|string',
            'colour' => 'nullable|string',
            'year_of_manufacture' => 'nullable|integer',
            'fuel_type' => 'nullable|string',
        ]);
        
        $validated['status'] = 'In';

        $vehicle = \App\Models\Vehicle::create($validated);
        return response()->json(['message' => 'Vehicle registered', 'vehicle' => $vehicle], 201);
    }

    public function show(string $id)
    {
        return response()->json(\App\Models\Vehicle::findOrFail($id));
    }

    public function update(Request $request, string $id)
    {
        $vehicle = \App\Models\Vehicle::findOrFail($id);

        // Gate Pass Logic (In/Out)
        if ($request->has('action')) {
            if ($request->action === 'out') {
                $request->validate([
                    'current_driver' => 'required|string',
                    'destination' => 'required|string',
                    'current_mileage' => 'required|integer' // Mileage Out
                ]);
                $vehicle->update([
                    'status' => 'Out',
                    'current_driver' => $request->current_driver,
                    'destination' => $request->destination,
                    'current_mileage' => $request->current_mileage,
                    'last_out_time' => now()
                ]);
                return response()->json(['message' => 'Gate Pass Issued (OUT)', 'vehicle' => $vehicle]);
            }
            if ($request->action === 'in') {
                $request->validate([
                    'current_mileage' => 'required|integer' // Mileage In
                ]);
                $vehicle->update([
                    'status' => 'In',
                    'current_driver' => null,
                    'destination' => null,
                    'current_mileage' => $request->current_mileage,
                    'last_in_time' => now()
                ]);
                return response()->json(['message' => 'Gate Pass Closed (IN)', 'vehicle' => $vehicle]);
            }
            if ($request->action === 'service') {
                $request->validate(['next_service_mileage' => 'required|integer']);
                $vehicle->update(['next_service_mileage' => $request->next_service_mileage]);
                return response()->json(['message' => 'Service interval updated', 'vehicle' => $vehicle]);
            }
        }

        // Standard Update
        $validated = $request->validate([
            'vehicle_number' => 'required|string|unique:vehicles,vehicle_number,'.$vehicle->id,
            'current_mileage' => 'integer',
            'next_service_mileage' => 'nullable|integer',
            'chassis_number' => 'nullable|string',
            'engine_number' => 'nullable|string',
            'make' => 'nullable|string',
            'class_of_vehicle' => 'nullable|string',
            'type_of_body' => 'nullable|string',
            'colour' => 'nullable|string',
            'year_of_manufacture' => 'nullable|integer',
            'fuel_type' => 'nullable|string',
        ]);

        $vehicle->update($validated);
        return response()->json(['message' => 'Vehicle updated', 'vehicle' => $vehicle]);
    }

    public function destroy(string $id)
    {
        $vehicle = \App\Models\Vehicle::findOrFail($id);
        $vehicle->delete();
        return response()->json(['message' => 'Vehicle removed from fleet']);
    }
}
