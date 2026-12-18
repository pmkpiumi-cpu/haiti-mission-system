<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\DB;

$missingNIC = DB::table('officers')
    ->where(function($q) {
        $q->whereNull('nic')->orWhere('nic', '')->orWhere('nic', 'like', 'UNKNOWN-%');
    })->count();

$missingPP = DB::table('officers')
    ->where(function($q) {
        $q->whereNull('passport_details')->orWhere('passport_details', '');
    })->count();

echo "Missing NIC: $missingNIC\n";
echo "Missing PP: $missingPP\n";
