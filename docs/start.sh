#!/usr/bin/env bash
# Director OS · 启动本地预览服务
# Author: 滑板大叔（lincer&麟柯）
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
PORT="${1:-8765}"
URL="http://127.0.0.1:${PORT}/"

if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "已在运行：$URL"
else
  python3 - "$DIR" "$PORT" <<'PY'
import subprocess, sys
workdir, port = sys.argv[1], sys.argv[2]
log = open('/tmp/director-os-http.log', 'ab')
subprocess.Popen(
    [sys.executable, '-m', 'http.server', port, '--bind', '127.0.0.1'],
    cwd=workdir, stdin=subprocess.DEVNULL, stdout=log, stderr=log,
    start_new_session=True, close_fds=True,
)
PY
  sleep 1
  echo "已启动：$URL"
fi

if command -v open >/dev/null 2>&1; then
  open "$URL"
fi
