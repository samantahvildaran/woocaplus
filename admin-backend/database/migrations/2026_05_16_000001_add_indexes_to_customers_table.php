<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
  public function up(): void
  {
    Schema::table('customers', function (Blueprint $table) {
      $table->index('purchase_date', 'idx_customers_purchase_date');
      $table->index('activation_date', 'idx_customers_activation_date');
      $table->index('mobile', 'idx_customers_mobile');
      $table->index('email', 'idx_customers_email');
      $table->index('slug', 'idx_customers_slug');
      $table->index('package_name', 'idx_customers_package_name');
      $table->index('payment_status', 'idx_customers_payment_status');
      $table->index('system_status', 'idx_customers_system_status');
      $table->index('name', 'idx_customers_name');
    });

    // ایندکس ترکیبی برای لیست‌های پرتکرار
    Schema::table('customers', function (Blueprint $table) {
      $table->index(
        ['package_name', 'payment_status', 'system_status', 'purchase_date'],
        'idx_customers_filters_purchase_date'
      );
    });
  }

  public function down(): void
  {
    Schema::table('customers', function (Blueprint $table) {
      $table->dropIndex('idx_customers_purchase_date');
      $table->dropIndex('idx_customers_activation_date');
      $table->dropIndex('idx_customers_mobile');
      $table->dropIndex('idx_customers_email');
      $table->dropIndex('idx_customers_slug');
      $table->dropIndex('idx_customers_package_name');
      $table->dropIndex('idx_customers_payment_status');
      $table->dropIndex('idx_customers_system_status');
      $table->dropIndex('idx_customers_name');
      $table->dropIndex('idx_customers_filters_purchase_date');
    });
  }
};