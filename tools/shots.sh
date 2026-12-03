#!/bin/bash
# usage: tools/shots.sh <port> <tag> [widths]
set -e
cd "$(dirname "$0")/.."
node /tmp/mkseed.js >/dev/null
cp seed.html dist/seed.html
cp tools/seedcert.html dist/seedcert.html 2>/dev/null || true
PORT=${1:-8810}; TAG=${2:-s}
cd dist
pkill -f "http.server $PORT" 2>/dev/null || true
nohup python3 -m http.server $PORT >/tmp/shot_$PORT.log 2>&1 &
sleep 1.2
shoot(){ google-chrome --headless=new --disable-gpu --no-sandbox --hide-scrollbars --window-size=$2 --virtual-time-budget=4500 --user-data-dir=/tmp/u_$TAG$1$2 --screenshot=/downloads/$TAG-$1-$2.png "http://localhost:$PORT/$3" >/dev/null 2>&1 || true; }
shoot home 390,1250 "seed.html#/"
shoot home 1280,1100 "seed.html#/"
shoot course 390,1250 "seed.html#/course"
shoot me 390,1250 "seed.html#/me"
shoot lesson 390,1400 "seed.html#/l/l3"
shoot cert 390,1000 "seedcert.html"
ls -la /downloads/$TAG-*.png
