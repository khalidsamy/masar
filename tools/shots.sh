#!/bin/bash
# usage: tools/shots.sh <port> <tag>
set -e
cd "$(dirname "$0")/.."
PORT=${1:-8820}; TAG=${2:-ts}
pkill -f "http.server $PORT" 2>/dev/null || true
( cd dist && nohup python3 -m http.server "$PORT" >/tmp/shot_$PORT.log 2>&1 & )
sleep 1.2
shoot(){ google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars --window-size=$2 --virtual-time-budget=5000 --user-data-dir=/tmp/u_$TAG$1$2 --screenshot=/downloads/$TAG-$1-$2.png "http://localhost:$PORT/$3" >/dev/null 2>&1 || true; }
shoot home 390,1250 "#/"
shoot home 1280,1100 "#/"
shoot course 390,1250 "#/course"
shoot me 390,1250 "#/me"
shoot lesson 390,1500 "#/l/l1"
ls -la /downloads/$TAG-*.png
