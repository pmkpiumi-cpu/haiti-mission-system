<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\DB;

$off = DB::table('officers')->where('service_number', '66418')->first();
if ($off) {
    echo "Found Officer: " . $off->name . " | Rank: " . $off->rank . " | SN: " . $off->service_number . " | NIC: " . $off->nic . "\n";
} else {
    echo "Officer not found.\n";
}
