<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class AccountDeletion
{
    public function purgeDue(): void
    {
        User::where('deletion_due_at', '<=', now())->select('id')->chunkById(100, function ($users) {
            foreach ($users as $candidate) {
                DB::transaction(function () use ($candidate) {
                    DB::table('matchmaking_lock')->lockForUpdate()->first();
                    $user = User::whereKey($candidate->id)->where('deletion_due_at', '<=', now())->lockForUpdate()->first();
                    if (! $user) {
                        return;
                    }
                    $seats = DB::table('seats')->where('user_id', $user->id);
                    $games = (clone $seats)->pluck('game_id');
                    DB::table('games')->whereIn('id', $games)->where('status', 'running')->update(['status' => 'void']);
                    $waiting = DB::table('games')->whereIn('id', $games)->where('status', 'waiting')->pluck('id');
                    (clone $seats)->whereIn('game_id', $waiting)->delete();
                    DB::table('games')->whereIn('id', $waiting)->whereNotIn('id', DB::table('seats')->select('game_id'))->update(['status' => 'void']);
                    $seats->update(['user_id' => null]);
                    DB::table('audit_log')->where('user_id', $user->id)->update(['user_id' => null]);
                    foreach (['game_tickets', 'sessions', 'profiles'] as $table) {
                        DB::table($table)->where('user_id', $user->id)->delete();
                    }
                    DB::table('password_reset_tokens')->where('email', $user->email)->delete();
                    DB::table('hero_studios')->where('user_id', $user->id)->update([
                        'brief' => null, 'invite_hash' => null, 'invite_expires_at' => null, 'claimed_at' => null,
                    ]);
                    $user->delete();
                }, 3);
            }
        });
    }
}
