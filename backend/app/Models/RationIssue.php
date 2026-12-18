<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RationIssue extends Model
{
    use HasFactory;

    protected $fillable = ['ration_item_id', 'quantity', 'issued_date', 'notes'];

    protected $casts = [
        'quantity' => 'float',
    ];

    public function item()
    {
        return $this->belongsTo(RationItem::class, 'ration_item_id');
    }
}
