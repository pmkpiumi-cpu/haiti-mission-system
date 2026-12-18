<?php
require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\DB;

$officers = DB::table('officers')->get();
foreach ($officers as $officer) {
    $rank = $officer->rank;
    $newRank = $rank;
    
    if (stripos($rank, 'Sergeant Major Driver') !== false) {
        $newRank = 'SMD';
    } elseif (stripos($rank, 'Constable Driver') !== false) {
        $newRank = 'PCD';
    } elseif (stripos($rank, 'Sergeant Driver') !== false) {
        $newRank = 'PSD';
    } elseif (stripos($rank, 'Sub Inspector') !== false) {
        $newRank = 'SI';
    } elseif (stripos($rank, 'Inspector of Police') !== false) {
        $newRank = 'IP';
    } elseif (stripos($rank, 'Police Constable') !== false) {
        $newRank = 'PC';
    } elseif (stripos($rank, 'Police Sergeant') !== false) {
        $newRank = 'PS';
    } elseif (trim($rank) == '') {
        $newRank = 'Unknown';
    }
    
    if ($newRank !== $rank) {
        DB::table('officers')->where('id', $officer->id)->update(['rank' => $newRank]);
    }
}
echo "Ranks normalized.\n";
