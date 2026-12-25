<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->string('national_code', 10)->nullable()->after('company_name');
            $table->string('postal_code', 10)->nullable()->after('national_code');
            $table->string('province')->nullable()->after('postal_code');
            $table->string('city')->nullable()->after('province');
            $table->text('address')->nullable()->after('city');
            $table->string('gender', 10)->nullable()->after('address');
            $table->date('birth_date')->nullable()->after('gender');
        });
    }

    public function down(): void
    {
        Schema::table('customers', function (Blueprint $table) {
            $table->dropColumn([
                'national_code',
                'postal_code',
                'province',
                'city',
                'address',
                'gender',
                'birth_date',
            ]);
        });
    }
};