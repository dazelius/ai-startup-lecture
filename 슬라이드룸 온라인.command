#!/bin/zsh
cd "${0:A:h}"
export PATH="$HOME/.nvm/versions/node/v22.17.1/bin:$PATH"
if curl -fsS http://127.0.0.1:4788/room/ >/dev/null; then
  open http://127.0.0.1:4788/room/
  echo '기존 세션을 열었습니다. 온라인 전환은 기존 서버 종료 후 다시 실행하세요.'
  exit
fi
./cloudflared tunnel --no-autoupdate --protocol http2 --url http://127.0.0.1:4790 >tunnel.log 2>&1 &
tunnel=$!
trap 'kill "$tunnel" ${server:+"$server"} 2>/dev/null' EXIT
trap 'exit' INT TERM HUP
for i in {1..45}; do
 sleep 1
 export PUBLIC_URL=$(grep -Eo 'https://[a-z0-9-]+\.trycloudflare\.com' tunnel.log | head -1)
 [[ -n "$PUBLIC_URL" ]] && break
done
[[ -n "$PUBLIC_URL" ]] || { echo '주소 발급 실패. tunnel.log를 확인하세요.'; exit 1; }
node live/server.mjs &
server=$!
sleep 1
open http://127.0.0.1:4788/room/
echo '이 창을 열어 두세요. Ctrl+C로 온라인 강의를 종료합니다.'
wait "$server"
