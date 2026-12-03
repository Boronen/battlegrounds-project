<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FriendController extends Controller
{
    public function index(Request $request)
    {
        $me = $request->user()->id;
        $friends = DB::table('friendships as f')
            ->join('users as u', function ($join) use ($me) {
                $join->on('u.id', '=', DB::raw('CASE WHEN f.lower_id = '.(int) $me.' THEN f.upper_id ELSE f.lower_id END'));
            })
            ->join('profiles as p', 'p.user_id', '=', 'u.id')
            ->leftJoin('player_images as avatar', fn ($j) => $j->on('avatar.user_id', '=', 'u.id')->where('avatar.kind', 'avatar'))
            ->leftJoin('friend_game_invites as i', fn ($j) => $j->on('i.friendship_id', '=', 'f.id')->where('i.expires_at', '>', now()))
            ->leftJoin('games as g', fn ($j) => $j->on('g.id', '=', 'i.game_id')->where('g.status', 'waiting'))
            ->where(fn ($q) => $q->where('f.lower_id', $me)->orWhere('f.upper_id', $me))
            ->select('f.id', 'f.lower_id', 'f.lower_invited', 'f.accepted_at', 'u.name', 'p.display_name', 'avatar.version as avatar', 'i.sender_id', 'g.id as game_id')
            ->selectSub(DB::table('sessions')->selectRaw('MAX(last_activity)')->whereColumn('user_id', 'u.id'), 'last_seen');
        return $friends->orderBy('p.display_name')->get()
            ->map(fn ($f) => ['id' => $f->id, 'name' => $f->name, 'display_name' => $f->display_name,
                'avatar' => $f->avatar, 'online' => $f->accepted_at && $f->last_seen >= now()->subMinutes(2)->timestamp,
                'invite' => $f->game_id ? ($f->sender_id == $me ? 'sent' : 'received') : null,
                'status' => $f->accepted_at ? 'accepted' : ($this->isSender($f, $me) ? 'outgoing' : 'incoming')]);
    }

    public function send(Request $request)
    {
        $name = $request->validate(['name' => 'required|string|max:30'])['name'];
        $me = $request->user()->id;
        $other = User::where('name', $name)->where('suspended', false)->value('id');
        abort_unless($other, 404, 'Nincs ilyen játékos.');
        abort_if($other === $me, 422, 'Saját magadnak nem küldhetsz meghívót.');
        $inserted = DB::table('friendships')->insertOrIgnore([
            'lower_id' => min($me, $other), 'upper_id' => max($me, $other), 'lower_invited' => $me < $other,
        ]);
        abort_unless($inserted, 409, 'Már van köztetek meghívás vagy barátság.');

        return response()->noContent();
    }

    public function respond(Request $request, int $id)
    {
        $action = $request->validate(['action' => 'required|in:accept,remove'])['action'];
        return DB::transaction(function () use ($request, $id, $action) {
            $me = $request->user()->id;
            $friend = $this->membership($me, $id)->lockForUpdate()->firstOrFail();
            $row = DB::table('friendships')->where('id', $id);
            if ($action === 'accept') {
                abort_if($this->isSender($friend, $me), 403);
                $row->whereNull('accepted_at')->update(['accepted_at' => now()]);
            } else {
                $row->delete();
            }

            return response()->noContent();
        });
    }

    public function messages(Request $request, int $id)
    {
        $data = $request->validate(['before' => 'sometimes|integer|min:1', 'after' => 'sometimes|integer|min:0']);
        $this->membership($request->user()->id, $id)->whereNotNull('accepted_at')->firstOrFail();
        $messages = DB::table('chat_messages')->where('friendship_id', $id);
        if (isset($data['after'])) {
            return $messages->where('id', '>', $data['after'])->orderBy('id')->limit(50)->get();
        }
        if (isset($data['before'])) {
            $messages->where('id', '<', $data['before']);
        }

        return $messages->orderByDesc('id')->limit(50)->get()->reverse()->values();
    }

    public function write(Request $request, int $id)
    {
        $body = $request->validate(['body' => 'required|string|max:2000'])['body'];
        return DB::transaction(function () use ($request, $id, $body) {
            $me = $request->user()->id;
            $this->membership($me, $id)->whereNotNull('accepted_at')->lockForUpdate()->firstOrFail();
            $message = ['friendship_id' => $id, 'sender_id' => $me, 'body' => $body, 'created_at' => now()];
            $message['id'] = DB::table('chat_messages')->insertGetId($message);

            return response()->json($message, 201);
        });
    }

    private function membership(int $me, int $id)
    {
        return DB::table('friendships')->where('id', $id)
            ->where(fn ($q) => $q->where('lower_id', $me)->orWhere('upper_id', $me));
    }

    private function isSender(object $friend, int $me): bool
    {
        return ($friend->lower_id == $me) === (bool) $friend->lower_invited;
    }
}
