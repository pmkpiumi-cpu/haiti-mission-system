<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require_once __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\UnRationItem;
use App\Models\UnRationIssue;
use App\Models\UnRationDelivery;

$items = UnRationItem::orderByRaw('CAST(unrs_code AS UNSIGNED) ASC, unrs_code ASC')->get();
$deliveries = UnRationDelivery::where('status', 'Received')
    ->orderBy('delivery_date', 'asc')
    ->orderBy('id', 'asc')
    ->with('items')
    ->get();

$cycles = [];
$lastEndDt = null;
foreach ($deliveries as $idx => $del) {
    $stockMap = [];
    foreach ($del->items as $dItem) {
        $stockMap[$dItem->un_ration_item_id] = (float)$dItem->qty_received;
    }
    if ($idx === 0) {
        $startDate = $del->delivery_date ? date('Y-m-d', strtotime($del->delivery_date)) : '2026-11-16';
    } else {
        $nextDay = date('Y-m-d', strtotime("$lastEndDt +1 day"));
        $delivDateStr = $del->delivery_date ? date('Y-m-d', strtotime($del->delivery_date)) : $nextDay;
        $startDate = ($delivDateStr > $lastEndDt) ? $delivDateStr : $nextDay;
    }
    $lastEndDt = date('Y-m-d', strtotime("$startDate +13 days"));

    $cycles[] = [
        'delivery_note_no' => $del->delivery_note_no,
        'delivery_date' => $startDate,
        'meal_period' => $del->meal_period,
        'initial_stocks' => $stockMap
    ];
}

$allIssues = UnRationIssue::all();
$issuesMap = [];
foreach ($allIssues as $iss) {
    $d = date('Y.m.d', strtotime($iss->issued_date));
    $issuesMap[$iss->un_ration_item_id][$d] = ($issuesMap[$iss->un_ration_item_id][$d] ?? 0) + (float)$iss->quantity;
}

$payload = [
    'items' => $items->toArray(),
    'issues' => (object)$issuesMap,
    'cycles' => $cycles
];

$jsonPath = 'C:/Users/msi/AppData/Local/Temp/test_clean_unrs.json';
file_put_contents($jsonPath, json_encode($payload));

$xlsxPath = 'C:/Users/msi/AppData/Local/Temp/test_clean_unrs.xlsx';
$pyScript = 'c:/Users/msi/Desktop/Haiti Syston/backend/scripts/generate_un_excel.py';
$pythonBin = 'C:\\Users\\msi\\AppData\\Local\\Programs\\Python\\Python312\\python.exe';

$cmd = escapeshellarg($pythonBin) . ' ' . escapeshellarg($pyScript) . ' ' . escapeshellarg($xlsxPath) . ' ' . escapeshellarg($jsonPath) . ' 2>&1';
$output = shell_exec($cmd);
echo "Python output: " . $output . "\n";
echo "Excel generated, size: " . (file_exists($xlsxPath) ? filesize($xlsxPath) : 'NOT FOUND') . " bytes\n";
