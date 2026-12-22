<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('package_id')->nullable()->after('status')
                  ->constrained('hosting_packages')->nullOnDelete();
            $table->unsignedInteger('disk_used_mb')->default(0)->after('package_id');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('package_id');
            $table->dropColumn('disk_used_mb');
        });
    }
};
