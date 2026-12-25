<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class InboxMessage extends Model
{
    protected $fillable = [
        'name',
        'avatar',
        'message',
        'send_time',
        'un_read',
    ];

    protected $casts = [
        'un_read' => 'boolean',
    ];
}