<?php

use App\Http\Controllers\Api\ActivityController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BackupController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DatabaseController;
use App\Http\Controllers\Api\DnsController;
use App\Http\Controllers\Api\HeaderController;
use App\Http\Controllers\Api\MailController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\UserBulkController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\WebsiteController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {

    Route::post('/auth/login', [AuthController::class, 'login'])
        ->middleware('throttle:5,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        // Dashboard
        Route::get('/dashboard', [DashboardController::class, 'index']);
        Route::get('/dashboard/activities', [ActivityController::class, 'index']);

        // Header
        Route::get('/notifications', [HeaderController::class, 'notifications']);
        Route::post('/notifications/read', [HeaderController::class, 'markRead']);
        Route::get('/search', [HeaderController::class, 'search']);
        Route::get('/help', [HeaderController::class, 'help']);

        // Profil
        Route::get('/profile', [ProfileController::class, 'show']);
        Route::put('/profile', [ProfileController::class, 'update']);
        Route::put('/profile/password', [ProfileController::class, 'password']);

        // Website (admin: semua, user: miliknya)
        Route::get('/websites/options', [WebsiteController::class, 'options']);
        Route::get('/websites', [WebsiteController::class, 'index']);
        Route::post('/websites', [WebsiteController::class, 'store']);
        Route::get('/websites/{id}', [WebsiteController::class, 'show'])->whereNumber('id');
        Route::put('/websites/{id}', [WebsiteController::class, 'update'])->whereNumber('id');
        Route::patch('/websites/{id}/status', [WebsiteController::class, 'updateStatus'])->whereNumber('id');
        Route::patch('/websites/{id}/ssl', [WebsiteController::class, 'updateSsl'])->whereNumber('id');
        Route::get('/websites/{id}/branches', [WebsiteController::class, 'branches'])->whereNumber('id');
        Route::post('/websites/{id}/deploy', [WebsiteController::class, 'deploy'])->whereNumber('id');
        Route::delete('/websites/{id}', [WebsiteController::class, 'destroy'])->whereNumber('id');

        // DNS (admin: semua, user: miliknya)
        Route::get('/dns/options', [DnsController::class, 'options']);
        Route::get('/dns/zones', [DnsController::class, 'index']);
        Route::post('/dns/zones', [DnsController::class, 'store']);
        Route::get('/dns/zones/{id}', [DnsController::class, 'show'])->whereNumber('id');
        Route::put('/dns/zones/{id}', [DnsController::class, 'update'])->whereNumber('id');
        Route::patch('/dns/zones/{id}/status', [DnsController::class, 'updateStatus'])->whereNumber('id');
        Route::delete('/dns/zones/{id}', [DnsController::class, 'destroy'])->whereNumber('id');
        Route::get('/dns/zones/{id}/records', [DnsController::class, 'records'])->whereNumber('id');
        Route::post('/dns/zones/{id}/records', [DnsController::class, 'storeRecord'])->whereNumber('id');
        Route::put('/dns/zones/{id}/records/{recordId}', [DnsController::class, 'updateRecord'])->whereNumber(['id', 'recordId']);
        Route::delete('/dns/zones/{id}/records/{recordId}', [DnsController::class, 'destroyRecord'])->whereNumber(['id', 'recordId']);

        // Mail (admin: semua, user: miliknya)
        Route::get('/mail/options', [MailController::class, 'options']);
        Route::get('/mail/domains', [MailController::class, 'index']);
        Route::post('/mail/domains', [MailController::class, 'store']);
        Route::get('/mail/domains/{id}', [MailController::class, 'show'])->whereNumber('id');
        Route::put('/mail/domains/{id}', [MailController::class, 'update'])->whereNumber('id');
        Route::patch('/mail/domains/{id}/status', [MailController::class, 'updateStatus'])->whereNumber('id');
        Route::delete('/mail/domains/{id}', [MailController::class, 'destroy'])->whereNumber('id');
        Route::get('/mail/domains/{id}/accounts', [MailController::class, 'accounts'])->whereNumber('id');
        Route::post('/mail/domains/{id}/accounts', [MailController::class, 'storeAccount'])->whereNumber('id');
        Route::put('/mail/domains/{id}/accounts/{accountId}', [MailController::class, 'updateAccount'])->whereNumber(['id', 'accountId']);
        Route::patch('/mail/domains/{id}/accounts/{accountId}/password', [MailController::class, 'resetPassword'])->whereNumber(['id', 'accountId']);
        Route::delete('/mail/domains/{id}/accounts/{accountId}', [MailController::class, 'destroyAccount'])->whereNumber(['id', 'accountId']);

        // Database (admin: semua, user: miliknya)
        Route::get('/databases/options', [DatabaseController::class, 'options']);
        Route::get('/databases', [DatabaseController::class, 'index']);
        Route::post('/databases', [DatabaseController::class, 'store']);
        Route::get('/databases/{id}', [DatabaseController::class, 'show'])->whereNumber('id');
        Route::patch('/databases/{id}/status', [DatabaseController::class, 'updateStatus'])->whereNumber('id');
        Route::get('/databases/{id}/download', [DatabaseController::class, 'download'])->whereNumber('id');
        Route::delete('/databases/{id}', [DatabaseController::class, 'destroy'])->whereNumber('id');

        // Backups (admin: semua, user: miliknya)
        Route::get('/backups/options', [BackupController::class, 'options']);
        Route::get('/backups', [BackupController::class, 'index']);
        Route::post('/backups', [BackupController::class, 'store']);
        Route::get('/backups/{id}', [BackupController::class, 'show'])->whereNumber('id');
        Route::get('/backups/{id}/download', [BackupController::class, 'download'])->whereNumber('id');
        Route::delete('/backups/{id}', [BackupController::class, 'destroy'])->whereNumber('id');

        // Khusus admin
        Route::middleware('admin')->group(function () {
            Route::get('/packages', [UserController::class, 'packages']);

            Route::post('/users/bulk', [UserBulkController::class, 'handle']);
            Route::get('/users', [UserController::class, 'index']);
            Route::post('/users', [UserController::class, 'store']);
            Route::get('/users/{user}', [UserController::class, 'show']);
            Route::put('/users/{user}', [UserController::class, 'update']);
            Route::patch('/users/{user}/status', [UserController::class, 'updateStatus']);
            Route::patch('/users/{user}/password', [UserBulkController::class, 'resetPassword']);
            Route::delete('/users/{user}', [UserController::class, 'destroy']);
        });
    });
});
