<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UnRationDeliveryItem extends Model
{
    use HasFactory;

    protected $table = 'un_ration_delivery_items';

    protected $fillable = [
        'un_ration_delivery_id',
        'un_ration_item_id',
        'unrs_code',
        'subs_unrs',
        'item_description',
        'section',
        'qty_open',
        'qty_sent',
        'qty_received',
        'uom',
        'packing_size',
        'expiry_date',
        'discrepancy',
    ];

    protected $casts = [
        'qty_open' => 'float',
        'qty_sent' => 'float',
        'qty_received' => 'float',
        'expiry_date' => 'date',
    ];

    public function delivery()
    {
        return $this->belongsTo(UnRationDelivery::class, 'un_ration_delivery_id');
    }

    public function item()
    {
        return $this->belongsTo(UnRationItem::class, 'un_ration_item_id');
    }
}
