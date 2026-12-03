<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\CommunityController;
use App\Http\Controllers\LobbyController;
use App\Http\Controllers\FriendController;
use App\Http\Controllers\HeroStudioController;
use App\Http\Controllers\PlayerImageController;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    Route::post('hero-activation', [HeroStudioController::class, 'activate'])->middleware('throttle:10,1');
    Route::get('images/{version}', [PlayerImageController::class, 'publicImage'])->whereUuid('version');
    Route::post('register', [AccountController::class, 'register'])->middleware('throttle:10,1');
    Route::post('login', [AccountController::class, 'login'])->middleware('throttle:10,1');
    Route::get('leaderboard', [CommunityController::class, 'leaderboard']);
    Route::get('profiles/{username}', [CommunityController::class, 'profile']);
    Route::get('profiles/{username}/matches', [CommunityController::class, 'history']);
    Route::get('matches/{id}', [CommunityController::class, 'summary']);

    Route::middleware(['auth:sanctum', 'can:play'])->group(function () {
        Route::get('me', [AccountController::class, 'me']);
        Route::get('me/presence', fn () => response()->noContent());
        Route::post('me/deletion', [AccountController::class, 'requestDeletion'])->middleware('throttle:10,1');
        Route::delete('me/deletion', [AccountController::class, 'cancelDeletion']);
        Route::post('me/images/{kind}', [PlayerImageController::class, 'store'])->whereIn('kind', ['avatar', 'banner', 'reference'])->middleware('throttle:20,1');
        Route::get('me/reference/{version}', [PlayerImageController::class, 'reference'])->whereUuid('version');
        Route::get('me/studio', [HeroStudioController::class, 'show']);
        Route::patch('me/studio', [HeroStudioController::class, 'save']);
        Route::controller(FriendController::class)->group(function () {
            Route::get('friends', 'index');
            Route::post('friends', 'send')->middleware('throttle:30,1');
            Route::patch('friends/{id}', 'respond')->whereNumber('id');
            Route::get('friends/{id}/messages', 'messages')->whereNumber('id');
            Route::post('friends/{id}/messages', 'write')->whereNumber('id')->middleware('throttle:60,1');
        });
        Route::post('logout', [AccountController::class, 'logout']);
        Route::patch('me/profile', [AccountController::class, 'profile']);
        Route::patch('me/password', [AccountController::class, 'password']);
        Route::get('lobbies/current', [LobbyController::class, 'current']);
        Route::post('queue', [LobbyController::class, 'enter'])->defaults('operation', 'queue');
        Route::post('lobbies', [LobbyController::class, 'enter'])->defaults('operation', 'create');
        Route::post('lobbies/join', [LobbyController::class, 'enter'])->defaults('operation', 'join');
        Route::post('friends/{id}/invite', [LobbyController::class, 'invite'])->whereNumber('id')->middleware('throttle:30,1');
        Route::post('friends/{id}/join', [LobbyController::class, 'joinInvite'])->whereNumber('id');
        Route::post('lobbies/{id}/{action}', [LobbyController::class, 'action'])->whereIn('action', ['ready', 'leave', 'start']);
        Route::post('game-tickets', [LobbyController::class, 'ticket'])->middleware('throttle:60,1');

        Route::middleware('can:admin')->prefix('admin')->controller(AdminController::class)->group(function () {
            Route::get('heroes', [HeroStudioController::class, 'accounts']);
            Route::post('heroes/{heroId}/invite', [HeroStudioController::class, 'invite']);
            Route::get('overview', 'overview');
            Route::get('users', 'users');
            Route::patch('users/{id}/status', 'status');
            Route::get('characters', 'characters');
            Route::post('characters', 'publish');
            Route::post('characters/{id}/versions', 'publish');
            Route::patch('characters/{id}', 'enable');
            Route::get('matches', 'games');
            Route::post('matches/{id}/void', 'void');
            Route::get('audit','auditLog');
        });
    });
});
