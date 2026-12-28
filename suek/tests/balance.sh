#!/bin/bash
# วัดความยาก: tests/balance.sh โฟลเดอร์ผล "human spam" "0 1 2 3 4" รอบ
O=${1:?}; mkdir -p "$O"
for m in $2; do for c in $3; do (BOT=$m SIM=420 timeout 50 node "$(dirname "$0")/bot.js" $c r $4 > "$O/$m$c.log" 2>&1) & done; done; wait
for m in $2; do for c in $3; do echo "$m$c:"; grep -hE "^รอบ|ERR|CON|Error" "$O/$m$c.log" | sed -E 's/"calls".*"pos"/"pos"/' | cut -c1-210; done; done
