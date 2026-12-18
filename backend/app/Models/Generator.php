<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Generator extends Model
{
    use HasFactory, \App\Traits\Auditable;

    protected $guarded = [];

    public function logs()
    {
        return $this->hasMany(GeneratorLog::class)->orderBy('date', 'desc');
    }

    public function services()
    {
        return $this->hasMany(GeneratorService::class)->orderBy('service_date', 'desc');
    }
}
