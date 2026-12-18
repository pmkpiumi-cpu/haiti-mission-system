<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LogisticItemBatch extends Model
{
    protected $fillable = ['logistic_item_id', 'initial_quantity', 'remaining_quantity'];

    public function item()
    {
        return $this->belongsTo(LogisticItem::class, 'logistic_item_id');
    }
}
