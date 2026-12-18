<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Document extends Model
{
    use HasFactory;

    protected $fillable = [
        'officer_id',
        'document_type',
        'file_name',
        'file_path',
    ];

    public function officer()
    {
        return $this->belongsTo(Officer::class);
    }
}
