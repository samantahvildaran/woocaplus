<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Customer;

class CustomerSeeder extends Seeder
{
  public function run(): void
  {
    $firstNames = [
      'علی',
      'محمد',
      'حسین',
      'مهدی',
      'رضا',
      'امیر',
      'سعید',
      'مجید',
      'احمد',
      'محسن',
      'فاطمه',
      'زهرا',
      'مریم',
      'سارا',
      'نرگس',
      'الناز',
      'شیما',
      'نیلوفر',
      'پریسا',
      'لیلا',
      'آرمان',
      'بهزاد',
      'پویا',
      'کامران',
      'داریوش',
      'فرهاد',
      'شهاب',
      'آرش',
      'ایمان',
      'سینا',
      'سمیه',
      'محدثه',
      'هانیه',
      'زینب',
      'اکرم',
      'اعظم',
      'طاهره',
      'معصومه',
      'فروغ',
      'شبنم',
    ];

    $lastNames = [
      'محمدی',
      'حسینی',
      'احمدی',
      'رضایی',
      'کریمی',
      'موسوی',
      'جعفری',
      'عباسی',
      'قاسمی',
      'صادقی',
      'نوروزی',
      'مرادی',
      'رحیمی',
      'ابراهیمی',
      'طاهری',
      'کاظمی',
      'بهرامی',
      'سلطانی',
      'شفیعی',
      'یزدانی',
      'امیری',
      'فروغی',
      'پوراحمدی',
      'شریفی',
      'هاشمی',
      'سعیدی',
      'ملکی',
      'باقری',
      'غلامی',
      'جهانی',
    ];

    $companies = ['فناوری', 'نوآوران', 'رایانه', 'داده‌پردازی', 'ارتباطات', 'شبکه', 'نرم‌افزار', 'سخت‌افزار', 'صنایع', 'تولیدی', 'بازرگانی', 'خدمات', 'مهندسی', 'عمران', 'معماری', 'الکترونیک'];
    $companySuffix = ['شرکت', 'گروه', 'موسسه', 'هلدینگ', 'سازمان'];
    $provinces = ['تهران', 'اصفهان', 'خراسان رضوی', 'فارس', 'آذربایجان شرقی', 'خوزستان', 'مازندران', 'گیلان'];
    $cities = ['تهران', 'اصفهان', 'مشهد', 'شیراز', 'تبریز', 'اهواز', 'ساری', 'رشت'];

    // ========== ۳۰۰ تا پلن حرفه‌ای ==========
    for ($i = 1; $i <= 300; $i++) {
      $firstName = $firstNames[array_rand($firstNames)];
      $lastName = $lastNames[array_rand($lastNames)];
      $fullName = $firstName . ' ' . $lastName;
      $isLegal = rand(0, 1);
      $companyName = $isLegal ? $companySuffix[array_rand($companySuffix)] . ' ' . $companies[array_rand($companies)] . ' ' . $lastName : null;

      Customer::create([
        'name' => $isLegal ? $companyName : $fullName,
        'slug' => preg_replace('/\s+/', '-', $fullName) . '-' . $i,
        'email' => strtolower(preg_replace('/\s+/', '.', $fullName)) . $i . '@mail.com',
        'mobile' => '09' . rand(10, 39) . rand(1000000, 9999999),
        'person_type' => $isLegal ? 'حقوقی' : 'حقیقی',
        'company_name' => $isLegal ? $fullName : null,
        'national_code' => (string) rand(1000000000, 9999999999),
        'province' => $provinces[array_rand($provinces)],
        'city' => $cities[array_rand($cities)],
        'address' => 'خیابان ' . $lastName . '، پلاک ' . rand(1, 200),
        'website_url' => strtolower(preg_replace('/\s+/', '-', $fullName)) . '.ir',
        'package_name' => 'پلن حرفه ای',
        'package_price' => 4000000,
        'purchase_date' => now()->subDays(rand(1, 365)),
        'activation_date' => now()->subDays(rand(1, 365)),
        'payment_status' => ['پرداخت شده', 'پرداخت شده', 'پرداخت شده', 'در انتظار'][rand(0, 3)],
        'system_status' => ['فعال', 'فعال', 'فعال', 'در حال نصب'][rand(0, 3)],
        'gender' => ['مرد', 'زن'][rand(0, 1)],
        'birth_date' => now()->subYears(rand(20, 55))->subDays(rand(1, 365)),
        'avatar_urls' => json_encode(['48' => "https://api.dicebear.com/7.x/initials/svg?seed={$fullName}"]),
        'link' => "/customers/temp",
      ]);
    }

    // ========== ۲۰۰ تا پنل استاندارد ==========
    for ($i = 1; $i <= 200; $i++) {
      $firstName = $firstNames[array_rand($firstNames)];
      $lastName = $lastNames[array_rand($lastNames)];
      $fullName = $firstName . ' ' . $lastName;

      Customer::create([
        'name' => $fullName,
        'slug' => preg_replace('/\s+/', '-', $fullName) . '-' . ($i + 300),
        'email' => strtolower(preg_replace('/\s+/', '.', $fullName)) . ($i + 300) . '@mail.com',
        'mobile' => '09' . rand(10, 39) . rand(1000000, 9999999),
        'person_type' => rand(0, 1) ? 'حقیقی' : 'حقوقی',
        'website_url' => strtolower($firstName) . rand(1, 999) . '.ir',
        'province' => $provinces[array_rand($provinces)],
        'city' => $cities[array_rand($cities)],
        'package_name' => 'پنل استاندارد',
        'package_price' => 2000000,
        'purchase_date' => now()->subDays(rand(1, 500)),
        'activation_date' => now()->subDays(rand(1, 500)),
        'payment_status' => ['پرداخت شده', 'در انتظار'][rand(0, 1)],
        'system_status' => ['فعال', 'فعال', 'در حال نصب', 'غیرفعال'][rand(0, 3)],
        'gender' => ['مرد', 'زن'][rand(0, 1)],
        'avatar_urls' => json_encode(['48' => "https://api.dicebear.com/7.x/initials/svg?seed={$fullName}"]),
        'link' => "/customers/temp",
      ]);
    }

    // ========== ۱۰۰ تا دمو ==========
    for ($i = 1; $i <= 100; $i++) {
      $firstName = $firstNames[array_rand($firstNames)];
      $lastName = $lastNames[array_rand($lastNames)];
      $fullName = $firstName . ' ' . $lastName;

      Customer::create([
        'name' => $fullName,
        'slug' => preg_replace('/\s+/', '-', $fullName) . '-' . ($i + 500),
        'email' => strtolower($firstName) . '.' . rand(100, 999) . '@test.ir',
        'mobile' => '09' . rand(10, 39) . rand(1000000, 9999999),
        'website_url' => strtolower($firstName) . rand(100, 999) . '.ir',
        'package_name' => 'دموی 10 روزه',
        'package_price' => 0,
        'purchase_date' => now()->subDays(rand(1, 30)),
        'activation_date' => now()->subDays(rand(1, 30)),
        'payment_status' => 'پرداخت شده',
        'system_status' => 'فعال',
        'gender' => ['مرد', 'زن'][rand(0, 1)],
        'avatar_urls' => json_encode(['48' => "https://api.dicebear.com/7.x/initials/svg?seed={$fullName}"]),
        'link' => "/customers/temp",
      ]);
    }

    // ========== ۲۰۰ تا بدون پکیج ==========
    for ($i = 1; $i <= 200; $i++) {
      $firstName = $firstNames[array_rand($firstNames)];
      $lastName = $lastNames[array_rand($lastNames)];
      $fullName = $firstName . ' ' . $lastName;

      Customer::create([
        'name' => $fullName,
        'slug' => preg_replace('/\s+/', '-', $fullName) . '-' . ($i + 600),
        'email' => strtolower($firstName) . '.' . $lastName . $i . '@free.ir',
        'mobile' => '09' . rand(10, 39) . rand(1000000, 9999999),
        'person_type' => 'حقیقی',
        'website_url' => strtolower($lastName) . rand(1, 99) . '.ir',
        'package_name' => '',
        'package_price' => 0,
        'package_id' => null,
        'purchase_date' => null,
        'activation_date' => null,
        'payment_status' => 'در انتظار',
        'system_status' => ['فعال', 'غیرفعال', 'در حال نصب'][rand(0, 2)],
        'gender' => ['مرد', 'زن'][rand(0, 1)],
        'avatar_urls' => json_encode(['48' => "https://api.dicebear.com/7.x/initials/svg?seed={$fullName}"]),
        'link' => "/customers/temp",
      ]);
    }

    echo "✅ 800 customers seeded!\n";
  }
}