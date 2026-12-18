<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Officer extends Model
{
    /** @use HasFactory<\Database\Factories\OfficerFactory> */
    use HasFactory, \App\Traits\Auditable;
    
    protected $guarded = [];

    protected $casts = [
        'on_leave' => 'boolean',
        'is_active' => 'boolean',
        'nic' => 'encrypted',
        'passport_details' => 'encrypted',
    ];

    public function documents()
    {
        return $this->hasMany(Document::class);
    }

    public function medicalRecords()
    {
        return $this->hasMany(MedicalRecord::class);
    }

    public function leaveRequests()
    {
        return $this->hasMany(LeaveRequest::class);
    }

    public function movements()
    {
        return $this->hasMany(OfficerMovement::class)->orderBy('movement_date', 'desc')->orderBy('id', 'desc');
    }
}
