<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Officer;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Contracts\Encryption\DecryptException;

class EncryptOfficerData extends Command
{
    protected $signature = 'officers:encrypt-data';
    protected $description = 'Encrypt plain-text NIC and Passport numbers in the database';

    public function handle()
    {
        $officers = DB::table('officers')->get();
        $count = 0;

        foreach ($officers as $officer) {
            $updates = [];

            if ($officer->nic) {
                try {
                    Crypt::decryptString($officer->nic);
                    // Already encrypted
                } catch (DecryptException $e) {
                    $updates['nic'] = Crypt::encryptString($officer->nic);
                }
            }

            if ($officer->passport_details) {
                try {
                    Crypt::decryptString($officer->passport_details);
                    // Already encrypted
                } catch (DecryptException $e) {
                    $updates['passport_details'] = Crypt::encryptString($officer->passport_details);
                }
            }

            if (!empty($updates)) {
                DB::table('officers')->where('id', $officer->id)->update($updates);
                $count++;
            }
        }

        $this->info("Encrypted data for {$count} officers.");
    }
}
