<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RationBatch extends Model
{
    use HasFactory;

    protected $fillable = ['ration_item_id', 'initial_quantity', 'remaining_quantity'];

    protected $casts = [
        'initial_quantity' => 'float',
        'remaining_quantity' => 'float',
    ];

    public function item()
    {
        return $this->belongsTo(RationItem::class, 'ration_item_id');
    }
}
