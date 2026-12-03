<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', fn (Blueprint $t) => $t->timestamp('deletion_due_at')->nullable()->index());
        foreach (['seats', 'audit_log'] as $table) {
            Schema::table($table, fn (Blueprint $t) => $t->unsignedBigInteger('user_id')->nullable()->change());
        }
        Schema::create('hero_studios', function (Blueprint $t) {
            $t->string('hero_id')->primary();
            $t->foreignId('user_id')->nullable()->unique()->constrained()->nullOnDelete();
            $t->text('brief')->nullable();
            $t->string('invite_hash', 64)->nullable()->unique();
            $t->timestamp('invite_expires_at')->nullable();
            $t->timestamp('claimed_at')->nullable();
        });
        Schema::create('player_images', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('kind', 16);
            $t->uuid('version')->unique();
            $t->string('mime', 32);
            $t->mediumText('encoded');
            $t->unique(['user_id', 'kind']);
        });
        Schema::create('friendships', function (Blueprint $t) {
            $t->id();
            $t->foreignId('lower_id')->constrained('users')->cascadeOnDelete();
            $t->foreignId('upper_id')->constrained('users')->cascadeOnDelete();
            $t->boolean('lower_invited');
            $t->timestamp('accepted_at')->nullable();
            $t->unique(['lower_id', 'upper_id']);
        });
        Schema::create('chat_messages', function (Blueprint $t) {
            $t->id();
            $t->foreignId('friendship_id')->constrained()->cascadeOnDelete();
            $t->foreignId('sender_id')->constrained('users')->cascadeOnDelete();
            $t->string('body', 2000);
            $t->timestamp('created_at');
            $t->index(['friendship_id', 'id']);
        });

        $mysql = DB::getDriverName() !== 'sqlite';
        $this->guardInsert('friendships', 'ordered_friend_pair', 'NEW.lower_id >= NEW.upper_id', $mysql);
        $this->guardInsert('chat_messages', 'accepted_friends_only',
            'NOT EXISTS (SELECT 1 FROM friendships WHERE id = NEW.friendship_id AND accepted_at IS NOT NULL AND NEW.sender_id IN (lower_id, upper_id))', $mysql);
    }

    private function guardInsert(string $table, string $trigger, string $condition, bool $mysql): void
    {
        $guard = $mysql
            ? "FOR EACH ROW BEGIN IF $condition THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = '$trigger'; END IF; END"
            : "WHEN $condition BEGIN SELECT RAISE(ABORT, '$trigger'); END";
        DB::unprepared("CREATE TRIGGER $trigger BEFORE INSERT ON $table $guard");
    }

    public function down(): void
    {
        foreach (['seats', 'audit_log'] as $table) {
            if (DB::table($table)->whereNull('user_id')->exists()) {
                throw new RuntimeException('A korábbi séma nem támogatja a törölt fiókok névtelen előzményeit.');
            }
        }
        foreach (['chat_messages', 'friendships', 'player_images', 'hero_studios'] as $table) {
            Schema::dropIfExists($table);
        }
        foreach (['seats', 'audit_log'] as $table) {
            Schema::table($table, fn (Blueprint $t) => $t->unsignedBigInteger('user_id')->nullable(false)->change());
        }
        Schema::table('users', function (Blueprint $t) {
            $t->dropIndex(['deletion_due_at']);
            $t->dropColumn('deletion_due_at');
        });
    }
};
