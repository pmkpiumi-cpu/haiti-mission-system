<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class WeaponIssue extends Model
{
    use HasFactory;

    protected $fillable = [
        'weapon_id',
        'officer_id',
        'issued_at',
        'returned_at',
        'ammo_issued',
        'ammo_returned',
        'notes',
        'issued_by',
    ];

    public function weapon()
    {
        return $this->belongsTo(Weapon::class);
    }

    public function officer()
    {
        return $this->belongsTo(Officer::class);
    }

    public function issuer()
    {
        return $this->belongsTo(User::class, 'issued_by');
    }
}
