<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('club_members', function (Blueprint $table) {
      $table->id();
      $table->foreignId('customer_id')->nullable()->constrained('customers')->nullOnDelete();
      $table->string('full_name');
      $table->string('profile_url')->nullable();
      $table->string('mobile', 11)->nullable();
      $table->string('email')->nullable();
      $table->string('code')->unique();
      $table->string('level')->default('عادی');
      $table->integer('total_points')->default(0);
      $table->integer('usable_points')->default(0);
      $table->date('last_purchase_date')->nullable();
      $table->decimal('last_purchase_amount', 15, 2)->default(0);
      $table->string('status')->default('فعال');
      $table->string('avatar_url')->nullable();
      $table->string('national_id', 10)->nullable();
      $table->date('birth_date')->nullable();
      $table->string('gender')->nullable();
      $table->text('address')->nullable();
      $table->string('postal_code', 10)->nullable();
      $table->string('province')->nullable();
      $table->timestamps();
    });

    Schema::create('club_member_purchases', function (Blueprint $table) {
      $table->id();
      $table->foreignId('club_member_id')->constrained('club_members')->cascadeOnDelete();
      $table->date('date');
      $table->string('channel');
      $table->decimal('amount', 15, 2);
      $table->integer('earned_points')->default(0);
      $table->string('invoice_no')->nullable();
      $table->timestamps();
    });

    Schema::create('club_member_vouchers', function (Blueprint $table) {
      $table->id();
      $table->foreignId('club_member_id')->constrained('club_members')->cascadeOnDelete();
      $table->string('title');
      $table->string('status')->default('فعال');
      $table->date('gained_at');
      $table->timestamps();
    });

    Schema::create('club_member_messages', function (Blueprint $table) {
      $table->id();
      $table->foreignId('club_member_id')->constrained('club_members')->cascadeOnDelete();
      $table->string('via');
      $table->date('date');
      $table->string('subject');
      $table->boolean('answered')->default(false);
      $table->timestamps();
    });

    Schema::create('club_member_friends', function (Blueprint $table) {
      $table->id();
      $table->foreignId('club_member_id')->constrained('club_members')->cascadeOnDelete();
      $table->string('name');
      $table->string('code');
      $table->timestamps();
    });

    Schema::create('club_member_notes', function (Blueprint $table) {
      $table->id();
      $table->foreignId('club_member_id')->constrained('club_members')->cascadeOnDelete();
      $table->text('text');
      $table->string('author');
      $table->timestamp('created_at')->useCurrent();
    });

    Schema::create('club_member_activities', function (Blueprint $table) {
      $table->id();
      $table->foreignId('club_member_id')->constrained('club_members')->cascadeOnDelete();
      $table->timestamp('when');
      $table->string('type');
      $table->string('detail');
      $table->timestamps();
    });
  }

  public function down(): void
  {
    Schema::dropIfExists('club_member_activities');
    Schema::dropIfExists('club_member_notes');
    Schema::dropIfExists('club_member_friends');
    Schema::dropIfExists('club_member_messages');
    Schema::dropIfExists('club_member_vouchers');
    Schema::dropIfExists('club_member_purchases');
    Schema::dropIfExists('club_members');
  }
};