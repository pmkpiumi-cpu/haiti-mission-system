<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MedicalRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'officer_id',
        'type',
        'date_administered',
        'next_due_date',
        'status',
        'notes',
    ];

    public function officer()
    {
        return $this->belongsTo(Officer::class);
    }
}
