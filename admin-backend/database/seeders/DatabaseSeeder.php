<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Package;
use App\Models\Feature;
use App\Models\Customer;
use App\Models\ClubMember;
use App\Models\Campaign;
use App\Models\Reward;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // ========== USERS ==========
        $admin = User::create([
            'mobile' => '09123456789',
            'password' => bcrypt('password123'),
            'name' => 'مدیر سیستم',
            'email' => 'admin@example.com',
            'avatar' => '/avatar.webp',
            'has_password' => true,
            'is_admin' => true,
            'notifications_count' => 5,
            'inbox_count' => 3,
            'last_login' => now(),
        ]);

        // ========== PACKAGES ==========
        $demoPackage = Package::create([
            'name' => 'دموی 10 روزه',
            'slug' => 'demo-10-days',
            'price' => 0,
            'duration' => 10,
            'description' => 'پکیج رایگان برای آزمایش سیستم باشگاه مشتریان به مدت ۱۰ روز',
            'features' => json_encode([
                'امکانات طرح رایگان باشگاه مشتریان',
                'گزارش کلی',
                'ارسال تیکت',
                'پشتیبانی ایمیلی',
                'محدودیت ۱۰۰ مشتری'
            ]),
            'color' => '#10b981',
            'icon' => 'sparkles',
            'status' => 'فعال',
            'customers_count' => 5,
            'total_revenue' => 0,
            'is_popular' => false,
        ]);

        $standardPackage = Package::create([
            'name' => 'پنل استاندارد',
            'slug' => 'panel-standard',
            'price' => 2000000,
            'duration' => 30,
            'description' => 'پکیج استاندارد باشگاه مشتریان با امکانات کامل',
            'features' => json_encode([
                'همه امکانات طرح رایگان',
                'گزارش‌های پیشرفته',
                'باشگاه مشتریان',
                'پشتیبانی تلفنی',
                'نامحدود مشتری'
            ]),
            'color' => '#6366F1',
            'icon' => 'star',
            'status' => 'فعال',
            'customers_count' => 12,
            'total_revenue' => 24000000,
            'is_popular' => true,
        ]);

        $proPackage = Package::create([
            'name' => 'پلن حرفه‌ای',
            'slug' => 'plan-professional',
            'price' => 5000000,
            'duration' => 90,
            'description' => 'پکیج حرفه‌ای با تمام امکانات ویژه و اختصاصی',
            'features' => json_encode([
                'همه امکانات پنل استاندارد',
                'API اختصاصی',
                'شخصی‌سازی کامل',
                'پشتیبانی ۲۴/۷',
                'مشاوره بازاریابی',
                'گزارش‌های هوش مصنوعی'
            ]),
            'color' => '#8b5cf6',
            'icon' => 'crown',
            'status' => 'فعال',
            'customers_count' => 3,
            'total_revenue' => 15000000,
            'is_popular' => false,
        ]);

        // ========== FEATURES ==========
        $feature1 = Feature::create([
            'name' => 'پشتیبانی حرفه ای',
            'description' => 'پشتیبانی حرفه ای و پر سرعت و حل مشکلات',
            'category' => 'support',
            'is_active' => true,
            'usage_count' => 25,
        ]);

        $feature2 = Feature::create([
            'name' => 'گزارش‌گیری پیشرفته',
            'description' => 'گزارش‌های تحلیلی و نمودارهای پیشرفته',
            'category' => 'report',
            'is_active' => true,
            'usage_count' => 18,
        ]);

        $feature3 = Feature::create([
            'name' => 'اتصال به درگاه پرداخت',
            'description' => 'اتصال به درگاه‌های پرداخت آنلاین',
            'category' => 'payment',
            'is_active' => true,
            'usage_count' => 5,
        ]);

        // Attach features to packages
        $standardPackage->features()->attach([$feature1->id, $feature2->id]);
        $proPackage->features()->attach([$feature1->id, $feature2->id, $feature3->id]);

        // ========== CUSTOMERS ==========
        $customers = [
            [
                'name' => 'مریم صادقی',
                'slug' => 'maryam-sadeghi',
                'email' => 'maryam.sadeghi@example.com',
                'mobile' => '09126789012',
                'website_name' => 'کافه و قنادی مریم',
                'website_url' => 'cafe-maryam.ir',
                'package_id' => $standardPackage->id,
                'package_name' => $standardPackage->name,
                'package_price' => $standardPackage->price,
                'purchase_date' => '2024-02-01',
                'activation_date' => '2024-02-03',
                'payment_status' => 'پرداخت شده',
                'system_status' => 'فعال',
                'avatar_urls' => json_encode(['48' => 'https://api.dicebear.com/7.x/initials/svg?seed=مریم صادقی']),
                'link' => '/customers/1',
            ],
            [
                'name' => 'علی محمدی',
                'slug' => 'ali-mohammadi',
                'email' => 'ali.mohammadi@example.com',
                'mobile' => '09121234567',
                'website_name' => 'فروشگاه علی',
                'website_url' => 'ali-shop.ir',
                'package_id' => $standardPackage->id,
                'package_name' => $standardPackage->name,
                'package_price' => $standardPackage->price,
                'purchase_date' => '2024-03-15',
                'activation_date' => '2024-03-20',
                'payment_status' => 'پرداخت شده',
                'system_status' => 'فعال',
                'avatar_urls' => json_encode(['48' => 'https://api.dicebear.com/7.x/initials/svg?seed=علی محمدی']),
                'link' => '/customers/2',
            ],
            [
                'name' => 'سارا احمدی',
                'slug' => 'sara-ahmadi',
                'email' => 'sara.ahmadi@example.com',
                'mobile' => '09131112233',
                'website_name' => 'بوتیک سارا',
                'website_url' => 'sara-boutique.ir',
                'package_id' => $proPackage->id,
                'package_name' => $proPackage->name,
                'package_price' => $proPackage->price,
                'purchase_date' => '2024-06-01',
                'activation_date' => '2024-06-05',
                'payment_status' => 'پرداخت شده',
                'system_status' => 'فعال',
                'avatar_urls' => json_encode(['48' => 'https://api.dicebear.com/7.x/initials/svg?seed=سارا احمدی']),
                'link' => '/customers/3',
            ],
        ];

        foreach ($customers as $customerData) {
            $customer = Customer::create($customerData);
            $customer->link = "/customers/{$customer->id}";
            $customer->save();
        }

        // ========== CLUB MEMBERS ==========
        $clubMember1 = ClubMember::create([
            'customer_id' => 1,
            'full_name' => 'آرمان قاسمی',
            'profile_url' => '/customers/profile/1',
            'mobile' => '09120000001',
            'email' => 'arman@example.com',
            'code' => 'CUST-001234',
            'level' => 'الماس',
            'total_points' => 12850,
            'usable_points' => 11200,
            'last_purchase_date' => '2025-10-11',
            'last_purchase_amount' => 4850000,
            'status' => 'فعال',
            'avatar_url' => 'https://i.pravatar.cc/80?img=11',
            'national_id' => '1234567890',
            'birth_date' => '1998-04-21',
            'gender' => 'مرد',
            'address' => 'تهران، سعادتآباد، خیابان ...',
            'postal_code' => '1999999999',
            'province' => 'tehran',
        ]);

        // Purchases for club member
        DB::table('club_member_purchases')->insert([
            [
                'club_member_id' => $clubMember1->id,
                'date' => '2025-10-11',
                'channel' => 'POS',
                'amount' => 4850000,
                'earned_points' => 480,
                'invoice_no' => 'INV-9148',
            ],
            [
                'club_member_id' => $clubMember1->id,
                'date' => '2025-09-30',
                'channel' => 'آنلاین',
                'amount' => 2750000,
                'earned_points' => 270,
                'invoice_no' => 'INV-9031',
            ],
        ]);

        // Vouchers
        DB::table('club_member_vouchers')->insert([
            [
                'club_member_id' => $clubMember1->id,
                'title' => 'کوپن 10٪',
                'status' => 'فعال',
                'gained_at' => '2025-09-01',
            ],
            [
                'club_member_id' => $clubMember1->id,
                'title' => 'ارسال رایگان',
                'status' => 'استفاده‌شده',
                'gained_at' => '2025-08-15',
            ],
        ]);

        // ========== CAMPAIGNS ==========
        Campaign::create([
            'campaign_id' => 'CMP-1001',
            'name' => 'تخفیف پاییزه',
            'href' => '/sales/campaigns/CMP-1001',
            'type' => 'تخفیف',
            'status' => 'فعال',
            'start_at' => '2026-01-01',
            'end_at' => '2026-03-30',
            'participants_total' => 3200,
            'participants_today' => 45,
            'conversion_rate' => 0.035,
            'orders_count' => 856,
            'orders_percent' => 67,
            'total_amount' => 9850000000,
            'amount_percent' => 42,
        ]);

        Campaign::create([
            'campaign_id' => 'CMP-1002',
            'name' => 'قرعه‌کشی نوروز',
            'href' => '/sales/campaigns/CMP-1002',
            'type' => 'قرعه‌کشی',
            'status' => 'در حال اجرا',
            'start_at' => '2026-03-01',
            'end_at' => '2026-04-15',
            'participants_total' => 8500,
            'participants_today' => 120,
            'conversion_rate' => 0.065,
            'orders_count' => 2100,
            'orders_percent' => 78,
            'total_amount' => 24500000000,
            'amount_percent' => 65,
        ]);

        Campaign::create([
            'campaign_id' => 'CMP-1003',
            'name' => 'پیشنهاد ویژه تابستان',
            'href' => '/sales/campaigns/CMP-1003',
            'type' => 'پیشنهاد',
            'status' => 'پایان‌یافته',
            'start_at' => '2025-06-01',
            'end_at' => '2025-09-30',
            'participants_total' => 12000,
            'participants_today' => 0,
            'conversion_rate' => 0.082,
            'orders_count' => 4500,
            'orders_percent' => 82,
            'total_amount' => 52000000000,
            'amount_percent' => 75,
        ]);

        // ========== REWARDS ==========
        Reward::create([
            'title' => 'پاداش نقرهای',
            'from_score' => 100,
            'to_score' => 500,
            'reward_type' => 'percent',
            'reward_value' => 10,
            'is_active' => true,
        ]);

        Reward::create([
            'title' => 'پاداش طلایی',
            'from_score' => 501,
            'to_score' => 2000,
            'reward_type' => 'percent',
            'reward_value' => 15,
            'is_active' => true,
        ]);

        Reward::create([
            'title' => 'پاداش الماس',
            'from_score' => 2001,
            'to_score' => 10000,
            'reward_type' => 'percent',
            'reward_value' => 25,
            'is_active' => true,
        ]);

        // ========== NOTIFICATIONS ==========
        DB::table('notifications')->insert([
            [
                'name' => 'سفارش شما با موفقیت ثبت شد',
                'icon' => 'FiShoppingBag',
                'send_time' => '2026-05-10 16:10:00',
                'un_read' => false,
            ],
            [
                'name' => 'کمپین جدید تخفیف بهاره شروع شد',
                'icon' => 'FiPercent',
                'send_time' => '2026-05-12 09:30:00',
                'un_read' => true,
            ],
            [
                'name' => 'گزارش ماهانه آماده دانلود است',
                'icon' => 'FiFileText',
                'send_time' => '2026-05-13 08:00:00',
                'un_read' => true,
            ],
        ]);

        // ========== INBOX MESSAGES ==========
        DB::table('inbox_messages')->insert([
            [
                'name' => 'جین کوپر',
                'avatar' => '/avatars/1.png',
                'message' => 'نسخه‌ی جدید طراحی داشبورد برای بازبینی آماده است…',
                'send_time' => 72,
                'un_read' => true,
            ],
            [
                'name' => 'الکس جانسون',
                'avatar' => '/avatars/2.png',
                'message' => 'گزارش فروش هفتگی رو برات فرستادم، لطفاً چک کن.',
                'send_time' => 45,
                'un_read' => true,
            ],
        ]);
    }
}