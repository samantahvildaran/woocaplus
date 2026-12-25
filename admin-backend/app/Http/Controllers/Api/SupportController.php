<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Models\TicketReply;
use Illuminate\Http\Request;

class SupportController extends Controller
{
  /**
   * ذخیره فایل‌های پیوست و برگرداندن آرایه‌ای از مسیرهای نسبی
   */
  private function storeAttachments(Request $request, string $folder): array
  {
    // فقط فرمت‌های مجاز: JPG، PNG و PDF
    $request->validate([
      'attachments.*' => 'file|mimes:jpg,jpeg,png,pdf|max:10240',
    ], [
      'attachments.*.mimes' => 'فقط فایل‌های JPG، PNG و PDF قابل ارسال هستند',
      'attachments.*.max' => 'حجم هر فایل حداکثر ۱۰ مگابایت است',
    ]);

    $paths = [];
    if ($request->hasFile('attachments')) {
      foreach ($request->file('attachments') as $file) {
        $paths[] = $file->store($folder, 'public');
      }
    }
    return $paths;
  }

  /**
   * تبدیل یک تیکت به آرایه‌ی خروجی استاندارد
   */
  private function presentTicket(SupportTicket $ticket): array
  {
    return [
      'id'              => $ticket->id,
      'customer_id'     => $ticket->customer_id,
      'customer_name'   => $ticket->customer_name,
      'customer_email'  => $ticket->customer_email,
      'title'           => $ticket->title,
      'tag'             => $ticket->tag,
      'department'      => $ticket->department,
      'status'          => $ticket->status,
      'priority'        => $ticket->priority,
      'channel'         => $ticket->channel,
      'opened_at'       => $ticket->opened_at,
      'short_date'      => $ticket->short_date,
      'snippet'         => $ticket->snippet,
      'body'            => $ticket->body,
      'assigned_to'     => $ticket->assigned_to,
      'attachments'     => $ticket->attachment_urls,
      'created_at'      => $ticket->created_at,
      'updated_at'      => $ticket->updated_at,
    ];
  }

  /**
   * فیلترهای مشترک (دپارتمان، اولویت، وضعیت، tag)
   */
  private function applyFilters($query, Request $request)
  {
    if ($request->filled('status') && $request->status !== 'همه') {
      $query->where('status', $request->status);
    }
    if ($request->filled('department') && $request->department !== 'همه') {
      $query->where('department', $request->department);
    }
    if ($request->filled('priority') && $request->priority !== 'همه') {
      $query->where('priority', $request->priority);
    }
    if ($request->filled('tag') && $request->tag !== 'همه') {
      $query->where('tag', $request->tag);
    }
    return $query;
  }

  // GET /api/support-tickets
  public function index(Request $request)
  {
    $query = SupportTicket::query();
    $this->applyFilters($query, $request);

    $sortKey = $request->sortKey ?? 'opened_at';
    $sortDir = $request->sortDir ?? 'desc';
    $query->orderBy($sortKey, $sortDir);

    $tickets = $query->get()->map(fn ($t) => $this->presentTicket($t));

    return response()->json([
      'success' => true,
      'data' => $tickets,
      'total' => $tickets->count(),
    ]);
  }

  // GET /api/support-tickets/{id}
  public function show($id)
  {
    $ticket = SupportTicket::findOrFail($id);

    return response()->json([
      'success' => true,
      'data' => $this->presentTicket($ticket),
    ]);
  }

  // POST /api/support-tickets (ادمین)
  public function store(Request $request)
  {
    $data = $request->except('attachments');
    $body = $request->input('body', '');

    $ticket = SupportTicket::create(array_merge($data, [
      'tag'         => $request->input('tag', 'پرسش عمومی'),
      'department'  => $request->input('department', 'عمومی'),
      'priority'    => $request->input('priority', 'کم'),
      'status'      => $request->input('status', 'باز'),
      'channel'     => $request->input('channel', 'تیکت'),
      'snippet'     => $request->input('snippet') ?: mb_substr($body, 0, 120),
      'opened_at'   => $request->input('opened_at') ?: now(),
      'short_date'  => $request->input('short_date') ?: now()->toDateString(),
    ]));

    $paths = $this->storeAttachments($request, "ticket_attachments/{$ticket->id}");
    if (!empty($paths)) {
      $ticket->attachments = $paths;
      $ticket->save();
    }

    return response()->json([
      'success' => true,
      'data' => $this->presentTicket($ticket),
    ], 201);
  }

  // PUT /api/support-tickets/{id} - بستن/تغییر وضعیت تیکت
  public function update(Request $request, $id)
  {
    $ticket = SupportTicket::findOrFail($id);

    if ($request->has('status')) {
      $ticket->status = $request->status;
    }
    if ($request->has('department')) {
      $ticket->department = $request->department;
    }
    if ($request->has('priority')) {
      $ticket->priority = $request->priority;
    }
    if ($request->has('assigned_to')) {
      $ticket->assigned_to = $request->assigned_to;
    }
    $ticket->save();

    return response()->json([
      'success' => true,
      'message' => 'وضعیت تیکت به‌روزرسانی شد',
      'data' => $this->presentTicket($ticket),
    ]);
  }

  // GET /api/support-tickets/{id}/replies
  public function replies($id)
  {
    $ticket = SupportTicket::findOrFail($id);
    $replies = $ticket->replies()->orderBy('created_at', 'asc')->get();

    return response()->json([
      'success' => true,
      'data' => $replies,
    ]);
  }

  // POST /api/support-tickets/{id}/replies
  public function storeReply(Request $request, $id)
  {
    $request->validate([
      'body' => 'required|string|min:1',
      'sender_type' => 'nullable|in:admin,user',
      'sender_name' => 'nullable|string|max:255',
    ], [
      'body.required' => 'متن پاسخ الزامی است. فقط ارسال فایل کافی نیست.',
      'body.min' => 'متن پاسخ الزامی است. فقط ارسال فایل کافی نیست.',
    ]);

    $ticket = SupportTicket::findOrFail($id);
    $senderType = $request->input('sender_type', 'admin');

    $reply = TicketReply::create([
      'ticket_id'   => $ticket->id,
      'sender_type' => $senderType,
      'sender_name' => $request->input('sender_name', $senderType === 'user' ? 'کاربر' : 'پشتیبانی'),
      'body'        => $request->input('body'),
    ]);

    $paths = $this->storeAttachments($request, "ticket_attachments/{$ticket->id}/replies");
    if (!empty($paths)) {
      $reply->attachments = $paths;
      $reply->save();
    }

    // به‌روزرسانی وضعیت تیکت بر اساس نوع فرستنده
    if ($senderType === 'user' && $ticket->status === 'بسته') {
      $ticket->status = 'باز';
      $ticket->save();
    } elseif ($senderType === 'admin') {
      $ticket->status = 'در حال بررسی';
      $ticket->save();
    }

    return response()->json([
      'success' => true,
      'data'    => $reply,
    ], 201);
  }

  // POST /api/tickets/public - ثبت تیکت بدون auth (یوزر فرانت)
  public function publicStore(Request $request)
  {
    $body = $request->input('body', '');

    $ticket = SupportTicket::create([
      'title'          => $request->input('title'),
      'customer_name'  => $request->input('customer_name'),
      'customer_email' => $request->input('customer_email'),
      'tag'            => $request->input('tag', 'پرسش عمومی'),
      'department'     => $request->input('department', 'عمومی'),
      'priority'       => $request->input('priority', 'متوسط'),
      'channel'        => 'تیکت',
      'status'         => 'باز',
      'body'           => $body,
      'snippet'        => mb_substr($body, 0, 120),
      'opened_at'      => now(),
      'short_date'     => now()->toDateString(),
    ]);

    $paths = $this->storeAttachments($request, "ticket_attachments/{$ticket->id}");
    if (!empty($paths)) {
      $ticket->attachments = $paths;
      $ticket->save();
    }

    return response()->json([
      'success' => true,
      'data'    => $this->presentTicket($ticket),
    ], 201);
  }

  // GET /api/tickets/public?email=... - لیست تیکت‌های یوزر با ایمیل
  public function publicIndex(Request $request)
  {
    $email = $request->input('email');

    $query = SupportTicket::query();
    $this->applyFilters($query, $request);

    if ($email) {
      $query->where('customer_email', $email);
    }

    $tickets = $query->orderBy('opened_at', 'desc')->get()
      ->map(fn ($t) => $this->presentTicket($t));

    return response()->json([
      'success' => true,
      'data'    => $tickets,
      'total'   => $tickets->count(),
    ]);
  }
}
