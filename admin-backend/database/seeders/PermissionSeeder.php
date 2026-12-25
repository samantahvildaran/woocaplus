<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Permission;

class PermissionSeeder extends Seeder
{
  public function run(): void
  {
    Permission::create([
      'name' => 'مدیر کل',
      'menus' => ['dashboard', 'customers', 'packages', 'support', 'employees', 'marketing', 'finance', 'settings'],
    ]);

    Permission::create([
      'name' => 'پشتیبانی',
      'menus' => ['dashboard', 'customers', 'support'],
    ]);

    Permission::create([
      'name' => 'کاربر عادی',
      'menus' => ['dashboard', 'customers'],
    ]);

    echo "✅ 3 permissions created!\n";
  }
}