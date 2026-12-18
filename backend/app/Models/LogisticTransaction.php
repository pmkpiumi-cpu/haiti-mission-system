<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LogisticTransaction extends Model
{
    /** @use HasFactory<\Database\Factories\LogisticTransactionFactory> */
    use HasFactory;

    protected $guarded = [];

    public function officer()
    {
        return $this->belongsTo(Officer::class);
    }

    public function logisticItem()
    {
        return $this->belongsTo(LogisticItem::class, 'logistic_item_id');
    }

    public function serials()
    {
        return $this->hasMany(LogisticItemSerial::class, 'logistic_transaction_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
