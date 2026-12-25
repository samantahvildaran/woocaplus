<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Analytics extends Model
{
    protected $fillable = [
        'date',
        'type',
        'total_customers',
        'new_members',
        'club_members',
        'regular_customers',
        'total_sales',
        'orders_count',
        'orders_percent',
        'total_amount',
        'amount_percent',
        'active_campaigns',
        'finished_campaigns',
        'running_campaigns',
        'high_roi_campaigns',
        'province_data',
        'platform_share',
        'new_member_orders',
        'club_member_orders',
        'returning_customer_orders',
        'total_orders',
    ];

    protected $casts = [
        'date' => 'date',
        'province_data' => 'array',
        'platform_share' => 'array',
    ];
}