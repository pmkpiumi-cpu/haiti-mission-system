<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Officer;
use App\Models\Weapon;
use App\Models\Vehicle;
use App\Models\Generator;
use App\Models\CommunicationItem;
use App\Models\LogisticItem;
use App\Models\LogisticTransaction;
use App\Models\FuelLot;
use App\Models\FuelTransaction;
use App\Models\RationItem;
use App\Models\RationIssue;
use App\Models\UnRationItem;
use App\Models\UnRationIssue;
use App\Models\OfficerMovement;
use App\Models\DutyLocation;
use App\Models\DutyRoster;
use App\Models\DutyLog;
use Carbon\Carbon;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $officerId = $request->query('officer_id');

        // Detailed Officer Inspection View
        if ($officerId) {
            $officer = Officer::find($officerId);
            if (!$officer) return response()->json(['message' => 'Officer not found'], 404);

            $weapons = Weapon::where('officer_id', $officerId)->where('is_issued', true)->get();
            $items = LogisticTransaction::where('officer_id', $officerId)->where('is_returned', false)->with('logisticItem')->get();
            
            $vehicles = Vehicle::where('current_driver', $officer->name)->get();

            $commItems = [];
            if (Schema::hasTable('communication_items')) {
                $commItems = CommunicationItem::where('officer_id', $officerId)->where('is_issued', true)->get();
            }

            return response()->json([
                'officer' => $officer,
                'weapons' => $weapons,
                'temporary_items' => $items,
                'vehicles' => $vehicles,
                'communication_items' => $commItems
            ]);
        }

        // --- 1. PERSONNEL & CONTINGENT DEPLOYMENT ---
        $totalOfficers = Officer::count();
        $advanceCount = Officer::where('contingent_party', 'like', '%advance%')->count();
        $mainBodyCount = Officer::where('contingent_party', 'Main Body')->count();
        $arrivedCount = Officer::where('deployment_status', 'Arrived in Haiti')->count();
        $pendingCount = Officer::where('deployment_status', 'Pending Arrival')->count();
        $onLeaveCount = Officer::where('on_leave', true)->count();

        // --- 2. ARMORY & WEAPONS ---
        $totalWeapons = Weapon::count();
        $weaponsIssued = Weapon::where('is_issued', true)->count();
        $weaponsAvailable = Weapon::where('is_issued', false)->count();

        // --- 3. FLEET VEHICLES ---
        $totalVehicles = Vehicle::count();
        $vehiclesOperational = Vehicle::where('status', 'Operational')->count();
        $vehiclesMaintenance = Vehicle::where('status', '!=', 'Operational')->count();
        $vehiclesWithDriver = Vehicle::whereNotNull('current_driver')->where('current_driver', '!=', '')->count();

        // --- 4. GENERATORS & POWER GRID ---
        $totalGenerators = Generator::count();
        $generatorsOperational = Generator::where('status', 'Operational')->count();
        $generatorsMaintenance = Generator::where('status', '!=', 'Operational')->count();
        $generatorHours = (float)Generator::sum('total_running_hours');

        // --- 5. COMMUNICATION ASSETS ---
        $totalComm = 0;
        $commIssued = 0;
        $commAvailable = 0;
        if (Schema::hasTable('communication_items')) {
            $totalComm = CommunicationItem::count();
            $commIssued = CommunicationItem::where('is_issued', true)->count();
            $commAvailable = CommunicationItem::where('is_issued', false)->count();
        }

        // --- 6. LOGISTICS & CAMP EQUIPMENT ---
        $totalLogistics = 0;
        $activeLogisticIssues = 0;
        if (Schema::hasTable('logistic_items')) {
            $totalLogistics = LogisticItem::count();
            $activeLogisticIssues = LogisticTransaction::where('is_returned', false)->count();
        }

        // --- 7. FUEL STATION & BULK DEPOTS ---
        $activeFuelLots = 0;
        $totalFuelRemaining = 0;
        $dieselRemaining = 0;
        $petrolRemaining = 0;
        $totalFuelDisbursed = 0;
        if (Schema::hasTable('fuel_lots')) {
            $activeFuelLots = FuelLot::where('status', 'Active')->where('quantity_remaining', '>', 0)->count();
            $totalFuelRemaining = (float)FuelLot::where('status', 'Active')->sum('quantity_remaining');
            $dieselRemaining = (float)FuelLot::where('status', 'Active')->where('fuel_type', 'Diesel')->sum('quantity_remaining');
            $petrolRemaining = (float)FuelLot::where('status', 'Active')->where('fuel_type', 'Petrol')->sum('quantity_remaining');
        }
        if (Schema::hasTable('fuel_transactions')) {
            $totalFuelDisbursed = (float)FuelTransaction::sum('quantity_issued');
        }

        // --- 8. MESS & FOOD RATIONS RESERVE ---
        $slRationsTotal = 0;
        $slRationsInStock = 0;
        $slRationsOutOfStock = 0;
        if (Schema::hasTable('ration_items')) {
            $slRationsTotal = RationItem::count();
            $slRationsInStock = RationItem::where('stock_level', '>', 0)->count();
            $slRationsOutOfStock = $slRationsTotal - $slRationsInStock;
        }

        $unRationsTotal = 0;
        $unRationsInStock = 0;
        if (Schema::hasTable('un_ration_items')) {
            $unRationsTotal = UnRationItem::count();
            $unRationsInStock = UnRationItem::where('stock_level', '>', 0)->count();
        }

        // --- 9. RECENT ACTIVITY ACROSS ALL SECTIONS ---
        $recentMovements = OfficerMovement::with('officer')
            ->orderBy('movement_date', 'desc')
            ->orderBy('id', 'desc')
            ->take(5)
            ->get()
            ->map(function ($m) {
                return [
                    'type' => 'movement',
                    'section' => 'Personnel',
                    'title' => 'Officer Deployment Transfer',
                    'description' => ($m->officer ? ($m->officer->rank . ' ' . $m->officer->name) : 'Officer') . ' → ' . $m->to_location,
                    'date' => $m->movement_date,
                    'stage' => $m->operational_stage,
                ];
            });

        $recentRations = RationIssue::with('item')
            ->orderBy('issued_date', 'desc')
            ->orderBy('id', 'desc')
            ->take(5)
            ->get()
            ->map(function ($r) {
                return [
                    'type' => 'ration',
                    'section' => 'Mess & Rations',
                    'title' => 'Kitchen Deduction',
                    'description' => ($r->item ? $r->item->name : 'Item') . ' (-' . (float)$r->quantity . ' ' . ($r->item->unit ?? 'Nos') . ')',
                    'date' => $r->issued_date,
                ];
            });

        $recentFuel = FuelTransaction::with(['fuelLot'])
            ->orderBy('issued_date', 'desc')
            ->orderBy('id', 'desc')
            ->take(5)
            ->get()
            ->map(function ($f) {
                return [
                    'type' => 'fuel',
                    'section' => 'Fuel Station',
                    'title' => 'Fleet Fueling Dispatched',
                    'description' => $f->reference_type . ' #' . $f->reference_id . ' (+' . (float)$f->quantity_issued . ' L ' . ($f->fuelLot->fuel_type ?? 'Fuel') . ')',
                    'date' => $f->issued_date,
                ];
            });

        $recentDutyLogs = collect();
        $dutyPostsCount = 0;
        $onDutyCount = 0;
        if (Schema::hasTable('duty_locations') && Schema::hasTable('duty_rosters')) {
            $dutyPostsCount = DutyLocation::where('is_active', true)->count();
            $onDutyCount = DutyRoster::where('duty_date', Carbon::today()->toDateString())->where('status', 'on_duty')->count();
        }
        if (Schema::hasTable('duty_logs')) {
            $recentDutyLogs = DutyLog::orderBy('log_time', 'desc')
                ->take(5)
                ->get()
                ->map(function ($l) {
                    return [
                        'type' => 'duty',
                        'section' => 'Duty Roster',
                        'title' => ucwords(str_replace('_', ' ', $l->log_type)),
                        'description' => ($l->location_name ? "{$l->location_name}: " : "") . substr($l->description, 0, 70) . (strlen($l->description) > 70 ? '...' : ''),
                        'date' => Carbon::parse($l->log_time)->format('Y-m-d H:i'),
                    ];
                });
        }

        $activityStream = $recentMovements->concat($recentRations)->concat($recentFuel)->concat($recentDutyLogs)->sortByDesc('date')->values()->take(8);

        return response()->json([
            // Backward-compatible root properties
            'total_officers' => $totalOfficers,
            'total_weapons' => $totalWeapons,
            'total_vehicles' => $totalVehicles,
            'total_comm_items' => $totalComm,

            // Comprehensive Section Breakdowns
            'sections' => [
                'personnel' => [
                    'total' => $totalOfficers,
                    'advance' => $advanceCount,
                    'main_body' => $mainBodyCount,
                    'arrived' => $arrivedCount,
                    'pending' => $pendingCount,
                    'on_leave' => $onLeaveCount,
                ],
                'armory' => [
                    'total' => $totalWeapons,
                    'issued' => $weaponsIssued,
                    'available' => $weaponsAvailable,
                ],
                'vehicles' => [
                    'total' => $totalVehicles,
                    'operational' => $vehiclesOperational,
                    'maintenance' => $vehiclesMaintenance,
                    'assigned_drivers' => $vehiclesWithDriver,
                ],
                'generators' => [
                    'total' => $totalGenerators,
                    'operational' => $generatorsOperational,
                    'maintenance' => $generatorsMaintenance,
                    'total_running_hours' => round($generatorHours, 1),
                ],
                'communication' => [
                    'total' => $totalComm,
                    'issued' => $commIssued,
                    'available' => $commAvailable,
                ],
                'logistics' => [
                    'total_items' => $totalLogistics,
                    'active_issues' => $activeLogisticIssues,
                ],
                'fuel' => [
                    'active_lots' => $activeFuelLots,
                    'total_remaining' => round($totalFuelRemaining, 2),
                    'diesel_remaining' => round($dieselRemaining, 2),
                    'petrol_remaining' => round($petrolRemaining, 2),
                    'total_disbursed' => round($totalFuelDisbursed, 2),
                ],
                'mess' => [
                    'sl_total' => $slRationsTotal,
                    'sl_in_stock' => $slRationsInStock,
                    'sl_out_of_stock' => $slRationsOutOfStock,
                    'un_total' => $unRationsTotal,
                    'un_in_stock' => $unRationsInStock,
                ],
                'duty_roster' => [
                    'total_posts' => $dutyPostsCount,
                    'on_duty' => $onDutyCount,
                    'coverage' => $dutyPostsCount > 0 ? round(($onDutyCount / $dutyPostsCount) * 100) : 0,
                ],
            ],

            'recent_activity' => $activityStream
        ]);
    }
}
