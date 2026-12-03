<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\AccountDeletion;
use Database\Seeders\HeroAccountSeeder;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PlayerCommunityTest extends TestCase
{
    use RefreshDatabase;

    private function player(string $name): User
    {
        $user = User::factory()->create(['name' => $name, 'password' => 'player-password']);
        DB::table('profiles')->insert(['user_id' => $user->id, 'display_name' => $name]);

        return $user;
    }

    private function gif(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('avatar.gif', base64_decode('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='));
    }

    public function test_friend_invitation_and_private_conversation(): void
    {
        $a = $this->player('alfa');
        $b = $this->player('beta');
        $c = $this->player('gamma');
        $this->actingAs($a)->postJson('/api/friends', ['name' => 'alfa'])->assertUnprocessable();
        $this->postJson('/api/friends', ['name' => 'beta'])->assertNoContent();
        $row = $this->getJson('/api/friends')->assertJsonPath('0.status', 'outgoing')->json('0.id');
        $url = "/api/friends/$row";
        $this->patchJson($url, ['action' => 'accept'])->assertForbidden();
        $this->postJson("$url/messages", ['body' => 'korai'])->assertNotFound();
        $this->actingAs($b)->postJson('/api/friends', ['name' => 'alfa'])->assertConflict();
        $this->getJson('/api/friends')->assertJsonPath('0.status', 'incoming');
        $this->patchJson($url, ['action' => 'accept'])->assertNoContent();
        $id = $this->postJson("$url/messages", ['body' => 'Szia!'])->assertCreated()->json('id');
        $this->actingAs($a)->getJson("$url/messages")->assertJsonPath('0.body', 'Szia!');
        $this->getJson("$url/messages?after=$id")->assertJsonCount(0);
        $this->postJson("$url/messages", ['body' => 'Viszont!'])->assertCreated();
        $this->actingAs($c)->getJson("$url/messages")->assertNotFound();
        $this->postJson("$url/messages", ['body' => 'idegen'])->assertNotFound();
        $this->expectException(QueryException::class);
        DB::table('chat_messages')->insert(['friendship_id' => $row, 'sender_id' => $c->id, 'body' => 'idegen', 'created_at' => now()]);
    }

    public function test_game_invite_is_private_expires_and_joins_the_original_room(): void
    {
        $host = $this->player('host');
        $guest = $this->player('guest');
        $other = $this->player('outside');
        $this->actingAs($host)->postJson('/api/friends', ['name' => 'guest'])->assertNoContent();
        $id = $this->getJson('/api/friends')->json('0.id');
        $path = "/api/friends/$id";
        $this->postJson("$path/invite")->assertNotFound();
        $this->actingAs($guest)->patchJson($path, ['action' => 'accept'])->assertNoContent();
        $this->actingAs($host)->postJson("$path/invite")->assertNoContent();
        $room = $this->getJson('/api/lobbies/current')->assertJsonPath('mode', 'private')->json('id');
        $this->postJson("$path/invite")->assertNoContent();
        $this->assertDatabaseCount('friend_game_invites', 1);
        $this->postJson("$path/join")->assertNotFound();
        $this->actingAs($other)->postJson("$path/join")->assertNotFound();
        $this->actingAs($guest)->getJson('/api/friends')->assertJsonPath('0.invite', 'received');
        $this->travel(16)->minutes();
        $this->postJson("$path/join")->assertNotFound();
        $this->actingAs($host)->postJson("$path/invite")->assertNoContent();
        $this->actingAs($guest)->postJson("$path/join")->assertNoContent();
        $this->getJson('/api/lobbies/current')->assertJsonPath('id', $room)->assertJsonCount(2, 'members');
        $this->assertDatabaseCount('friend_game_invites', 0);
    }

    public function test_one_time_activation_private_studio_and_image_visibility(): void
    {
        $this->seed(HeroAccountSeeder::class);
        $this->seed(HeroAccountSeeder::class);
        $this->assertDatabaseCount('users', 35);
        $admin = $this->player('operator');
        $admin->forceFill(['role' => 'admin'])->save();
        $ordinary = $this->player('regular');
        $this->actingAs($ordinary)->postJson('/api/admin/heroes/original-3/invite')->assertForbidden();
        $this->getJson('/api/me/studio')->assertNotFound();
        $code = $this->actingAs($admin)->postJson('/api/admin/heroes/original-3/invite')->assertOk()->json('code');
        $this->postJson('/api/logout')->assertNoContent();
        auth()->forgetGuards();
        auth()->shouldUse('web');
        $payload = ['code' => $code, 'email' => 'vera@example.test', 'password' => 'personal-password', 'password_confirmation' => 'personal-password'];
        $this->postJson('/api/hero-activation', $payload)->assertNoContent();
        $this->getJson('/api/me/studio')->assertOk()->assertJsonPath('hero_id', 'original-3');
        $this->patchJson('/api/me/studio', ['brief' => 'Nyúl és kamera', 'hero_id' => 'original-2'])->assertJsonPath('hero_id', 'original-3');
        $ref = $this->postJson('/api/me/images/reference', ['image' => $this->gif()])->assertOk()->json('version');
        $this->get("/api/me/reference/$ref")->assertOk()->assertHeader('Content-Type', 'image/gif');
        $this->get("/api/images/$ref")->assertNotFound();
        $avatar = $this->postJson('/api/me/images/avatar', ['image' => $this->gif()])->assertOk()->json('version');
        $this->get("/api/images/$avatar")->assertOk()->assertContent($this->gif()->getContent());
        $this->postJson('/api/me/images/banner', ['image' => UploadedFile::fake()->createWithContent('renamed.png', 'plain text')])->assertUnprocessable();
        $this->postJson('/api/me/images/banner', ['image' => UploadedFile::fake()->createWithContent('other.svg', '<svg/>')])->assertUnprocessable();
        $this->actingAs($ordinary)->get("/api/me/reference/$ref")->assertNotFound();
        $this->postJson('/api/hero-activation', array_replace($payload, ['email' => 'other@example.test']))->assertUnprocessable();
        $this->assertDatabaseHas('hero_studios', ['hero_id' => 'original-2', 'brief' => null]);
    }

    public function test_deletion_can_be_cancelled_until_72_hours_then_erases_personal_data(): void
    {
        $user = $this->player('expire');
        $this->actingAs($user)->postJson('/api/me/deletion', ['current_password' => 'wrong'])->assertUnprocessable();
        $this->postJson('/api/me/images/banner', ['image' => $this->gif()])->assertOk();
        $this->postJson('/api/me/deletion', ['current_password' => 'player-password'])->assertOk();
        $this->travel(71)->hours();
        app(AccountDeletion::class)->purgeDue();
        $this->deleteJson('/api/me/deletion')->assertOk()->assertJsonPath('deletion_due_at', null);
        $this->travel(2)->hours();
        app(AccountDeletion::class)->purgeDue();
        $this->assertDatabaseHas('users', ['id' => $user->id]);
        $this->postJson('/api/me/deletion', ['current_password' => 'player-password'])->assertOk();
        $this->travel(72)->hours();
        $this->deleteJson('/api/me/deletion')->assertStatus(403);
        app(AccountDeletion::class)->purgeDue();
        $this->assertDatabaseMissing('users', ['id' => $user->id]);
        $this->assertDatabaseCount('player_images', 0);
        $this->assertDatabaseMissing('profiles', ['user_id' => $user->id]);
    }
}
