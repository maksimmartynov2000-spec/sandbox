#!/bin/bash
# run.sh <мир> <имя файла без .js в wN/> <OFF> [частей=4] → $OUT/wN/p_<имя>.js, $OUT/wN/log_<имя>.txt; печатает, сколько уровней готово, и неготовые
H=$(cd "$(dirname "$0")/.." && pwd); OUT=${OUT:-$H/../../.work/worlds}; W=$1; F=$2; O=$3; N=${4:-4}
[ -n "$SBX" ] && export SBX=$(cd "$SBX" && pwd)
mkdir -p "$OUT/w$W" && cd "$OUT/w$W" || exit 1
rm -f .p_$F.* .log_$F.*
for k in $(seq 1 $N); do OFF=$O PART=$k/$N timeout 3000 node "$H/gen/gen.js" $W "$H/w$W/$F.js" .p_$F.$k > .log_$F.$k 2>&1 & done; wait
if [ $N = 1 ]; then cp .p_$F.1 p_$F.js; else cat .p_$F.? | sort -n | cut -f2- > p_$F.js; fi; cat .log_$F.? | grep -v 'готов' | sort -k2 -n > log_$F.txt; grep -c ' ok ' log_$F.txt; grep -v ' ok ' log_$F.txt | cut -c1-330
