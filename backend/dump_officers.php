<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$officers = \App\Models\Officer::whereIn('id', [208, 209, 210, 211, 212])->get();
foreach ($officers as $o) {
    echo $o->id . " - " . $o->name . " - " . $o->nic . " - " . $o->passport_details . "\n";
}
