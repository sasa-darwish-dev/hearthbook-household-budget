#!/bin/sh
# Real renders of app/ in headless Chrome. Run from the repo root: sh tools/shoot.sh
node serve.ts --port 8099 & PID=$!; sleep 2
shot(){ google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --window-size=$2 --virtual-time-budget=5000 --screenshot=/tmp/_s.png "http://localhost:8099/#/$3" >/dev/null 2>&1; convert /tmp/_s.png -quality 80 screenshots/$1; }
rm -f screenshots/*
shot 1-overview.jpg 1280,800 ""
shot 2-budget.jpg 1280,800 "budget"
shot 3-debt.jpg 1280,800 "debt"
shot 4-phone.jpg 390,844 ""
kill $PID
