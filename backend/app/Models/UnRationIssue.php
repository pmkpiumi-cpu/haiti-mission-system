<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UnRationIssue extends Model
{
    use HasFactory;

    protected $table = 'un_ration_issues';

    protected $fillable = [
        'un_ration_item_id',
        'quantity',
        'issued_date',
        'notes',
    ];

    protected $casts = [
        'quantity' => 'float',
        'issued_date' => 'date',
    ];

    public function item()
    {
        return $this->belongsTo(UnRationItem::class, 'un_ration_item_id');
    }
}
