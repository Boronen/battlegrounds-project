<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PlayerImageController extends Controller
{
    private const TYPES = [
        IMAGETYPE_JPEG => ['image/jpeg', ['jpg', 'jpeg']],
        IMAGETYPE_PNG => ['image/png', ['png']],
        IMAGETYPE_WEBP => ['image/webp', ['webp']],
        IMAGETYPE_GIF => ['image/gif', ['gif']],
    ];

    public function store(Request $request, string $kind)
    {
        $owner = $request->user()->id;
        if ($kind === 'reference') {
            abort_unless(DB::table('hero_studios')->where('user_id', $owner)->exists(), 403);
        }
        $file = $request->validate(['image' => 'required|file|max:2048'])['image'];
        $size = @getimagesize($file->getRealPath());
        $type = $size ? self::TYPES[$size[2]] ?? null : null;
        if (! $type || $type[0] !== $file->getMimeType() ||
            ! in_array(strtolower($file->getClientOriginalExtension()), $type[1], true) ||
            $size[0] > 6000 || $size[1] > 6000) {
            throw ValidationException::withMessages(['image' => 'JPG, PNG, WebP vagy GIF tölthető fel, legfeljebb 6000 × 6000 képponttal.']);
        }

        $version = (string) Str::uuid();
        DB::table('player_images')->upsert([[
            'user_id' => $owner, 'kind' => $kind, 'version' => $version,
            'mime' => $type[0], 'encoded' => base64_encode($file->getContent()),
        ]], ['user_id', 'kind'], ['version', 'mime', 'encoded']);

        return ['version' => $version];
    }

    public function publicImage(string $version)
    {
        return $this->image(DB::table('player_images')->whereIn('kind', ['avatar', 'banner'])->where('version', $version));
    }

    public function reference(Request $request, string $version)
    {
        return $this->image(DB::table('player_images')->where([
            'user_id' => $request->user()->id, 'kind' => 'reference', 'version' => $version,
        ]));
    }

    private function image($query)
    {
        $image = $query->firstOrFail(['mime', 'encoded']);

        return response(base64_decode($image->encoded))->withHeaders([
            'Content-Type' => $image->mime, 'X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, no-store',
        ]);
    }
}
