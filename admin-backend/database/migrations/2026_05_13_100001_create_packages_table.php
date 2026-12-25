<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('packages', function (Blueprint $table) {
      $table->id();
      $table->string('name');
      $table->string('slug')->unique();
      $table->decimal('price', 15, 2);
      $table->integer('duration');
      $table->text('description')->nullable();
      $table->json('features')->nullable();
      $table->string('color')->default('#6366F1');
      $table->string('icon')->default('package');
      $table->string('status')->default('فعال');
      $table->integer('customers_count')->default(0);
      $table->decimal('total_revenue', 15, 2)->default(0);
      $table->boolean('is_popular')->default(false);
      $table->timestamps();
    });
  }

  public function down(): void
  {
    Schema::dropIfExists('packages');
  }
};