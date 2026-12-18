<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\DB;

$missing = DB::table('officers')
    ->where(function ($query) {
        $query->whereNull('nic')->orWhere('nic', '');
    })
    ->orWhere(function ($query) {
        $query->whereNull('passport_details')->orWhere('passport_details', '');
    })
    ->get(['id', 'name', 'service_number', 'rank']);

foreach ($missing as $m) {
    echo "ID: {$m->id} | Name: {$m->name} | Rank: {$m->rank} | SN: {$m->service_number}\n";
}
