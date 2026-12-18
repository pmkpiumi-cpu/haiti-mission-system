<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RationItem extends Model
{
    use HasFactory;
    
    protected $fillable = [
        'item_code',
        'name',
        'category',
        'sub_category',
        'unit',
        'stock_level',
        'description'
    ];

    protected $casts = [
        'stock_level' => 'float',
    ];

    protected $appends = ['slrs_code'];

    public function getSlrsCodeAttribute()
    {
        return $this->item_code;
    }

    public function batches()
    {
        return $this->hasMany(RationBatch::class);
    }

    public function issues()
    {
        return $this->hasMany(RationIssue::class);
    }
}
