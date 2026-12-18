<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DutyRoster extends Model
{
    use HasFactory;

    protected $fillable = [
        'duty_date',
        'duty_location_id',
        'officer_id',
        'shift_name',
        'start_time',
        'end_time',
        'status',
        'weapon_assigned',
        'comms_callsign',
        'operational_notes',
        'relieved_by_officer_id',
        'mounted_at',
        'dismounted_at',
        'created_by',
    ];

    protected $casts = [
        'duty_date' => 'date:Y-m-d',
        'mounted_at' => 'datetime',
        'dismounted_at' => 'datetime',
    ];

    public function location()
    {
        return $this->belongsTo(DutyLocation::class, 'duty_location_id');
    }

    public function officer()
    {
        return $this->belongsTo(Officer::class, 'officer_id');
    }

    public function relievedBy()
    {
        return $this->belongsTo(Officer::class, 'relieved_by_officer_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function logs()
    {
        return $this->hasMany(DutyLog::class);
    }
}
