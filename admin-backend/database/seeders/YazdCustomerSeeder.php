<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Customer;

class YazdCustomerSeeder extends Seeder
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

    $packages = ['پلن حرفه ای', 'پنل استاندارد', 'دموی 10 روزه', ''];

    for ($i = 1; $i <= 200; $i++) {
      $firstName = $firstNames[array_rand($firstNames)];
      $lastName = $lastNames[array_rand($lastNames)];
      $fullName = $firstName . ' ' . $lastName;
      $pkg = $packages[array_rand($packages)];

      Customer::create([
        'name' => $fullName,
        'slug' => preg_replace('/\s+/', '-', $fullName) . '-yazd-' . $i,
        'email' => strtolower($firstName) . '.' . $lastName . '.yzd' . $i . '@mail.ir',
        'mobile' => '09' . rand(10, 39) . rand(1000000, 9999999),
        'person_type' => rand(0, 1) ? 'حقیقی' : 'حقوقی',
        'national_code' => (string) rand(1000000000, 9999999999),
        'province' => 'یزد',
        'city' => ['یزد', 'میبد', 'اردکان', 'مهریز', 'تفت', 'بافق'][rand(0, 5)],
        'address' => 'یزد، خیابان ' . $lastName . '، پلاک ' . rand(1, 200),
        'website_url' => strtolower($firstName) . '-yazd' . $i . '.ir',
        'package_name' => $pkg,
        'package_price' => $pkg === 'پلن حرفه ای' ? 4000000 : ($pkg === 'پنل استاندارد' ? 2000000 : 0),
        'package_id' => $pkg === '' ? null : ($pkg === 'پلن حرفه ای' ? 1 : ($pkg === 'پنل استاندارد' ? 2 : 3)),
        'purchase_date' => now()->subDays(rand(1, 500)),
        'activation_date' => now()->subDays(rand(1, 500)),
        'payment_status' => ['پرداخت شده', 'پرداخت شده', 'در انتظار'][rand(0, 2)],
        'system_status' => ['فعال', 'فعال', 'فعال', 'در حال نصب'][rand(0, 3)],
        'gender' => ['مرد', 'زن'][rand(0, 1)],
        'birth_date' => now()->subYears(rand(20, 60))->subDays(rand(1, 365)),
        'avatar_urls' => json_encode(['48' => "https://api.dicebear.com/7.x/initials/svg?seed={$fullName}"]),
        'link' => "/customers/temp",
      ]);
    }

    echo "✅ 200 Yazd customers created!\n";
  }
}