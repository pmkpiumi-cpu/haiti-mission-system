<?php

namespace App\Http\Controllers;

use App\Models\Generator;
use App\Models\GeneratorLog;
use App\Models\GeneratorService;
use Illuminate\Http\Request;

class GeneratorController extends Controller
{
    public function index()
    {
        return response()->json(Generator::with(['logs', 'services'])->get());
    }

    public function show($id)
    {
        return response()->json(Generator::with(['logs', 'services'])->findOrFail($id));
    }

    public function storeLog(Request $request, $id)
    {
        $request->validate([
            'date' => 'required|date',
            'running_hours_added' => 'required|numeric|min:0',
            'fuel_issued_liters' => 'required|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        $generator = Generator::findOrFail($id);

        if ($request->fuel_issued_liters > 0) {
            $fuelType = 'Diesel'; // Generators usually use Diesel
            $lots = \App\Models\FuelLot::where('status', 'Active')
                ->where('fuel_type', $fuelType)
                ->where('quantity_remaining', '>', 0)
                ->orderBy('date_received', 'asc')
                ->get();
                
            $totalAvailable = $lots->sum('quantity_remaining');
            
            if ($totalAvailable < $request->fuel_issued_liters) {
                return response()->json(['message' => "Not enough {$fuelType} in stock. Available: {$totalAvailable}L"], 400);
            }

            // Deduct from lots
            $remainingToDeduct = $request->fuel_issued_liters;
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
                    'reference_type' => 'Generator',
                    'reference_id' => $generator->id,
                    'quantity_issued' => $deduct,
                    'issued_date' => $request->date,
                    'issued_by' => $request->user()->id ?? null
                ]);
                
                $remainingToDeduct -= $deduct;
            }
        }

        $log = $generator->logs()->create([
            'date' => $request->date,
            'running_hours_added' => $request->running_hours_added,
            'fuel_issued_liters' => $request->fuel_issued_liters,
            'notes' => $request->notes,
            'logged_by' => $request->user()->id ?? null
        ]);

        $generator->increment('total_running_hours', $request->running_hours_added);

        return response()->json($log, 201);
    }

    public function storeService(Request $request, $id)
    {
        $request->validate([
            'service_date' => 'required|date',
            'hours_at_service' => 'required|numeric|min:0',
            'description' => 'required|string',
            'performed_by' => 'nullable|string',
        ]);

        $generator = Generator::findOrFail($id);

        $service = $generator->services()->create([
            'service_date' => $request->service_date,
            'hours_at_service' => $request->hours_at_service,
            'description' => $request->description,
            'performed_by' => $request->performed_by,
        ]);

        // If it was under maintenance, it might be operational now
        if ($generator->status === 'Under Maintenance') {
            $generator->update(['status' => 'Operational']);
        }

        return response()->json($service, 201);
    }

    public function updateStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|string|in:Operational,Under Maintenance,Faulty',
        ]);

        $generator = Generator::findOrFail($id);
        $generator->update(['status' => $request->status]);

        return response()->json($generator);
    }
}
