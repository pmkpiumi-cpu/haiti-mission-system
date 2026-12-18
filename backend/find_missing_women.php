<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$officers = \App\Models\Officer::where(function($query) {
    $query->whereNull('nic')
          ->orWhere('nic', '')
          ->orWhereNull('passport_details')
          ->orWhere('passport_details', '');
})->where('rank', 'LIKE', 'W%')->get();

foreach ($officers as $o) {
    echo $o->id . " - " . $o->name . " - Rank: " . $o->rank . "\n";
}
