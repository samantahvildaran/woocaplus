<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\SupportTicket;
use App\Models\Customer;

class TicketSeeder extends Seeder
{
  public function run(): void
  {
    // پاک کردن تیکت‌های قبلی
    SupportTicket::truncate();

    $titles = [
      'سوال درباره گارانتی محصول',
      'مشکل در فعال‌سازی حساب',
      'درخواست بازگشت وجه',
      'خطا در ثبت سفارش',
      'تغییر پکیج سرویس',
      'مشکل در اتصال به درگاه پرداخت',
      'سوال درباره امکانات پنل',
      'درخواست فاکتور رسمی',
      'گزارش باگ در سیستم',
      'مشاوره قبل از خرید',
      'مشکل در ورود به حساب',
      'درخواست ارتقا پکیج',
      'سوال درباره باشگاه مشتریان',
      'خطای ۵۰۰ در داشبورد',
      'مشکل در دانلود گزارش',
      'درخواست آموزش کار با پنل',
      'سوال درباره تخفیف‌ها',
      'مشکل در ثبت نام',
      'درخواست حذف حساب',
      'سوال درباره امنیت',
      'مشکل در ارسال پیامک',
      'درخواست پشتیبانی فوری',
      'سوال درباره API',
      'مشکل در آپلود فایل',
      'درخواست تغییر شماره موبایل',
      'سوال درباره کمپین‌ها',
      'مشکل در ویرایش پروفایل',
      'درخواست همکاری',
      'سوال درباره قیمت‌ها',
      'مشکل در خروجی Excel',
    ];

    $shortDates = [
      '۲۴ اردیبهشت ۱۴۰۵',
      '۲۳ اردیبهشت ۱۴۰۵',
      '۲۰ اردیبهشت ۱۴۰۵',
      '۱۸ اردیبهشت ۱۴۰۵',
      '۱۵ اردیبهشت ۱۴۰۵',
      '۱۲ اردیبهشت ۱۴۰۵',
      '۱۰ اردیبهشت ۱۴۰۵',
      '۸ اردیبهشت ۱۴۰۵',
      '۵ اردیبهشت ۱۴۰۵',
      '۱ اردیبهشت ۱۴۰۵',
      '۲۸ فروردین ۱۴۰۵',
      '۲۵ فروردین ۱۴۰۵',
      '۲۲ فروردین ۱۴۰۵',
      '۲۰ فروردین ۱۴۰۵',
      '۱۸ فروردین ۱۴۰۵',
      '۱۵ فروردین ۱۴۰۵',
      '۱۰ فروردین ۱۴۰۵',
      '۵ فروردین ۱۴۰۵',
      '۲۸ اسفند ۱۴۰۴',
      '۲۵ اسفند ۱۴۰۴',
      '۲۰ اسفند ۱۴۰۴',
      '۱۵ اسفند ۱۴۰۴',
      '۱۰ اسفند ۱۴۰۴',
      '۵ اسفند ۱۴۰۴',
      '۱ اسفند ۱۴۰۴',
      '۲۵ بهمن ۱۴۰۴',
      '۲۰ بهمن ۱۴۰۴',
      '۱۵ بهمن ۱۴۰۴',
      '۱۰ بهمن ۱۴۰۴',
      '۱ بهمن ۱۴۰۴',
    ];

    $tags = ['پرسش عمومی', 'مشکل فنی', 'مالی', 'پشتیبانی', 'پیشنهاد'];
    $channels = ['چت', 'ایمیل', 'تیکت', 'تماس'];
    $statuses = ['باز', 'باز', 'باز', 'در حال بررسی', 'در حال بررسی', 'بسته'];
    $priorities = ['کم', 'کم', 'متوسط', 'متوسط', 'زیاد'];
    $agents = ['علی کاظمی', 'مریم نوروزی', 'حسین شریفی', null];

    $realCustomers = Customer::inRandomOrder()->limit(30)->get();

    for ($i = 0; $i < 30; $i++) {
      $customer = $realCustomers[$i];
      $tag = $tags[array_rand($tags)];
      $status = $statuses[array_rand($statuses)];
      $days = rand(1, 60);
      $date = now()->subDays($days)->subHours(rand(0, 23));

      SupportTicket::create([
        'customer_id' => $customer->id,           // 🔥 رفرنس به مشتری واقعی
        'title' => $titles[$i],
        'customer_name' => $customer->name,       // از دیتابیس
        'customer_email' => $customer->email,     // از دیتابیس
        'tag' => $tag,
        'opened_at' => $date,
        'short_date' => $shortDates[$i] ?? 'نامشخص',
        'status' => $status,
        'channel' => $channels[array_rand($channels)],
        'snippet' => 'خلاصه تیکت - ' . $tag,
        'body' => 'متن کامل تیکت شماره ' . ($i + 1) . "\n\n" . 'این یک تیکت تستی می‌باشد.',
        'priority' => $priorities[array_rand($priorities)],
        'assigned_to' => $agents[array_rand($agents)],
      ]);
    }

    echo "✅ 30 support tickets created with real customer references!\n";
  }
}