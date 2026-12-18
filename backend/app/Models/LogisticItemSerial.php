<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LogisticItemSerial extends Model
{
    protected $guarded = [];

    public function item(): BelongsTo
    {
        return $this->belongsTo(LogisticItem::class, 'logistic_item_id');
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(LogisticTransaction::class, 'logistic_transaction_id');
    }
}
