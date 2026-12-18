<?php

namespace App\Traits;

use App\Models\AuditLog;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Request;

trait Auditable
{
    protected static function bootAuditable()
    {
        static::created(function ($model) {
            self::logAuditAction($model, 'created');
        });

        static::updated(function ($model) {
            self::logAuditAction($model, 'updated');
        });

        static::deleted(function ($model) {
            self::logAuditAction($model, 'deleted');
        });
    }

    protected static function logAuditAction($model, $action)
    {
        $oldValues = $action === 'updated' || $action === 'deleted' ? $model->getOriginal() : null;
        $newValues = $action === 'updated' || $action === 'created' ? $model->getAttributes() : null;

        AuditLog::create([
            'user_id' => Auth::id(),
            'action' => $action,
            'model_type' => get_class($model),
            'model_id' => $model->id,
            'old_values' => $oldValues,
            'new_values' => $newValues,
            'ip_address' => Request::ip(),
        ]);
    }
}
