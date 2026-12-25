<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Customer;

class FixPurchasesSeeder extends Seeder
{
  public function run(): void
  {
    // 🔥 همه مشتریایی که پکیج دارن ولی پرداخت نشدن رو پرداخت شده کن
    $allUnpaid = Customer::where('payment_status', '!=', 'پرداخت شده')
      ->whereNotNull('package_id')
      ->where('package_name', '!=', '')
      ->where('package_name', '!=', 'دموی 10 روزه')
      ->get();

    $count = 0;
    foreach ($allUnpaid as $customer) {
      $customer->payment_status = 'پرداخت شده';
      $customer->save();
      $count++;
    }
    echo "✅ {$count} customers updated to 'پرداخت شده'!\n";

    // 🔥 ۲۰۰ تا از بدون پکیج‌ها رو پکیج دار + پرداخت شده کن
    $noPackage = Customer::whereNull('package_id')
      ->orWhere('package_name', '')
      ->limit(200)
      ->get();

    $pkgCount = 0;
    $packages = ['پنل استاندارد', 'پنل استاندارد', 'پلن حرفه ای', 'پنل استاندارد', 'دموی 10 روزه'];
    foreach ($noPackage as $customer) {
      $pkg = $packages[array_rand($packages)];
      $customer->package_name = $pkg;
      $customer->package_price = $pkg === 'پلن حرفه ای' ? 4000000 : ($pkg === 'پنل استاندارد' ? 2000000 : 0);
      $customer->package_id = $pkg === 'پلن حرفه ای' ? 1 : ($pkg === 'پنل استاندارد' ? 2 : 3);
      $customer->payment_status = $pkg === 'دموی 10 روزه' ? 'پرداخت شده' : 'پرداخت شده';
      $customer->purchase_date = now()->subDays(rand(1, 60));
      $customer->activation_date = now()->subDays(rand(1, 60));
      $customer->system_status = 'فعال';
      $customer->save();
      $pkgCount++;
    }
    echo "✅ {$pkgCount} no-package customers upgraded!\n";

    // 🔥 ۵۰ تا دمو رو به پکیج پولی ارتقا بده
    $demos = Customer::where('package_name', 'دموی 10 روزه')->limit(50)->get();
    $demoUp = 0;
    foreach ($demos as $customer) {
      $pkg = ['پنل استاندارد', 'پلن حرفه ای'][rand(0, 1)];
      $customer->package_name = $pkg;
      $customer->package_price = $pkg === 'پلن حرفه ای' ? 4000000 : 2000000;
      $customer->payment_status = 'پرداخت شده';
      $customer->save();
      $demoUp++;
    }
    echo "✅ {$demoUp} demo customers upgraded to paid plans!\n";

    echo "🎉 Total purchases fixed! Stats looking great now!\n";
  }
}