<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DutyLocation extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'code',
        'category',
        'default_shift_hours',
        'required_rank_level',
        'requires_weapon',
        'requires_radio',
        'location_description',
        'is_active',
        'order',
    ];

    protected $casts = [
        'requires_weapon' => 'boolean',
        'requires_radio' => 'boolean',
        'is_active' => 'boolean',
        'default_shift_hours' => 'integer',
        'order' => 'integer',
    ];

    public function rosters()
    {
        return $this->hasMany(DutyRoster::class);
    }
}
