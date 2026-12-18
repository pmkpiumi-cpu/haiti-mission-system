<?php
require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$user = App\Models\User::where('email', 'amilabsk1@gmail.com')->first();
if ($user) {
    echo "USER FOUND: " . $user->name . " | " . $user->email . " | Role: " . $user->role . "\n";
} else {
    echo "USER NOT FOUND. All users:\n";
    foreach (App\Models\User::all(['id', 'name', 'email', 'role']) as $u) {
        echo "ID {$u->id}: {$u->name} ({$u->email}) - Role: {$u->role}\n";
    }
}
