<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class VehicleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $vehicles = [
            ['vehicle_number' => 'WP ZB-0428', 'chassis_number' => 'APCWB15006', 'engine_number' => 'Q81A84443579', 'make' => 'BHARAT FORCE', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'CLOSED', 'colour' => 'WHITE', 'year_of_manufacture' => 2017, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-0429', 'chassis_number' => 'APCWB15004', 'engine_number' => 'Q81A84443bb4', 'make' => 'BHARAT FORCE', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'CLOSED', 'colour' => 'WHITE', 'year_of_manufacture' => 2017, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-0430', 'chassis_number' => 'APCWB15002', 'engine_number' => '71J84411701', 'make' => 'BHARAT FORCE', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'CLOSED', 'colour' => 'WHITE', 'year_of_manufacture' => 2017, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-0431', 'chassis_number' => 'APCWB15003', 'engine_number' => 'Q81AB4443580', 'make' => 'BHARAT FORCE', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'CLOSED', 'colour' => 'WHITE', 'year_of_manufacture' => 2017, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-0245', 'chassis_number' => 'MB1G3GFC5HRXU4113', 'engine_number' => 'HEP2112223', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'GULLY BOWSER', 'colour' => 'WHITE GREEN WHITE BLACK', 'year_of_manufacture' => 2017, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-3328', 'chassis_number' => 'RTC50012GAB8336', 'engine_number' => '77204034', 'make' => 'EQUIPMAX', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'OPEN', 'colour' => 'WHITE / BLACK', 'year_of_manufacture' => 2022, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-0432', 'chassis_number' => 'APCWB15005', 'engine_number' => 'Q81A84443663', 'make' => 'BHARAT FORCE', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'CLOSED', 'colour' => 'WHITE', 'year_of_manufacture' => 2017, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-0433', 'chassis_number' => 'APCWB15001', 'engine_number' => '71J84411700', 'make' => 'BHARAT FORCE', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'CLOSED', 'colour' => 'WHITE', 'year_of_manufacture' => 2017, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-3475', 'chassis_number' => 'MB1BKHHD7MRAS9288', 'engine_number' => 'MBHZ417072', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'ARMED PERSON CARRIER TRUCK', 'colour' => 'WHITE', 'year_of_manufacture' => 2021, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-3477', 'chassis_number' => 'MB1BKHHD9MRAS9289', 'engine_number' => 'MBHZ417068', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'ARMED PERSON CARRIER TRUCK', 'colour' => 'WHITE', 'year_of_manufacture' => 2021, 'status' => 'In'],
            ['vehicle_number' => 'WP LF-8825', 'chassis_number' => 'MAT42019862R32011', 'engine_number' => '60E62487648', 'make' => 'TATA', 'class_of_vehicle' => 'MOTOR LORRY', 'type_of_body' => 'CLOSED', 'colour' => 'ARMY GREEN', 'year_of_manufacture' => 2006, 'status' => 'In'],
            ['vehicle_number' => 'WP LF-8732', 'chassis_number' => 'MAT42019862R32238', 'engine_number' => '60M62531499', 'make' => 'TATA', 'class_of_vehicle' => 'MOTOR LORRY', 'type_of_body' => 'CLOSED', 'colour' => 'ARMY GREEN', 'year_of_manufacture' => 2006, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-3476', 'chassis_number' => 'MB1BKHHD3MRAS9286', 'engine_number' => 'MBHZ417071', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'CROWD CONTROL TRUCK', 'colour' => 'WHITE', 'year_of_manufacture' => 2021, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-3478', 'chassis_number' => 'MB1BKHHD8MRAT0059', 'engine_number' => 'MBHZ417073', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'CROWD CONTROL TRUCK', 'colour' => 'WHITE', 'year_of_manufacture' => 2021, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-3479', 'chassis_number' => 'MB1BKHHDXMRA89284', 'engine_number' => 'MBHZ417070', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'CROWD CONTROL TRUCK', 'colour' => 'WHITE', 'year_of_manufacture' => 2021, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-3480', 'chassis_number' => 'MB1BKHHD5MRAS9287', 'engine_number' => 'MBHZ417069', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'CROWD CONTROL TRUCK', 'colour' => 'WHITE', 'year_of_manufacture' => 2021, 'status' => 'In'],
            ['vehicle_number' => 'WP PZA-0024', 'chassis_number' => 'MB1BKHHD7MRAS6794', 'engine_number' => 'MCHZ415142', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'CLOSED', 'colour' => 'WHITE', 'year_of_manufacture' => 2022, 'status' => 'In'],
            ['vehicle_number' => 'WP LW-2132', 'chassis_number' => 'WF0XXXTTGXNL86540', 'engine_number' => 'NL86540', 'make' => 'FORD', 'class_of_vehicle' => 'AMBULANCE', 'type_of_body' => 'CLOSED', 'colour' => 'WHITE', 'year_of_manufacture' => 2022, 'status' => 'In'],
            ['vehicle_number' => 'WP NE-1222', 'chassis_number' => 'MB1MBEHD3NRLU9326', 'engine_number' => 'NMHZ402714', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'MOTOR COACH', 'type_of_body' => 'CLOSED', 'colour' => 'WHITE', 'year_of_manufacture' => 2022, 'status' => 'In'],
            ['vehicle_number' => 'WP NE-0638', 'chassis_number' => 'MB1MBEHD7LRFE0050', 'engine_number' => 'LFEZ404077', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'MOTOR COACH', 'type_of_body' => 'CLOSED', 'colour' => 'WHITE', 'year_of_manufacture' => 2020, 'status' => 'In'],
            ['vehicle_number' => 'WP CBM-0746', 'chassis_number' => 'MHFBB3FS400221523', 'engine_number' => '2GD-4992561', 'make' => 'TOYOTA', 'class_of_vehicle' => 'MOTOR CAR', 'type_of_body' => 'STATION WAGON', 'colour' => 'WHITE', 'year_of_manufacture' => 2022, 'status' => 'In'],
            ['vehicle_number' => 'WP CBM-0764', 'chassis_number' => 'MHFBB3FS100221544', 'engine_number' => '2GD-C874081', 'make' => 'TOYOTA', 'class_of_vehicle' => 'MOTOR CAR', 'type_of_body' => 'STATION WAGON', 'colour' => 'SUPER WHITE', 'year_of_manufacture' => 2022, 'status' => 'In'],
            ['vehicle_number' => 'WP CBM-0765', 'chassis_number' => 'MHFBB3FS200221522', 'engine_number' => '2GD-C874069', 'make' => 'TOYOTA', 'class_of_vehicle' => 'MOTOR CAR', 'type_of_body' => 'STATION WAGON', 'colour' => 'SUPER WHITE', 'year_of_manufacture' => 2022, 'status' => 'In'],
            ['vehicle_number' => 'WP CBM-0766', 'chassis_number' => 'MHFBB3FS900221548', 'engine_number' => '2GD-C873966', 'make' => 'TOYOTA', 'class_of_vehicle' => 'MOTOR CAR', 'type_of_body' => 'STATION WAGON', 'colour' => 'SUPER WHITE', 'year_of_manufacture' => 2022, 'status' => 'In'],
            ['vehicle_number' => 'WP LO-8236', 'chassis_number' => 'MB1BKHHD5LRFE0055', 'engine_number' => 'LHHZ405263', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'LIGHT MOTOR LORRY', 'type_of_body' => 'CLOSED', 'colour' => 'WHITE', 'year_of_manufacture' => 2020, 'status' => 'In'],
            ['vehicle_number' => 'WP DAH-8135', 'chassis_number' => 'JTELV73J50B030848', 'engine_number' => '1VD-0584387', 'make' => 'TOYOTA', 'class_of_vehicle' => 'DUAL PURPOSE VEHICLE', 'type_of_body' => 'OPEN', 'colour' => 'WHITE', 'year_of_manufacture' => 2021, 'status' => 'In'],
            ['vehicle_number' => 'WP DAH-8136', 'chassis_number' => 'JTELV73J70B030933', 'engine_number' => '1VD-0584688', 'make' => 'TOYOTA', 'class_of_vehicle' => 'DUAL PURPOSE VEHICLE', 'type_of_body' => 'OPEN', 'colour' => 'WHITE', 'year_of_manufacture' => 2021, 'status' => 'In'],
            ['vehicle_number' => 'WP DAH-8137', 'chassis_number' => 'JTELV73J50B030963', 'engine_number' => '1VD-0584745', 'make' => 'TOYOTA', 'class_of_vehicle' => 'DUAL PURPOSE VEHICLE', 'type_of_body' => 'OPEN', 'colour' => 'WHITE', 'year_of_manufacture' => 2021, 'status' => 'In'],
            ['vehicle_number' => 'WP LO-8235', 'chassis_number' => 'MB1BKHHD3LRFE0054', 'engine_number' => 'LHHZ405707', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'LIGHT MOTOR LORRY', 'type_of_body' => 'TEA LEAF', 'colour' => 'WHITE', 'year_of_manufacture' => 2020, 'status' => 'In'],
            ['vehicle_number' => 'WP LO-8237', 'chassis_number' => 'MB1BKHHD1LRFE0053', 'engine_number' => 'LHHZ405706', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'LIGHT MOTOR LORRY', 'type_of_body' => 'CLOSED', 'colour' => 'WHITE', 'year_of_manufacture' => 2020, 'status' => 'In'],
            ['vehicle_number' => 'WP LO-8239', 'chassis_number' => 'MB1BKHHDXLRFE0052', 'engine_number' => 'LHHZ405706', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'LIGHT MOTOR LORRY', 'type_of_body' => 'TEA LEAF', 'colour' => 'WHITE', 'year_of_manufacture' => 2020, 'status' => 'In'],
            ['vehicle_number' => 'WP LP-2708', 'chassis_number' => 'MB1BKHHD5MRAS6793', 'engine_number' => 'MCHZ415143', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'LIGHT MOTOR LORRY', 'type_of_body' => 'TANKER', 'colour' => 'WHITE', 'year_of_manufacture' => 2021, 'status' => 'In'],
            ['vehicle_number' => 'WP ZB-2372', 'chassis_number' => 'MB1BEHHCXKEYA0080', 'engine_number' => 'JXHZ445258', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'SPECIAL PURPOSE VEHICLE', 'type_of_body' => 'OPEN', 'colour' => 'WHITE', 'year_of_manufacture' => 2020, 'status' => 'In'],
            ['vehicle_number' => 'WP LP-2709', 'chassis_number' => 'MB1BKHHD0MRNT8152', 'engine_number' => 'MBHZ417067', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'LIGHT MOTOR LORRY', 'type_of_body' => 'TANKER', 'colour' => 'WHITE', 'year_of_manufacture' => 2022, 'status' => 'In'],
            ['vehicle_number' => 'WP LO-8240', 'chassis_number' => 'MB1BKHHD7LRFE0056', 'engine_number' => 'LHHZ405261', 'make' => 'LANKA ASHOK LEYLAND', 'class_of_vehicle' => 'LIGHT MOTOR LORRY', 'type_of_body' => 'TEA LEAF', 'colour' => 'WHITE', 'year_of_manufacture' => 2020, 'status' => 'In'],
        ];

        foreach ($vehicles as $v) {
            $v['created_at'] = now();
            $v['updated_at'] = now();
            DB::table('vehicles')->updateOrInsert(
                ['vehicle_number' => $v['vehicle_number']],
                $v
            );
        }
    }
}
