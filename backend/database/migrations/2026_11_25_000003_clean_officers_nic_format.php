<?php

use Illuminate\Database\Migrations\Migration;
use App\Models\Officer;

return new class extends Migration
{
    public function up(): void
    {
        $officers = Officer::all();

        foreach ($officers as $officer) {
            if (!$officer->nic) continue;
            $cleaned = trim(str_replace(['=', '"', "'"], '', $officer->nic));
            if ($cleaned !== $officer->nic) {
                $officer->nic = $cleaned;
                $officer->save();
            }
        }
    }

    public function down(): void
    {
        // irreversible data cleanup
    }
};
