<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;

Route::post('/login', [AuthController::class, 'login'])->name('login');
Route::match(['get', 'post'], '/communication/seed-equipment', [\App\Http\Controllers\CommunicationController::class, 'seedEquipment']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);

    // HR & Contingent Deployment
    Route::middleware('role:hr,main_admin')->group(function () {
        Route::patch('/officers/{id}/toggle-status', [\App\Http\Controllers\OfficerController::class, 'toggleStatus']);
        Route::patch('/officers/{id}/party', [\App\Http\Controllers\OfficerController::class, 'quickPartyUpdate']);
        Route::post('/officers/batch-deployment', [\App\Http\Controllers\OfficerController::class, 'batchDeployment']);
        Route::post('/officers/{id}/relocate', [\App\Http\Controllers\OfficerController::class, 'relocate']);
        Route::patch('/officers/movements/{id}', [\App\Http\Controllers\OfficerController::class, 'updateMovement']);
        Route::post('/officers/movements/batch-update-date', [\App\Http\Controllers\OfficerController::class, 'batchUpdateMovementDate']);
        Route::apiResource('officers', 'App\Http\Controllers\OfficerController')->except(['index', 'show']);
        
        // Documents & Medical
        Route::get('/officers/{id}/documents', [\App\Http\Controllers\OfficerDocumentController::class, 'index']);
        Route::post('/officers/{id}/documents', [\App\Http\Controllers\OfficerDocumentController::class, 'store']);
        Route::delete('/officers/{id}/documents/{doc_id}', [\App\Http\Controllers\OfficerDocumentController::class, 'destroy']);
        
        Route::get('/officers/{id}/medical', [\App\Http\Controllers\OfficerMedicalRecordController::class, 'index']);
        Route::post('/officers/{id}/medical', [\App\Http\Controllers\OfficerMedicalRecordController::class, 'store']);
        Route::delete('/officers/{id}/medical/{record_id}', [\App\Http\Controllers\OfficerMedicalRecordController::class, 'destroy']);
        
        // Leave Management
        Route::apiResource('leave-requests', 'App\Http\Controllers\LeaveRequestController');
        Route::patch('/leave-requests/{id}/status', [\App\Http\Controllers\LeaveRequestController::class, 'updateStatus']);
    });

    // Contingent Deployment Stats & Movements (Accessible across modules & Top Level)
    Route::middleware('role:hr,armory,logistics,comm,mess,duty_officer,main_admin,top_level')->group(function () {
        Route::get('/officers/stats/deployment', [\App\Http\Controllers\OfficerController::class, 'deploymentStats']);
        Route::get('/officers/movements/all', [\App\Http\Controllers\OfficerController::class, 'allMovements']);
        Route::get('/officers/{id}/movements', [\App\Http\Controllers\OfficerController::class, 'movements']);
        Route::apiResource('officers', 'App\Http\Controllers\OfficerController')->only(['index']);
    });
    Route::middleware('role:hr,main_admin,top_level')->group(function () {
        Route::apiResource('officers', 'App\Http\Controllers\OfficerController')->only(['show']);
    });

    // Armory
    Route::middleware('role:armory,main_admin')->group(function () {
        Route::apiResource('weapons', 'App\Http\Controllers\WeaponController')->except(['index', 'show']);
        Route::post('/weapon-issues', [\App\Http\Controllers\WeaponIssueController::class, 'store']);
        Route::put('/weapon-issues/{id}/return', [\App\Http\Controllers\WeaponIssueController::class, 'update']);
    });
    
    // Armory Read-only
    Route::middleware('role:armory,main_admin,top_level')->group(function () {
        Route::apiResource('weapons', 'App\Http\Controllers\WeaponController')->only(['index', 'show']);
        Route::get('/weapon-issues', [\App\Http\Controllers\WeaponIssueController::class, 'index']);
    });

    // Logistics & Vehicles
    Route::middleware('role:logistics,main_admin,mess')->group(function () {
        Route::prefix('fuel')->group(function () {
            Route::get('/lots', [\App\Http\Controllers\FuelController::class, 'getLots']);
            Route::post('/lots', [\App\Http\Controllers\FuelController::class, 'storeLot']);
            Route::delete('/lots/{id}', [\App\Http\Controllers\FuelController::class, 'destroyLot']);
            Route::get('/transactions', [\App\Http\Controllers\FuelController::class, 'getTransactions']);
            Route::get('/targets', [\App\Http\Controllers\FuelController::class, 'getTargets']);
            Route::post('/issue', [\App\Http\Controllers\FuelController::class, 'issueFuel']);
        });

        Route::prefix('generators')->group(function () {
            Route::get('/', [\App\Http\Controllers\GeneratorController::class, 'index']);
            Route::get('/{id}', [\App\Http\Controllers\GeneratorController::class, 'show']);
            Route::post('/{id}/logs', [\App\Http\Controllers\GeneratorController::class, 'storeLog']);
            Route::post('/{id}/services', [\App\Http\Controllers\GeneratorController::class, 'storeService']);
            Route::put('/{id}/status', [\App\Http\Controllers\GeneratorController::class, 'updateStatus']);
        });

        Route::prefix('vehicles')->group(function () {
    Route::get('/', [\App\Http\Controllers\VehicleController::class, 'index']);
    Route::post('/', [\App\Http\Controllers\VehicleController::class, 'store']);
    Route::get('/{id}', [\App\Http\Controllers\VehicleProfileController::class, 'show']);
    Route::put('/{id}', [\App\Http\Controllers\VehicleController::class, 'update']);
    Route::delete('/{id}', [\App\Http\Controllers\VehicleController::class, 'destroy']);
    
    // Profile Sub-resources
    Route::post('/{id}/fuel', [\App\Http\Controllers\VehicleProfileController::class, 'storeFuel']);
    Route::put('/{id}/fuel/{logId}', [\App\Http\Controllers\VehicleProfileController::class, 'updateFuel']);
    Route::delete('/{id}/fuel/{logId}', [\App\Http\Controllers\VehicleProfileController::class, 'destroyFuel']);
    Route::post('/{id}/service', [\App\Http\Controllers\VehicleProfileController::class, 'storeService']);
    Route::post('/{id}/duty', [\App\Http\Controllers\VehicleProfileController::class, 'storeDuty']);
    Route::put('/{id}/duty/{dutyId}/complete', [\App\Http\Controllers\VehicleProfileController::class, 'completeDuty']);
    Route::post('/{id}/document', [\App\Http\Controllers\VehicleProfileController::class, 'storeDocument']);
});
        Route::apiResource('logistic-items', 'App\Http\Controllers\LogisticItemController')->except(['index', 'show']);
        Route::apiResource('logistic-transactions', 'App\Http\Controllers\LogisticTransactionController')->except(['index', 'show']);
    });

    // Mess & Rations
    Route::middleware('role:main_admin,mess')->group(function () {
        Route::apiResource('ration-items', 'App\Http\Controllers\RationController')->except(['index', 'show']);
    });

    // Logistics Read-only
    Route::middleware('role:logistics,main_admin,top_level')->group(function () {
        Route::apiResource('logistic-items', 'App\Http\Controllers\LogisticItemController')->only(['index', 'show']);
        Route::apiResource('logistic-transactions', 'App\Http\Controllers\LogisticTransactionController')->only(['index', 'show']);
    });

    // Mess & Rations Read-only
    Route::middleware('role:logistics,main_admin,top_level,mess')->group(function () {
        Route::get('/ration-history', [\App\Http\Controllers\RationController::class, 'history']);
        Route::put('/ration-history/{id}', [\App\Http\Controllers\RationController::class, 'updateHistory']);
        Route::delete('/ration-history/{id}', [\App\Http\Controllers\RationController::class, 'destroyHistory']);
        Route::get('/ration-matrix', [\App\Http\Controllers\RationController::class, 'reportMatrix']);
        Route::get('/ration-matrix/export-excel', [\App\Http\Controllers\RationController::class, 'exportExcel']);
        Route::apiResource('ration-items', 'App\Http\Controllers\RationController')->only(['index', 'show']);

        // UN Food Rations Management
        Route::get('/un-rations/items', [\App\Http\Controllers\UnRationController::class, 'index']);
        Route::post('/un-rations/items', [\App\Http\Controllers\UnRationController::class, 'store']);
        Route::put('/un-rations/items/{id}', [\App\Http\Controllers\UnRationController::class, 'update']);
        Route::delete('/un-rations/items/{id}', [\App\Http\Controllers\UnRationController::class, 'destroy']);
        Route::patch('/un-rations/items/{id}/toggle-needed', [\App\Http\Controllers\UnRationController::class, 'toggleNeeded']);
        Route::post('/un-rations/items/{id}/issue', [\App\Http\Controllers\UnRationController::class, 'issue']);
        Route::get('/un-rations/deliveries', [\App\Http\Controllers\UnRationController::class, 'deliveries']);
        Route::delete('/un-rations/deliveries/{id}', [\App\Http\Controllers\UnRationController::class, 'destroyDelivery']);
        Route::post('/un-rations/deliveries/{id}/receive', [\App\Http\Controllers\UnRationController::class, 'receiveDelivery']);
        Route::get('/un-rations/history', [\App\Http\Controllers\UnRationController::class, 'history']);
        Route::put('/un-rations/history/{id}', [\App\Http\Controllers\UnRationController::class, 'updateHistory']);
        Route::delete('/un-rations/history/{id}', [\App\Http\Controllers\UnRationController::class, 'destroyHistory']);
        Route::get('/un-rations/report-matrix', [\App\Http\Controllers\UnRationController::class, 'reportMatrix']);
        Route::get('/un-rations/export-excel', [\App\Http\Controllers\UnRationController::class, 'exportExcel']);
        Route::post('/un-rations/upload-delivery-pdf', [\App\Http\Controllers\UnRationController::class, 'uploadDeliveryPdf']);
        Route::post('/un-rations/seed-sample-lot2', [\App\Http\Controllers\UnRationController::class, 'seedSampleLot2']);
        Route::delete('/un-rations/delete-sample-lot2', [\App\Http\Controllers\UnRationController::class, 'deleteSampleLot2']);
        Route::post('/un-rations/reset-all-stock', [\App\Http\Controllers\UnRationController::class, 'resetAllStock']);

        // Comprehensive Rations Reports Center (Daily / Weekly / Monthly)
        Route::get('/rations/reports/data', [\App\Http\Controllers\RationReportController::class, 'getReportData']);
        Route::get('/rations/reports/export-excel', [\App\Http\Controllers\RationReportController::class, 'exportExcel']);
        Route::get('/rations/reports/export-pdf', [\App\Http\Controllers\RationReportController::class, 'exportPdf']);
        Route::get('/rations/reports/export-issue-sheet-pdf', [\App\Http\Controllers\RationReportController::class, 'exportIssueSheetPdf']);
    });

    // Communication Management
    Route::middleware('role:comm,main_admin')->group(function () {
        Route::post('/communication/items', [\App\Http\Controllers\CommunicationController::class, 'store']);
        Route::put('/communication/items/{id}', [\App\Http\Controllers\CommunicationController::class, 'update']);
        Route::delete('/communication/items/{id}', [\App\Http\Controllers\CommunicationController::class, 'destroy']);
        Route::post('/communication/issues', [\App\Http\Controllers\CommunicationController::class, 'issue']);
        Route::post('/communication/issues/batch-return', [\App\Http\Controllers\CommunicationController::class, 'batchReturn']);
        Route::put('/communication/issues/{id}/return', [\App\Http\Controllers\CommunicationController::class, 'returnItem']);
    });

    // Communication Read-only
    Route::middleware('role:comm,main_admin,top_level')->group(function () {
        Route::get('/communication/stats', [\App\Http\Controllers\CommunicationController::class, 'stats']);
        Route::get('/communication/items', [\App\Http\Controllers\CommunicationController::class, 'index']);
        Route::get('/communication/items/{id}', [\App\Http\Controllers\CommunicationController::class, 'show']);
        Route::get('/communication/issues', [\App\Http\Controllers\CommunicationController::class, 'issues']);
    });

    // Users
    Route::middleware('role:main_admin')->group(function () {
        Route::apiResource('users', 'App\Http\Controllers\UserController');
        Route::post('/users/{id}/reset-password', [App\Http\Controllers\UserController::class, 'resetPassword']);
    });

    // Tactical Duty Roster & Guard Management
    Route::middleware('role:duty_officer,hr,main_admin,top_level')->group(function () {
        Route::get('/duty-roster/locations', [\App\Http\Controllers\DutyRosterController::class, 'locations']);
        Route::post('/duty-roster/locations', [\App\Http\Controllers\DutyRosterController::class, 'storeLocation']);
        Route::put('/duty-roster/locations/{id}', [\App\Http\Controllers\DutyRosterController::class, 'updateLocation']);
        Route::delete('/duty-roster/locations/{id}', [\App\Http\Controllers\DutyRosterController::class, 'deleteLocation']);

        Route::get('/duty-roster/live', [\App\Http\Controllers\DutyRosterController::class, 'liveStatus']);
        Route::post('/duty-roster/template/daily', [\App\Http\Controllers\DutyRosterController::class, 'generateDailyTemplate']);
        Route::post('/duty-roster/{id}/action', [\App\Http\Controllers\DutyRosterController::class, 'quickSentryAction']);

        Route::get('/duty-roster/logs', [\App\Http\Controllers\DutyRosterController::class, 'logs']);
        Route::post('/duty-roster/logs', [\App\Http\Controllers\DutyRosterController::class, 'storeLog']);

        Route::get('/duty-roster', [\App\Http\Controllers\DutyRosterController::class, 'index']);
        Route::post('/duty-roster', [\App\Http\Controllers\DutyRosterController::class, 'store']);
        Route::put('/duty-roster/{id}', [\App\Http\Controllers\DutyRosterController::class, 'update']);
        Route::delete('/duty-roster/{id}', [\App\Http\Controllers\DutyRosterController::class, 'destroy']);
    });

    Route::get('/dashboard', 'App\Http\Controllers\DashboardController@index');

    Route::get('/alerts', [\App\Http\Controllers\ReportController::class, 'alerts']);
    Route::get('/export/nominal-roll', [\App\Http\Controllers\ReportController::class, 'exportNominalRoll']);
});
