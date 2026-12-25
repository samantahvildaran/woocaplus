<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\FeatureController;
use App\Http\Controllers\Api\PackageController;
use App\Http\Controllers\Api\CampaignController;
use App\Http\Controllers\Api\ExportExcelController;
use App\Http\Controllers\Api\SmsController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\SupportController;
use App\Http\Controllers\Api\PermissionController;
use Illuminate\Support\Facades\Route;

// ============ Public Routes (no auth required) ============
Route::get('/packages', [PackageController::class, 'index']);
Route::get('/packages/{id}', [PackageController::class, 'show']);

// ثبت و مشاهده تیکت برای یوزر بدون نیاز به لاگین
Route::post('/tickets/public', [SupportController::class, 'publicStore']);
Route::get('/tickets/public', [SupportController::class, 'publicIndex']);
Route::get('/tickets/public/{id}/replies', [SupportController::class, 'replies']);
Route::post('/tickets/public/{id}/replies', [SupportController::class, 'storeReply']);

// ============ AUTH Routes ============
Route::prefix('login')->group(function () {
  Route::post('/check-mobile', [AuthController::class, 'checkMobile']);
  Route::post('/send-otp', [AuthController::class, 'sendOtp']);
  Route::post('/verify', [AuthController::class, 'verify']);
  Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
  Route::post('/reset-password', [AuthController::class, 'resetPassword']);
  Route::post('/verify-reset-otp', [AuthController::class, 'verifyResetOtp']);
});

Route::post('/logout', [AuthController::class, 'logout']);

// ============ Protected Routes ============
Route::middleware('auth:sanctum')->group(function () {

  // Profile
  Route::get('/user/profile', [AuthController::class, 'profile']);
  Route::put('/user/profile', [AuthController::class, 'updateProfile']);
  Route::post('/user/change-password', [AuthController::class, 'changePassword']);

  // Customers
  Route::apiResource('/customers', CustomerController::class);

  // Features
  Route::apiResource('/features', FeatureController::class);

  // Packages (index and show are public — defined above without auth)
  Route::apiResource('/packages', PackageController::class)->only(['store', 'update', 'destroy']);

  // Analytics
  Route::get('/analytics/latest', [AnalyticsController::class, 'latest']);
  Route::get('/analytics/summary', [AnalyticsController::class, 'summary']);

  // Support Tickets
  Route::get('/support-tickets', [SupportController::class, 'index']);
  Route::get('/support-tickets/{id}', [SupportController::class, 'show']);
  Route::post('/support-tickets', [SupportController::class, 'store']);
  Route::put('/support-tickets/{id}', [SupportController::class, 'update']);
  Route::get('/support-tickets/{id}/replies', [SupportController::class, 'replies']);
  Route::post('/support-tickets/{id}/replies', [SupportController::class, 'storeReply']);

  // Actions
  Route::post('/actions/campaign', [CampaignController::class, 'executeAction']);
  Route::post('/actions/export-excel', [ExportExcelController::class, 'export']);
  Route::post('/actions/sms', [SmsController::class, 'send']);

  //permission
  Route::apiResource('/permissions', PermissionController::class);

  Route::get('/employees', [AuthController::class, 'employees']);
  Route::post('/employees', [AuthController::class, 'storeEmployee']);
  Route::put('/employees/{id}', [AuthController::class, 'updateEmployee']);
  Route::delete('/employees/{id}', [AuthController::class, 'deleteEmployee']);
});