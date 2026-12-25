<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;

class AnalyticsController extends Controller
{
  public function latest()
  {
    // Real-time stats from database
    $totalCustomers = Customer::count();
    $newMembers = Customer::whereDate('created_at', '>=', now()->subMonth())->count();
    $onlineWebsites = Customer::where('system_status', 'فعال')->count();
    $activeUsers = Customer::where('system_status', 'فعال')
      ->where('activation_date', '<=', now())
      ->count();

    return response()->json([
      'success' => true,
      'data' => [
        'total_customers' => $totalCustomers,
        'new_members' => $newMembers,
        'online_websites' => $onlineWebsites,
        'active_users' => $activeUsers,
        'new_member_orders' => $newMembers,
        // Keep old fields for compatibility
        'total_sales' => 0,
        'orders_count' => 0,
        'amount_percent' => 0,
        'active_campaigns' => 0,
        'running_campaigns' => 0,
      ],
    ]);
  }
  // AnalyticsController.php
  public function summary()
  {
    $pro = Customer::where('package_name', 'like', '%حرفه%')->count();
    $std = Customer::where('package_name', 'like', '%استاندارد%')->count();
    $demo = Customer::where('package_name', 'like', '%دمو%')->count();
    $total = Customer::count();
    $noPkg = $total - $pro - $std - $demo;

    // 🔥 نرخ تبدیل کاربر (UCR)
    $totalActivities = Customer::count(); // یا تعداد فعالیت‌ها
    $totalPurchases = Customer::whereNotNull('package_id')
      ->where('package_name', '!=', '')
      ->where('payment_status', 'پرداخت شده')
      ->count();
    $ucr = $totalActivities > 0 ? round(($totalPurchases / $totalActivities) * 100, 1) : 0;

    return response()->json([
      'success' => true,
      'data' => [
        'pro_package' => $pro,
        'standard_package' => $std,
        'demo_package' => $demo,
        'no_package' => $noPkg,
        'total_customers' => $total,
        // 🔥 نرخ تبدیل
        'ucr' => $ucr,
        'total_purchases' => $totalPurchases,
        'total_activities' => $totalActivities,
      ],
    ]);
  }
}