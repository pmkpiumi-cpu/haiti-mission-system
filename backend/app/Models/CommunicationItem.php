<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CommunicationItem extends Model
{
    use HasFactory;

    protected $guarded = [];

    protected $casts = [
        'is_issued' => 'boolean',
    ];

    public function officer()
    {
        return $this->belongsTo(Officer::class);
    }

    public function issues()
    {
        return $this->hasMany(CommunicationIssue::class);
    }

    public function activeIssue()
    {
        return $this->hasOne(CommunicationIssue::class)->whereNull('returned_at')->latestOfMany();
    }
}
