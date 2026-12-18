<?php

namespace App\Http\Controllers;

use App\Models\FuelLot;
use App\Models\FuelTransaction;
use Illuminate\Http\Request;

class FuelController extends Controller
{
    public function getLots()
    {
        return response()->json(FuelLot::orderBy('date_received', 'desc')->get());
    }

    public function storeLot(Request $request)
    {
        $data = $request->validate([
            'date_received' => 'required|date',
            'fuel_type' => 'required|string',
            'reference_no' => 'nullable|string',
            'quantity_received' => 'required|numeric|min:0',
            'unit_price' => 'required|numeric|min:0',
        ]);

        $data['quantity_remaining'] = $data['quantity_received'];
        $data['status'] = 'Active';

        $lot = FuelLot::create($data);
        return response()->json($lot, 201);
    }

    public function destroyLot($id)
    {
        $lot = FuelLot::findOrFail($id);
        FuelTransaction::where('fuel_lot_id', $lot->id)->delete();
        $lot->delete();

        return response()->json(['message' => 'Fuel lot deleted successfully.']);
    }

    public function getTransactions()
    {
        $transactions = FuelTransaction::with(['fuelLot', 'issuedBy'])->orderBy('issued_date', 'desc')->orderBy('created_at', 'desc')->get();
        // Load relationships dynamically based on reference_type
        foreach ($transactions as $t) {
            if ($t->reference_type === 'Vehicle') {
                $t->reference = \App\Models\Vehicle::find($t->reference_id);
            } else if ($t->reference_type === 'Generator') {
                $t->reference = \App\Models\Generator::find($t->reference_id);
            }
        }
        return response()->json($transactions);
    }

    public function getTargets()
    {
        $vehicles = \App\Models\Vehicle::orderBy('vehicle_number', 'asc')->get([
            'id', 'vehicle_number', 'make', 'class_of_vehicle', 'fuel_type', 'current_driver', 'current_mileage', 'status'
        ]);
        $generators = \App\Models\Generator::orderBy('serial_number', 'asc')->get([
            'id', 'serial_number', 'type', 'status', 'total_running_hours', 'container_number'
        ]);

        return response()->json([
            'vehicles' => $vehicles,
            'generators' => $generators
        ]);
    }

    public function issueFuel(Request $request)
    {
        $validated = $request->validate([
            'target_type' => 'required|in:Vehicle,Generator',
            'target_id' => 'required|integer',
            'liters' => 'required|numeric|min:0.01',
            'date' => 'required|date',
            'current_mileage' => 'nullable|numeric|min:0',
            'running_hours_added' => 'nullable|numeric|min:0',
            'driver' => 'nullable|string|max:255',
            'notes' => 'nullable|string|max:500',
        ]);

        $liters = round((float)$validated['liters'], 2);
        $date = $validated['date'];
        $notes = $validated['notes'] ?? null;
        $userId = $request->user()->id ?? null;

        if ($validated['target_type'] === 'Vehicle') {
            $vehicle = \App\Models\Vehicle::findOrFail($validated['target_id']);
            $fuelType = $vehicle->fuel_type ?: 'Diesel';

            $lots = FuelLot::where('status', 'Active')
                ->where('fuel_type', $fuelType)
                ->where('quantity_remaining', '>', 0)
                ->orderBy('date_received', 'asc')
                ->get();

            $totalAvailable = round((float)$lots->sum('quantity_remaining'), 2);
            if ($totalAvailable < $liters) {
                return response()->json([
                    'message' => "Insufficient {$fuelType} stock. Available: {$totalAvailable}L, requested: {$liters}L."
                ], 422);
            }

            $vehicle->fuelLogs()->create([
                'date' => $date,
                'liters' => $liters,
                'current_mileage' => $validated['current_mileage'] ?? $vehicle->current_mileage,
                'driver' => $validated['driver'] ?? $vehicle->current_driver,
                'notes' => $notes,
                'fuel_type' => $fuelType,
            ]);

            if (!empty($validated['current_mileage']) && $validated['current_mileage'] > $vehicle->current_mileage) {
                $vehicle->current_mileage = $validated['current_mileage'];
                $vehicle->save();
            }

            $remainingToDeduct = $liters;
            foreach ($lots as $lot) {
                if ($remainingToDeduct <= 0) break;

                $deduct = min((float)$lot->quantity_remaining, $remainingToDeduct);
                $lot->quantity_remaining = round((float)$lot->quantity_remaining - $deduct, 2);
                if ($lot->quantity_remaining <= 0) {
                    $lot->status = 'Depleted';
                }
                $lot->save();

                FuelTransaction::create([
                    'fuel_lot_id' => $lot->id,
                    'reference_type' => 'Vehicle',
                    'reference_id' => $vehicle->id,
                    'quantity_issued' => $deduct,
                    'issued_date' => $date,
                    'issued_by' => $userId,
                ]);

                $remainingToDeduct = round($remainingToDeduct - $deduct, 2);
            }

            return response()->json([
                'message' => "Successfully issued {$liters}L of {$fuelType} to Vehicle {$vehicle->vehicle_number}.",
                'target' => $vehicle
            ], 200);

        } else {
            $generator = \App\Models\Generator::findOrFail($validated['target_id']);
            $fuelType = 'Diesel';

            $lots = FuelLot::where('status', 'Active')
                ->where('fuel_type', $fuelType)
                ->where('quantity_remaining', '>', 0)
                ->orderBy('date_received', 'asc')
                ->get();

            $totalAvailable = round((float)$lots->sum('quantity_remaining'), 2);
            if ($totalAvailable < $liters) {
                return response()->json([
                    'message' => "Insufficient {$fuelType} stock. Available: {$totalAvailable}L, requested: {$liters}L."
                ], 422);
            }

            $hoursAdded = !empty($validated['running_hours_added']) ? (float)$validated['running_hours_added'] : 0;

            $generator->logs()->create([
                'date' => $date,
                'running_hours_added' => $hoursAdded,
                'fuel_issued_liters' => $liters,
                'notes' => $notes,
                'logged_by' => $userId,
            ]);

            if ($hoursAdded > 0) {
                $generator->total_running_hours = (float)$generator->total_running_hours + $hoursAdded;
                $generator->save();
            }

            $remainingToDeduct = $liters;
            foreach ($lots as $lot) {
                if ($remainingToDeduct <= 0) break;

                $deduct = min((float)$lot->quantity_remaining, $remainingToDeduct);
                $lot->quantity_remaining = round((float)$lot->quantity_remaining - $deduct, 2);
                if ($lot->quantity_remaining <= 0) {
                    $lot->status = 'Depleted';
                }
                $lot->save();

                FuelTransaction::create([
                    'fuel_lot_id' => $lot->id,
                    'reference_type' => 'Generator',
                    'reference_id' => $generator->id,
                    'quantity_issued' => $deduct,
                    'issued_date' => $date,
                    'issued_by' => $userId,
                ]);

                $remainingToDeduct = round($remainingToDeduct - $deduct, 2);
            }

            return response()->json([
                'message' => "Successfully issued {$liters}L of Diesel to Generator {$generator->serial_number}.",
                'target' => $generator
            ], 200);
        }
    }
}
