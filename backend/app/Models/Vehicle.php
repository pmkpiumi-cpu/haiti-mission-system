<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Vehicle extends Model
{
    /** @use HasFactory<\Database\Factories\VehicleFactory> */
    use HasFactory;

    protected $guarded = [];

    public function fuelLogs()
    {
        return $this->hasMany(VehicleFuelLog::class);
    }

    public function serviceRepairs()
    {
        return $this->hasMany(VehicleServiceRepair::class);
    }

    public function duties()
    {
        return $this->hasMany(VehicleDuty::class);
    }

    public function documents()
    {
        return $this->hasMany(VehicleDocument::class);
    }
}
