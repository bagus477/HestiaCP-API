<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('websites', function (Blueprint $table) {
            $table->string('type', 20)->default('wordpress')->after('domain');
            $table->string('php_version', 5)->default('8.2')->after('type');
            $table->boolean('ssl_active')->default(false)->after('php_version');
            $table->timestamp('last_deployed_at')->nullable()->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('websites', function (Blueprint $table) {
            $table->dropColumn(['type', 'php_version', 'ssl_active', 'last_deployed_at']);
        });
    }
};
