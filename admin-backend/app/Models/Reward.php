<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Reward extends Model
{
    protected $fillable = [
        'title',
        'from_score',
        'to_score',
        'reward_type',
        'reward_value',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];
}