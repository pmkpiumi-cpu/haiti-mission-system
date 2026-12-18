<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Officer;

class SuperAdminSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $officer = Officer::first();

        if ($officer) {
            // Delete all current users
            User::truncate();

            // Create new super admin
            User::create([
                'name' => $officer->name,
                'email' => 'admin@haitimission.com',
                'password' => 'Admin@123', // Will be hashed automatically by User model casts
                'role' => 'super_admin',
                'officer_id' => $officer->id
            ]);
            
            echo "Successfully deleted old users and created new super admin mapped to Officer: " . $officer->name . "\n";
            echo "Email: admin@haitimission.com\n";
            echo "Password: Admin@123\n";
        } else {
            echo "ERROR: No Officers found in the database! Please create an Officer from the frontend first.\n";
        }
    }
}
