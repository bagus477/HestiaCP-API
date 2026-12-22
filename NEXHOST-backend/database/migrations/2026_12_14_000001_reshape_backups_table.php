<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('backups', function (Blueprint $table) {
            $table->dropConstrainedForeignId('website_id');
            $table->foreignId('user_id')->after('id')->constrained()->cascadeOnDelete();
            $table->string('filename')->unique()->after('user_id');
            $table->string('backup_type', 20)->default('full')->after('filename');
            $table->json('components')->nullable()->after('backup_type');
            $table->string('format', 10)->default('tar')->after('components');
            $table->string('location', 20)->default('local')->after('format');
        });
    }

    public function down(): void
    {
        Schema::table('backups', function (Blueprint $table) {
            $table->dropConstrainedForeignId('user_id');
            $table->dropColumn(['filename', 'backup_type', 'components', 'format', 'location']);
            $table->foreignId('website_id')->nullable()->constrained()->cascadeOnDelete();
        });
    }
};
