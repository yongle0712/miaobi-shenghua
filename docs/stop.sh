#!/usr/bin/env bash
# Director OS · 停止本地预览服务
set -uo pipefail
PORT="${1:-8765}"

PIDS="$(lsof -nP -tiTCP:"$PORT" -sTCP:LISTEN 2>/dev/null || true)"
if [ -z "$PIDS" ]; then
  echo "端口 ${PORT} 没有监听进程"
  exit 0
fi

# 若由 launchd 托管，先卸载，避免被自动拉起
PLIST="$HOME/Library/LaunchAgents/com.lincer.director-os-web.plist"
if [ -f "$PLIST" ]; then
  launchctl unload "$PLIST" >/dev/null 2>&1 || true
  echo "已卸载 LaunchAgent（下次开机不再自启）"
fi

for pid in $PIDS; do
  kill "$pid" 2>/dev/null || true
  echo "已停止 PID $pid"
done
