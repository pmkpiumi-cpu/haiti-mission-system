<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UnRationDelivery extends Model
{
    use HasFactory;

    protected $table = 'un_ration_deliveries';

    protected $fillable = [
        'delivery_note_no',
        'order_no',
        'contract_no',
        'delivery_date',
        'meal_period',
        'feeding_strength',
        'mode_of_delivery',
        'status',
        'notes',
    ];

    protected $casts = [
        'delivery_date' => 'date',
        'feeding_strength' => 'integer',
    ];

    public function items()
    {
        return $this->hasMany(UnRationDeliveryItem::class, 'un_ration_delivery_id');
    }
}
