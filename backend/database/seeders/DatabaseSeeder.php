<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $roles = ['super_admin', 'main_admin', 'logistics', 'armory', 'hr', 'top_level'];

        foreach ($roles as $role) {
            User::factory()->create([
                'name' => ucwords(str_replace('_', ' ', $role)) . ' User',
                'email' => $role . '@example.com',
                'password' => bcrypt('password'),
                'role' => $role,
            ]);
        }

        $this->call(VehicleSeeder::class);
    }
}
