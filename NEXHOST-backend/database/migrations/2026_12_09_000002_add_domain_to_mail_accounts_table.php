<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mail_accounts', function (Blueprint $table) {
            $table->foreignId('mail_domain_id')->nullable()->after('user_id')
                  ->constrained('mail_domains')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('mail_accounts', function (Blueprint $table) {
            $table->dropConstrainedForeignId('mail_domain_id');
        });
    }
};
