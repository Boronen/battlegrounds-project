<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\HeroAccountSeeder;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class CommunityUpgradeTest extends TestCase
{
    public function test_upgrade_preserves_existing_login_ranking_and_finished_match(): void
    {
        config([
            'database.default' => 'upgrade',
            'database.connections.upgrade' => [
                'driver' => 'sqlite',
                'database' => ':memory:',
                'foreign_key_constraints' => true,
            ],
        ]);
        $path = 'database/migrations/';
        $this->artisan('migrate', ['--path' => [
            $path.'0001_01_01_000000_create_users_table.php',
            $path.'2026_11_23_000001_create_battleground.php',
        ]])->assertSuccessful();

        $player = User::factory()->create(['name' => 'hos-vera', 'password' => 'existing-password']);
        DB::table('profiles')->insert(['user_id' => $player->id, 'display_name' => 'Vera', 'rating' => 1537]);
        $game = DB::table('games')->insertGetId(['code' => 'REGI1234', 'mode' => 'ranked', 'status' => 'finished', 'seed' => 42]);
        DB::table('seats')->insert(['game_id' => $game, 'user_id' => $player->id, 'place' => 1, 'delta' => 27]);

        $this->artisan('migrate')->assertSuccessful();
        $this->seed(HeroAccountSeeder::class);

        $this->postJson('/api/login', ['email' => $player->email, 'password' => 'existing-password'])
            ->assertOk()->assertJsonPath('id', $player->id)->assertJsonPath('hero_id', null);
        $this->getJson('/api/leaderboard')->assertOk()->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.name', 'hos-vera')->assertJsonPath('data.0.rating', 1537);
        $this->getJson('/api/profiles/hos-vera/matches')->assertJsonPath('data.0.id', $game)
            ->assertJsonPath('data.0.place', 1)->assertJsonPath('data.0.delta', 27);
        $this->getJson("/api/matches/$game")->assertJsonPath('players.0.name', 'hos-vera');
        $this->assertDatabaseCount('hero_studios', 35);
    }
}
