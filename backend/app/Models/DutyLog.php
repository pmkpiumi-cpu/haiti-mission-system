<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DutyLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'duty_roster_id',
        'log_time',
        'log_type',
        'location_name',
        'description',
        'reported_by',
        'created_by',
    ];

    protected $casts = [
        'log_time' => 'datetime',
    ];

    public function roster()
    {
        return $this->belongsTo(DutyRoster::class, 'duty_roster_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
