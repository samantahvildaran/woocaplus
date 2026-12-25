<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('support_tickets', function (Blueprint $table) {
            $table->string('department')->default('عمومی')->after('tag');
            $table->json('attachments')->nullable()->after('body');
        });

        Schema::table('ticket_replies', function (Blueprint $table) {
            $table->json('attachments')->nullable()->after('body');
        });
    }

    public function down(): void
    {
        Schema::table('support_tickets', function (Blueprint $table) {
            $table->dropColumn(['department', 'attachments']);
        });

        Schema::table('ticket_replies', function (Blueprint $table) {
            $table->dropColumn('attachments');
        });
    }
};
