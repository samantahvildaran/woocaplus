<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Notification extends Model
{
    protected $fillable = [
        'name',
        'icon',
        'send_time',
        'un_read',
    ];

    protected $casts = [
        'send_time' => 'datetime',
        'un_read' => 'boolean',
    ];
}