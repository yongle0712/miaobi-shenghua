#!/bin/bash
# Director OS · macOS 双击启动（调用 start.sh）
cd "$(dirname "$0")" || exit 1
exec bash ./start.sh "$@"
