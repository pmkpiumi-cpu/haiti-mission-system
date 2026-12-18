<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index()
    {
        return response()->json(\App\Models\User::with('officer')->orderBy('created_at', 'desc')->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|string|email|max:255|unique:users',
            'role' => 'required|string|in:super_admin,main_admin,hr,logistics,armory,comm,mess,top_level,admin,system_admin',
            'officer_id' => 'required|exists:officers,id'
        ]);

        $officer = \App\Models\Officer::findOrFail($validated['officer_id']);
        $validated['name'] = $officer->name;
        
        $newPassword = 'Mission@' . rand(1000, 9999);
        $validated['password'] = $newPassword;

        $user = \App\Models\User::create($validated);
        return response()->json([
            'message' => 'User created successfully', 
            'user' => $user->load('officer'),
            'generated_password' => $newPassword
        ], 201);
    }

    public function show(string $id)
    {
        return response()->json(\App\Models\User::findOrFail($id));
    }

    public function update(Request $request, string $id)
    {
        $user = \App\Models\User::findOrFail($id);
        
        $validated = $request->validate([
            'email' => 'sometimes|required|string|email|max:255|unique:users,email,'.$user->id,
            'password' => 'nullable|string|min:8',
            'role' => 'sometimes|required|string|in:super_admin,main_admin,hr,logistics,armory,comm,mess,top_level,admin,system_admin',
            'officer_id' => 'sometimes|required|exists:officers,id'
        ]);

        if (!empty($validated['officer_id'])) {
            $officer = \App\Models\Officer::findOrFail($validated['officer_id']);
            $validated['name'] = $officer->name;
        }

        if (empty($validated['password'])) {
            unset($validated['password']);
        }

        $user->update($validated);
        return response()->json(['message' => 'User updated successfully', 'user' => $user->load('officer')]);
    }

    public function destroy(Request $request, string $id)
    {
        $user = \App\Models\User::findOrFail($id);
        
        // Prevent deleting oneself
        if ($user->id === $request->user()->id) {
            return response()->json(['message' => 'Cannot delete your own account'], 400);
        }
        
        $user->delete();
        return response()->json(['message' => 'User deleted successfully']);
    }

    public function resetPassword(Request $request, string $id)
    {
        $user = \App\Models\User::findOrFail($id);
        
        // Reset to a default secure password or generate a random one
        $newPassword = 'Mission@' . rand(1000, 9999);
        
        $user->update([
            'password' => $newPassword
        ]);

        return response()->json([
            'message' => 'Password reset successfully',
            'new_password' => $newPassword
        ]);
    }
}
