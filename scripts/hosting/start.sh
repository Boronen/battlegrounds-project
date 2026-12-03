#!/usr/bin/env bash
set -eu
: "${APP_KEY:?APP_KEY required}" "${GAME_SERVER_SECRET:?GAME_SERVER_SECRET required}" "${DB_URL:?DB_URL required}"
# The PHP Apache module runs with the prefork MPM.
a2dismod -f mpm_event mpm_worker >/dev/null
a2enmod mpm_prefork >/dev/null
apache2ctl configtest
php backend/artisan migrate --force --seed
apache2-foreground &
api=$!
php backend/artisan schedule:work &
scheduler=$!
node --import tsx server/index.ts &
game=$!
trap 'kill "$api" "$scheduler" "$game" 2>/dev/null || true' EXIT
trap 'exit 0' TERM INT
wait -n "$api" "$scheduler" "$game"
exit 1
