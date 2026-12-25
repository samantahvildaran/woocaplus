<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('campaigns', function (Blueprint $table) {
      $table->id();
      $table->string('campaign_id', 50)->unique();
      $table->string('name');
      $table->string('href')->nullable();
      $table->string('type');
      $table->string('status')->default('پیش‌نویس');
      $table->date('start_at');
      $table->date('end_at');
      $table->integer('participants_total')->default(0);
      $table->integer('participants_today')->default(0);
      $table->decimal('conversion_rate', 5, 4)->default(0);
      $table->integer('orders_count')->default(0);
      $table->decimal('orders_percent', 5, 2)->default(0);
      $table->bigInteger('total_amount')->default(0);
      $table->decimal('amount_percent', 5, 2)->default(0);
      $table->timestamps();
    });

    Schema::create('campaign_participants', function (Blueprint $table) {
      $table->id();
      $table->foreignId('campaign_id')->constrained('campaigns')->cascadeOnDelete();
      $table->foreignId('club_member_id')->nullable()->constrained('club_members')->nullOnDelete();
      $table->timestamps();
    });
  }

  public function down(): void
  {
    Schema::dropIfExists('campaign_participants');
    Schema::dropIfExists('campaigns');
  }
};