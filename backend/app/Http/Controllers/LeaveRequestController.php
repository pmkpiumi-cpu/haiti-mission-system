<?php

namespace App\Http\Controllers;

use App\Models\LeaveRequest;
use App\Models\Officer;
use Illuminate\Http\Request;

class LeaveRequestController extends Controller
{
    public function index()
    {
        return response()->json(LeaveRequest::with(['officer', 'approver'])->orderBy('created_at', 'desc')->get());
    }

    public function store(Request $request)
    {
        $request->validate([
            'officer_id' => 'required|exists:officers,id',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'type' => 'required|string',
            'reason' => 'nullable|string',
        ]);

        $leave = LeaveRequest::create($request->all());

        return response()->json($leave, 201);
    }

    public function show($id)
    {
        return response()->json(LeaveRequest::with(['officer', 'approver'])->findOrFail($id));
    }

    public function update(Request $request, $id)
    {
        $leave = LeaveRequest::findOrFail($id);
        $leave->update($request->all());
        return response()->json($leave);
    }

    public function destroy($id)
    {
        LeaveRequest::findOrFail($id)->delete();
        return response()->json(['message' => 'Deleted successfully']);
    }

    public function updateStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|in:Approved,Rejected,Pending'
        ]);

        $leave = LeaveRequest::findOrFail($id);
        $leave->status = $request->status;
        $leave->approved_by = $request->user()->id;
        $leave->save();

        // Update officer's on_leave status if approved and currently active
        if ($request->status === 'Approved') {
            $today = \Carbon\Carbon::now()->startOfDay();
            $startDate = \Carbon\Carbon::parse($leave->start_date)->startOfDay();
            $endDate = \Carbon\Carbon::parse($leave->end_date)->startOfDay();
            
            if ($today->between($startDate, $endDate)) {
                $leave->officer->update(['on_leave' => true]);
            }
        }

        return response()->json($leave);
    }
}
