#!/bin/zsh
cd "${0:A:h}"
export PATH="$HOME/.nvm/versions/node/v22.17.1/bin:$PATH"
if ! curl -fsS http://127.0.0.1:4788/room/ >/dev/null; then
  node live/server.mjs &
  pid=$!
  sleep 1
fi
open http://127.0.0.1:4788/room/
if [[ -n "$pid" ]]; then
  echo '이 창을 열어 두세요. 종료하려면 Ctrl+C를 누르세요.'
  trap 'kill "$pid"' INT TERM HUP
  wait "$pid"
fi
