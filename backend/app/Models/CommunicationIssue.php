<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CommunicationIssue extends Model
{
    use HasFactory;

    protected $guarded = [];

    protected $casts = [
        'issued_at' => 'datetime',
        'expected_return_at' => 'datetime',
        'returned_at' => 'datetime',
    ];

    protected $appends = [
        'issued_at_formatted',
        'returned_at_formatted',
    ];

    protected function serializeDate(\DateTimeInterface $date)
    {
        return $date->format('Y-m-d H:i:s');
    }

    public function getIssuedAtFormattedAttribute()
    {
        if (!$this->issued_at) return 'N/A';
        $tz = config('app.timezone', 'America/Port-au-Prince');
        return \Carbon\Carbon::parse($this->issued_at)->timezone($tz)->format('Y-m-d h:i A');
    }

    public function getReturnedAtFormattedAttribute()
    {
        if (!$this->returned_at) return null;
        $tz = config('app.timezone', 'America/Port-au-Prince');
        return \Carbon\Carbon::parse($this->returned_at)->timezone($tz)->format('Y-m-d h:i A');
    }

    public function item()
    {
        return $this->belongsTo(CommunicationItem::class, 'communication_item_id');
    }

    public function officer()
    {
        return $this->belongsTo(Officer::class);
    }

    public function issuer()
    {
        return $this->belongsTo(User::class, 'issued_by');
    }

    public function returnReceiver()
    {
        return $this->belongsTo(User::class, 'return_received_by');
    }
}
