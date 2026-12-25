<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('users', function (Blueprint $table) {
      $table->id();
      $table->string('mobile', 11)->unique();
      $table->string('password');
      $table->string('name');
      $table->string('email')->nullable()->unique();
      $table->string('avatar')->nullable();
      $table->boolean('has_password')->default(true);
      $table->boolean('is_admin')->default(false);
      $table->integer('notifications_count')->default(0);
      $table->integer('inbox_count')->default(0);
      $table->timestamp('last_login')->nullable();
      $table->timestamps();
    });
  }

  public function down(): void
  {
    Schema::dropIfExists('users');
  }
};