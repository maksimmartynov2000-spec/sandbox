#!/bin/bash
# all.sh <мир> — все 8 спеков, не больше 4 процессов сразу; итог — $OUT/wN/all.done (сколько готово в каждом и неготовые)
H=$(cd "$(dirname "$0")/.." && pwd); OUT=${OUT:-$H/../../.work/worlds}; mkdir -p "$OUT/w$1"; export H D=$(cd "$OUT/w$1" && pwd) W=$1; rm -f "$D/all.done"
printf '%s\n' "sd3 50" "sa3 50" "sd4 75" "sa4 75" "sd2 25" "sa2 25" "sd1 0" "sa1 0" | xargs -P4 -L1 bash -c 'OFF=$1 node "$H/gen/gen.js" $W "$H/w$W/$0.js" "$D/p_$0.js" > "$D/log_$0.txt" 2>&1'
grep -c ' ok ' "$D"/log_*.txt > "$D/all.done"; grep -h ' XX \|Error' "$D"/log_*.txt | cut -c1-300 >> "$D/all.done"; cat "$D/all.done"
