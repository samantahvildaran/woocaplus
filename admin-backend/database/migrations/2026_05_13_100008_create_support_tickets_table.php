<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
  public function up(): void
  {
    Schema::create('support_tickets', function (Blueprint $table) {
      $table->id();
      $table->string('title');
      $table->string('customer_name');
      $table->string('customer_email');
      $table->string('tag');
      $table->timestamp('opened_at');
      $table->string('short_date')->nullable();
      $table->string('status')->default('باز');
      $table->string('channel')->default('چت');
      $table->text('snippet')->nullable();
      $table->text('body');
      $table->string('priority')->default('کم');
      $table->string('assigned_to')->nullable();
      $table->bigInteger('timestamp')->nullable();
      $table->timestamps();
    });
  }

  public function down(): void
  {
    Schema::dropIfExists('support_tickets');
  }
};