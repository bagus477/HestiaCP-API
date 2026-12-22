<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('hosting_packages', function (Blueprint $table) {
            $table->unsignedInteger('bandwidth_gb')->default(50)->after('disk_quota_mb');
        });

        Schema::table('users', function (Blueprint $table) {
            // null = ikut paket
            $table->string('main_domain')->nullable()->unique()->after('package_id');
            $table->unsignedInteger('disk_quota_mb')->nullable()->after('disk_used_mb');
            $table->unsignedInteger('bandwidth_gb')->nullable()->after('disk_quota_mb');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['main_domain', 'disk_quota_mb', 'bandwidth_gb']);
        });
        Schema::table('hosting_packages', function (Blueprint $table) {
            $table->dropColumn('bandwidth_gb');
        });
    }
};
