<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class OfficerMovement extends Model
{
    use HasFactory;

    protected $guarded = [];

    protected $casts = [
        'movement_date' => 'date',
    ];

    public function officer()
    {
        return $this->belongsTo(Officer::class);
    }

    public function recorder()
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
