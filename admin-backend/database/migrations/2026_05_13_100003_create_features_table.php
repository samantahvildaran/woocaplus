<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('features', function (Blueprint $table) {
      $table->id();
      $table->string('name');
      $table->text('description')->nullable();
      $table->string('category')->default('general');
      $table->boolean('is_active')->default(true);
      $table->integer('usage_count')->default(0);
      $table->timestamps();
    });

    Schema::create('package_feature', function (Blueprint $table) {
      $table->id();
      $table->foreignId('package_id')->constrained('packages')->cascadeOnDelete();
      $table->foreignId('feature_id')->constrained('features')->cascadeOnDelete();
      $table->timestamps();
    });
  }

  public function down(): void
  {
    Schema::dropIfExists('package_feature');
    Schema::dropIfExists('features');
  }
};