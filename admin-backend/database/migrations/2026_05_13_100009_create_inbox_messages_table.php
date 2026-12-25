<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('inbox_messages', function (Blueprint $table) {
      $table->id();
      $table->string('name');
      $table->string('avatar')->nullable();
      $table->text('message');
      $table->integer('send_time')->default(0);
      $table->boolean('un_read')->default(true);
      $table->timestamps();
    });
  }

  public function down(): void
  {
    Schema::dropIfExists('inbox_messages');
  }
};