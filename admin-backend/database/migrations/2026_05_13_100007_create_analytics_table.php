<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('analytics', function (Blueprint $table) {
      $table->id();
      $table->date('date');
      $table->string('type')->default('daily');
      $table->integer('total_customers')->default(0);
      $table->integer('new_members')->default(0);
      $table->integer('club_members')->default(0);
      $table->integer('regular_customers')->default(0);
      $table->integer('total_sales')->default(0);
      $table->integer('orders_count')->default(0);
      $table->decimal('orders_percent', 5, 2)->default(0);
      $table->bigInteger('total_amount')->default(0);
      $table->decimal('amount_percent', 5, 2)->default(0);
      $table->integer('active_campaigns')->default(0);
      $table->integer('finished_campaigns')->default(0);
      $table->integer('running_campaigns')->default(0);
      $table->integer('high_roi_campaigns')->default(0);
      $table->json('province_data')->nullable();
      $table->json('platform_share')->nullable();
      $table->integer('new_member_orders')->default(0);
      $table->integer('club_member_orders')->default(0);
      $table->integer('returning_customer_orders')->default(0);
      $table->integer('total_orders')->default(0);
      $table->timestamps();

      $table->unique(['date', 'type']);
    });
  }

  public function down(): void
  {
    Schema::dropIfExists('analytics');
  }
};