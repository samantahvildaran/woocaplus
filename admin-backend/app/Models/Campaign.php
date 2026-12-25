<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Campaign extends Model
{
    protected $fillable = [
        'campaign_id',
        'name',
        'href',
        'type',
        'status',
        'start_at',
        'end_at',
        'participants_total',
        'participants_today',
        'conversion_rate',
        'orders_count',
        'orders_percent',
        'total_amount',
        'amount_percent',
    ];

    protected $casts = [
        'start_at' => 'date',
        'end_at' => 'date',
    ];
}