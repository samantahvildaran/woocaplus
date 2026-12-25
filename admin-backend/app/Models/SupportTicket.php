<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class SupportTicket extends Model
{
    // app/Models/SupportTicket.php
    protected $fillable = [
        'customer_id',  // 🔥 اضافه
        'title',
        'customer_name',
        'customer_email',
        'tag',
        'department',
        'opened_at',
        'short_date',
        'status',
        'channel',
        'snippet',
        'body',
        'priority',
        'assigned_to',
        'attachments',
    ];

    protected $casts = [
        'attachments' => 'array',
    ];

    protected $appends = ['attachment_urls'];

    /**
     * تبدیل مسیرهای ذخیره‌شده فایل به URL کامل قابل دانلود
     */
    public function getAttachmentUrlsAttribute(): array
    {
        $paths = $this->attachments ?? [];
        if (!is_array($paths)) {
            return [];
        }

        return array_map(function ($path) {
            return [
                'name' => basename($path),
                'url'  => Storage::disk('public')->url($path),
            ];
        }, $paths);
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function replies()
    {
        return $this->hasMany(TicketReply::class, 'ticket_id');
    }
}
