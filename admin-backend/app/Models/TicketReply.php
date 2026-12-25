<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class TicketReply extends Model
{
    protected $fillable = ['ticket_id', 'sender_type', 'sender_name', 'body', 'attachments'];

    protected $casts = [
        'attachments' => 'array',
    ];

    protected $appends = ['attachment_urls'];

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

    public function ticket()
    {
        return $this->belongsTo(SupportTicket::class);
    }
}
