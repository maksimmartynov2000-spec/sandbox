#!/bin/bash
# v23/full.sh: полная проверка экранов (tools/check.js) — 8 экранов по 6 частей и общая (nodev), полировка и образцы всех уровней в браузере (tools/polish.js), три процесса, около часа; итоги — .work/full/sum, в конце DONE.
#   Готовое (строки в sum) пропускает: после перезапуска продолжает. Новая сборка — сначала удалить .work/full. SBX — копия игры, O — куда журналы, P — сколько процессов
R=$(cd "$(dirname "$0")/../../.." && pwd); O=${O:-$R/.work/full}; mkdir -p "$O" && export O=$(cd "$O" && pwd) || exit 1; cd "${SBX:-$R}" || exit 1; touch "$O/sum"
{ echo "nodev nodev"; echo "cloud -"; echo "polish -"; for w in "drive,auto" 2 3 4 5 6 7 8 9 10; do case $w in d*) echo "polish-refs1 refs=$w";; *) echo "polish-refs$w refs=drive$w,auto$w";; esac; done; echo "polish-trial refs=trial"; for p in 1 2 3 4 5 6; do for d in iphone15 ipadpro11-land iphone15-land ipadmini desktop iphone-se iphone-se-land ipadpro11; do echo "$d-$p only=$d devonly part=$p/6"; done; done; } | while read n rest; do grep -q "^$n " "$O/sum" || echo "$n $rest"; done | \
xargs -P${P:-3} -L1 sh -c 'n=$1; shift; s=$(date +%s); case $n in polish*) f=polish.js;; cloud) f=cloud.js;; *) f=check.js;; esac; CHECK_TAG=-$n node tools/$f "$@" > "$O/$n.txt" 2>&1; echo "$n $(($(date +%s)-s)) $(tail -n1 "$O/$n.txt")" >> "$O/sum"' _
echo DONE >> "$O/sum"
