<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\DutyLocation;
use App\Models\DutyRoster;
use App\Models\DutyLog;
use App\Models\Officer;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;

class DutyLocationSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Create Duty Officer User
        $officer = Officer::first();
        $dutyUser = User::firstOrCreate(
            ['email' => 'duty@haitimission.com'],
            [
                'name' => 'CONTINGENT DUTY OFFICER (OPS DESK)',
                'password' => '19930626@Piumi',
                'role' => 'duty_officer',
                'officer_id' => $officer ? $officer->id : null,
            ]
        );

        // 2. Standard Duty Locations / Posts
        $locations = [
            [
                'name' => 'Main Gate (Access Control Point / ACP)',
                'code' => 'ACP-01',
                'category' => 'guard_point',
                'default_shift_hours' => 4,
                'required_rank_level' => 'Trooper / NCO',
                'requires_weapon' => true,
                'requires_radio' => true,
                'location_description' => 'Main entry barrier, vehicle screening bay & pedestrian access',
                'order' => 1,
            ],
            [
                'name' => 'Sentry Tower 01 (North Perimeter)',
                'code' => 'TWR-01',
                'category' => 'guard_point',
                'default_shift_hours' => 4,
                'required_rank_level' => 'Trooper',
                'requires_weapon' => true,
                'requires_radio' => true,
                'location_description' => 'Elevated watchtower overlooking northern sector & approach road',
                'order' => 2,
            ],
            [
                'name' => 'Sentry Tower 02 (East Boundary)',
                'code' => 'TWR-02',
                'category' => 'guard_point',
                'default_shift_hours' => 4,
                'required_rank_level' => 'Trooper',
                'requires_weapon' => true,
                'requires_radio' => true,
                'location_description' => 'Compound eastern perimeter wire overwatch',
                'order' => 3,
            ],
            [
                'name' => 'Sentry Tower 03 (South-West Approach)',
                'code' => 'TWR-03',
                'category' => 'guard_point',
                'default_shift_hours' => 4,
                'required_rank_level' => 'Trooper',
                'requires_weapon' => true,
                'requires_radio' => true,
                'location_description' => 'South-west corner bunker & riverbed observation point',
                'order' => 4,
            ],
            [
                'name' => 'Armory & Magazine Guard',
                'code' => 'ARM-01',
                'category' => 'guard_point',
                'default_shift_hours' => 4,
                'required_rank_level' => 'NCO',
                'requires_weapon' => true,
                'requires_radio' => true,
                'location_description' => 'Reinforced munitions depot door sentry & access verification',
                'order' => 5,
            ],
            [
                'name' => 'POL Fuel Depot & Generator Station Sentry',
                'code' => 'POL-01',
                'category' => 'guard_point',
                'default_shift_hours' => 4,
                'required_rank_level' => 'Trooper',
                'requires_weapon' => true,
                'requires_radio' => true,
                'location_description' => 'Heavy generator compound and bulk fuel storage tanks safety post',
                'order' => 6,
            ],
            [
                'name' => 'Camp Compound Foot Patrol',
                'code' => 'PTR-01',
                'category' => 'guard_point',
                'default_shift_hours' => 4,
                'required_rank_level' => 'Trooper',
                'requires_weapon' => true,
                'requires_radio' => true,
                'location_description' => 'Internal perimeter line roving patrol & sensor check',
                'order' => 7,
            ],
            [
                'name' => 'Drone Aerial Reconnaissance (UAV)',
                'code' => 'OPS-DRONE',
                'category' => 'drone',
                'default_shift_hours' => 4,
                'required_rank_level' => 'Officer / NCO',
                'requires_weapon' => true,
                'requires_radio' => true,
                'location_description' => 'DJI Matrice thermal/visual aerial surveillance flight station',
                'order' => 8,
            ],
            [
                'name' => 'Route & Convoy Security Escort',
                'code' => 'OPS-CONVOY',
                'category' => 'convoy',
                'default_shift_hours' => 6,
                'required_rank_level' => 'Officer / NCO',
                'requires_weapon' => true,
                'requires_radio' => true,
                'location_description' => 'Mobile convoy escort, UN supply run protection & road security',
                'order' => 9,
            ],
            [
                'name' => 'Quick Reaction Force (QRF Standby)',
                'code' => 'OPS-QRF',
                'category' => 'operation',
                'default_shift_hours' => 12,
                'required_rank_level' => 'Officer / NCO',
                'requires_weapon' => true,
                'requires_radio' => true,
                'location_description' => 'Armed strike section on 3-minute standby for camp emergency alarm',
                'order' => 10,
            ],
            [
                'name' => 'Contingent Duty Officer (DO)',
                'code' => 'ADM-DO',
                'category' => 'admin',
                'default_shift_hours' => 24,
                'required_rank_level' => 'Officer',
                'requires_weapon' => true,
                'requires_radio' => true,
                'location_description' => 'Overall base supervisory officer & operations room commander',
                'order' => 11,
            ],
            [
                'name' => 'Duty NCO / Orderly Sergeant',
                'code' => 'ADM-NCO',
                'category' => 'admin',
                'default_shift_hours' => 24,
                'required_rank_level' => 'NCO',
                'requires_weapon' => true,
                'requires_radio' => true,
                'location_description' => 'Sentry mounting muster parade, guard room supervisor & key custody',
                'order' => 12,
            ],
            [
                'name' => 'Night Sentry Alertness Inspection Rounds',
                'code' => 'ADM-ROUNDS',
                'category' => 'admin',
                'default_shift_hours' => 8,
                'required_rank_level' => 'Officer / NCO',
                'requires_weapon' => true,
                'requires_radio' => true,
                'location_description' => 'Physical inspection of all guard towers and perimeter wire alertness',
                'order' => 13,
            ],
            [
                'name' => 'Cookhouse & Mess Hygiene Orderly',
                'code' => 'ADM-MESS',
                'category' => 'admin',
                'default_shift_hours' => 8,
                'required_rank_level' => 'NCO',
                'requires_weapon' => false,
                'requires_radio' => false,
                'location_description' => 'Food ration meal distribution supervision & kitchen cleanliness audit',
                'order' => 14,
            ],
        ];

        $createdLocations = [];
        foreach ($locations as $loc) {
            $createdLocations[$loc['code']] = DutyLocation::updateOrCreate(
                ['code' => $loc['code']],
                $loc
            );
        }

        // 3. Seed sample duty roster for today using active Advance Party troops
        $officers = Officer::where('contingent_party', 'Advance Party')
            ->orWhere('id', '>', 0)
            ->take(20)
            ->get();

        if ($officers->count() >= 5) {
            $today = Carbon::today()->toDateString();
            
            // Standard 4-hr watch times
            $watches = [
                ['name' => '1st Watch', 'start' => '06:00', 'end' => '10:00', 'status' => 'completed'],
                ['name' => '2nd Watch', 'start' => '10:00', 'end' => '14:00', 'status' => 'completed'],
                ['name' => '3rd Watch', 'start' => '14:00', 'end' => '18:00', 'status' => 'completed'],
                ['name' => '4th Watch (First Night)', 'start' => '18:00', 'end' => '22:00', 'status' => 'on_duty'],
                ['name' => '5th Watch (Midnight)', 'start' => '22:00', 'end' => '02:00', 'status' => 'scheduled'],
                ['name' => '6th Watch (Dawn)', 'start' => '02:00', 'end' => '06:00', 'status' => 'scheduled'],
            ];

            $mainPosts = ['ACP-01', 'TWR-01', 'TWR-02', 'TWR-03', 'ARM-01', 'OPS-DRONE'];
            $officerIndex = 0;

            foreach ($mainPosts as $postCode) {
                if (!isset($createdLocations[$postCode])) continue;
                $loc = $createdLocations[$postCode];

                foreach ($watches as $w) {
                    $assignee = $officers[$officerIndex % $officers->count()];
                    $officerIndex++;

                    $roster = DutyRoster::firstOrCreate(
                        [
                            'duty_date' => $today,
                            'duty_location_id' => $loc->id,
                            'start_time' => $w['start'],
                        ],
                        [
                            'officer_id' => $assignee->id,
                            'shift_name' => "{$w['name']} ({$w['start']} - {$w['end']})",
                            'end_time' => $w['end'],
                            'status' => $w['status'],
                            'weapon_assigned' => $loc->requires_weapon ? 'T-56 Type 2 Rifle' : null,
                            'comms_callsign' => "{$loc->code}-NET",
                            'operational_notes' => 'Maintain visual scanning, report abnormal civilian gathering to Ops Desk.',
                            'created_by' => $dutyUser->id,
                        ]
                    );

                    // Add a log for on_duty
                    if ($w['status'] === 'on_duty') {
                        DutyLog::firstOrCreate(
                            [
                                'duty_roster_id' => $roster->id,
                                'log_type' => 'sentry_mounted',
                            ],
                            [
                                'log_time' => Carbon::now()->subMinutes(rand(10, 50)),
                                'location_name' => $loc->name,
                                'description' => "Sentry {$assignee->rank} {$assignee->name} mounted at {$loc->name}. Arms and radio operational.",
                                'reported_by' => 'Duty NCO',
                                'created_by' => $dutyUser->id,
                            ]
                        );
                    }
                }
            }

            // DO & Night Rounds
            if (isset($createdLocations['ADM-DO']) && $officers->count() > 0) {
                DutyRoster::firstOrCreate(
                    [
                        'duty_date' => $today,
                        'duty_location_id' => $createdLocations['ADM-DO']->id,
                        'start_time' => '08:00',
                    ],
                    [
                        'officer_id' => $officers[0]->id,
                        'shift_name' => '24-Hour Base Watch (08:00 - 08:00)',
                        'end_time' => '08:00',
                        'status' => 'on_duty',
                        'weapon_assigned' => 'Browning 9mm Pistol',
                        'comms_callsign' => 'ALPHA-COMMAND',
                        'operational_notes' => 'Overall base security and communication desk in-charge.',
                        'created_by' => $dutyUser->id,
                    ]
                );
            }

            // Night Rounds Check Log
            DutyLog::firstOrCreate(
                [
                    'log_time' => Carbon::today()->setHour(23)->setMinute(15),
                    'log_type' => 'night_rounds_check',
                ],
                [
                    'location_name' => 'All Perimeter Towers & Gates',
                    'description' => 'Conducted 23:15 hrs inspection rounds with Orderly Sergeant. Tower 01, 02, 03 sentries vigilant. Floodlights and razor wire secure. No breach detected.',
                    'reported_by' => 'Duty Officer',
                    'created_by' => $dutyUser->id,
                ]
            );

            // Drone Recon Flight Log
            DutyLog::firstOrCreate(
                [
                    'log_time' => Carbon::today()->setHour(19)->setMinute(30),
                    'log_type' => 'drone_flight',
                ],
                [
                    'location_name' => 'Drone Recon Station (OPS-DRONE)',
                    'description' => 'Completed 30-minute aerial thermal surveillance along Southern perimeter and Port road. Zero unauthorized vehicular movement. Battery returned at 48%.',
                    'reported_by' => 'UAV Pilot',
                    'created_by' => $dutyUser->id,
                ]
            );
        }
    }
}
