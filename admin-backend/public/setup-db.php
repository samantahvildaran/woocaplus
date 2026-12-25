<?php
/**
 * ⚠️ اسکریپت یک‌بارمصرف ساخت دیتابیس/جداول (migration).
 * بعد از اجرا حتماً این فایل را حذف کنید.
 *
 * روش استفاده: این آدرس را در مرورگر باز کنید:
 *   https://dotradplast.com/setup-db.php?key=woocaplus-setup-2026
 *
 * برای امنیت، بدون کلید درست اجرا نمی‌شود.
 */

// —— کلید ساده برای جلوگیری از اجرای تصادفی ——
$SECRET = 'woocaplus-setup-2026';
if (($_GET['key'] ?? '') !== $SECRET) {
    http_response_code(403);
    exit('دسترسی غیرمجاز. کلید صحیح لازم است.');
}

header('Content-Type: text/plain; charset=utf-8');
set_time_limit(300);

// —— پیدا کردن روت پروژه (artisan یک سطح بالای public است) ——
$base = dirname(__DIR__);            // .../domains/dotradplast.com
$artisan = $base . '/artisan';

if (!file_exists($artisan)) {
    exit("❌ فایل artisan پیدا نشد در: {$artisan}\n");
}

echo "🚀 شروع ساخت جداول دیتابیس...\n\n";

// —— بوت‌استرپ لاراول و اجرای migrate به‌صورت برنامه‌ای ——
require $base . '/vendor/autoload.php';
$app = require $base . '/bootstrap/app.php';

$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);

// اجرای migrate --force
$status = $kernel->call('migrate', ['--force' => true]);
echo $kernel->output();

echo "\n";

// —— ساخت symlink استوریج برای دانلود پیوست‌ها ——
try {
    $kernel->call('storage:link');
    echo $kernel->output();
} catch (\Throwable $e) {
    echo "storage:link: " . $e->getMessage() . "\n";
}

// —— پاک‌سازی کش ——
$kernel->call('config:clear');
$kernel->call('route:clear');
$kernel->call('cache:clear');

echo "\n";
echo ($status === 0)
    ? "✅ همه‌چیز با موفقیت انجام شد.\n\n⚠️ حالا این فایل (setup-db.php) را حذف کنید.\n"
    : "⚠️ migrate با کد وضعیت {$status} پایان یافت. لاگ بالا را بررسی کنید.\n";
