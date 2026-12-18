<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UnRationItem extends Model
{
    use HasFactory;

    protected $table = 'un_ration_items';

    protected $fillable = [
        'unrs_code',
        'subs_unrs',
        'name',
        'category',
        'unit',
        'packing_size',
        'stock_level',
        'is_needed',
        'description',
    ];

    protected $casts = [
        'stock_level' => 'float',
        'is_needed' => 'boolean',
    ];

    public function issues()
    {
        return $this->hasMany(UnRationIssue::class, 'un_ration_item_id');
    }

    public function deliveryItems()
    {
        return $this->hasMany(UnRationDeliveryItem::class, 'un_ration_item_id');
    }
}
