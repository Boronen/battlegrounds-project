<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class HeroStudioController extends Controller
{
    public function show(Request $request)
    {
        $studio = DB::table('hero_studios')->where('user_id', $request->user()->id)
            ->firstOrFail(['hero_id', 'brief']);
        $studio->reference = DB::table('player_images')->where(['user_id' => $request->user()->id, 'kind' => 'reference'])->value('version');

        return $studio;
    }

    public function save(Request $request)
    {
        $studio = $this->show($request);
        $data = $request->validate(['brief' => 'present|nullable|string|max:4000']);
        DB::table('hero_studios')->where('hero_id', $studio->hero_id)->update($data);

        return $this->show($request);
    }

    public function accounts()
    {
        return DB::table('hero_studios')->join('profiles', 'profiles.user_id', '=', 'hero_studios.user_id')
            ->orderBy('display_name')->get(['hero_id', 'display_name', 'claimed_at']);
    }

    public function invite(string $heroId)
    {
        return DB::transaction(function () use ($heroId) {
            $studio = DB::table('hero_studios')->where('hero_id', $heroId)->whereNotNull('user_id')->lockForUpdate()->firstOrFail();
            abort_if($studio->claimed_at, 409, 'Ezt a hősfiókot már aktiválták.');
            $code = Str::random(40);
            DB::table('hero_studios')->where('hero_id', $heroId)->update([
                'invite_hash' => hash('sha256', $code), 'invite_expires_at' => now()->addDay(),
            ]);

            return response()->json(['code' => $code])->header('Cache-Control', 'no-store');
        });
    }

    public function activate(Request $request)
    {
        $data = $request->validate(['code' => 'required|string|size:40', 'email' => 'required|email|max:254|unique:users',
            'password' => 'required|string|min:8|max:72|confirmed']);
        $user = DB::transaction(function () use ($data) {
            $studio = DB::table('hero_studios')->where('invite_hash', hash('sha256', $data['code']))
                ->where('invite_expires_at', '>', now())->whereNull('claimed_at')->lockForUpdate()->first();
            abort_unless($studio && $studio->user_id, 422, 'A meghívókód érvénytelen vagy lejárt.');
            $user = User::where('suspended', false)->findOrFail($studio->user_id);
            $user->update(['email' => $data['email'], 'password' => $data['password']]);
            DB::table('hero_studios')->where('hero_id', $studio->hero_id)->update([
                'claimed_at' => now(), 'invite_hash' => null, 'invite_expires_at' => null,
            ]);

            return $user;
        });
        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return response()->noContent();
    }
}
