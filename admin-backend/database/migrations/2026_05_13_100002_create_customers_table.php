<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('customers', function (Blueprint $table) {
      $table->id();
      $table->string('name');
      $table->string('slug')->unique();
      $table->string('email')->nullable();
      $table->string('mobile', 11)->nullable();
      $table->string('person_type')->default('حقیقی');
      $table->string('company_name')->nullable();
      $table->string('website_url')->nullable();
      $table->foreignId('package_id')->nullable()->constrained('packages')->nullOnDelete();
      $table->string('package_name')->nullable();
      $table->decimal('package_price', 15, 2)->default(0);
      $table->date('purchase_date')->nullable();
      $table->date('activation_date')->nullable();
      $table->string('payment_status')->default('پرداخت نشده');
      $table->string('system_status')->default('غیرفعال');
      $table->json('avatar_urls')->nullable();
      $table->string('link')->nullable();
      $table->timestamps();
    });
  }

  public function down(): void
  {
    Schema::dropIfExists('customers');
  }
};