<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$response = Illuminate\Support\Facades\Http::withHeaders([
    'Accept' => 'application/json'
])->post('http://127.0.0.1:8000/api/vehicles/1/fuel', [
    'date' => '2026-08-07',
    'liters' => 500,
    'current_mileage' => 300,
    'driver' => 'fghhg',
    'notes' => 'fghf'
]);

echo "Status: " . $response->status() . "\n";
echo "Body: " . $response->body() . "\n";
