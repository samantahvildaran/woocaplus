<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('rewards', function (Blueprint $table) {
      $table->id();
      $table->string('title');
      $table->integer('from_score');
      $table->integer('to_score');
      $table->string('reward_type')->default('percent');
      $table->decimal('reward_value', 10, 2);
      $table->boolean('is_active')->default(true);
      $table->timestamps();
    });
  }

  public function down(): void
  {
    Schema::dropIfExists('rewards');
  }
};