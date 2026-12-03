<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class HeroAccountSeeder extends Seeder
{
    public function run(): void
    {
        $roster = json_decode(file_get_contents(base_path('../shared/hero-roster.json')), true, flags: JSON_THROW_ON_ERROR);
        foreach ($roster as $hero) {
            DB::transaction(function () use ($hero) {
                if (! DB::table('hero_studios')->insertOrIgnore(['hero_id' => $hero['id']])) {
                    return;
                }
                $name = 'hos-'.Str::slug($hero['name']);
                if (User::where('name', $name)->exists()) {
                    $name .= '-'.Str::lower(Str::random(8));
                }
                $user = User::create(['name' => $name, 'email' => Str::uuid().'@heroes.invalid', 'password' => Str::random(64)]);
                DB::table('profiles')->insert(['user_id' => $user->id, 'display_name' => $hero['name']]);
                DB::table('hero_studios')->where('hero_id', $hero['id'])->update(['user_id' => $user->id]);
            });
        }
    }
}
