<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('hosting_databases', function (Blueprint $table) {
            $table->string('db_type', 10)->default('mariadb')->after('db_user');
            $table->string('host', 255)->default('localhost')->after('db_type');
            $table->unsignedInteger('size_mb')->default(0)->after('host');
            $table->enum('status', ['active', 'suspended'])->default('active')->after('size_mb');
        });
    }

    public function down(): void
    {
        Schema::table('hosting_databases', function (Blueprint $table) {
            $table->dropColumn(['db_type', 'host', 'size_mb', 'status']);
        });
    }
};
