<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LogisticItem extends Model
{
    /** @use HasFactory<\Database\Factories\LogisticItemFactory> */
    use HasFactory;

    protected $guarded = [];

    public function transactions()
    {
        return $this->hasMany(LogisticTransaction::class, 'logistic_item_id')->orderBy('created_at', 'desc');
    }

    public function serials()
    {
        return $this->hasMany(LogisticItemSerial::class, 'logistic_item_id');
    }

    public function batches()
    {
        return $this->hasMany(LogisticItemBatch::class, 'logistic_item_id')->orderBy('created_at', 'asc');
    }
}
