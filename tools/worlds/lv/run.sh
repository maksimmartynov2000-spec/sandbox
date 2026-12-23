#!/bin/bash
# lv/run.sh: все проверки уровней (tests/levels.js) — 31 часть в 4 процесса, около 10 минут; журналы — .work/lv/<часть>.txt, в конце файл done.
#   SBX — копия игры (по умолчанию этот репозиторий), O — куда журналы, P — сколько процессов. Новый мир — дописать его номер в оба списка
R=$(cd "$(dirname "$0")/../../.." && pwd); O=${O:-$R/.work/lv}; mkdir -p "$O" && export O=$(cd "$O" && pwd) || exit 1; cd "${SBX:-$R}" || exit 1; rm -f "$O"/*.txt "$O/done"
{ echo x; for w in "" 2 3 4 5 6 7 8 9 10; do echo drive$w; echo auto$w; done; for w in 1 2 3 4 5 6 7 8 9 10; do echo "trial $w"; done; } | xargs -d '\n' -P${P:-4} -I{} sh -c 'node tests/levels.js {} > "$O/$(echo {} | tr -d " ").txt" 2>&1'
touch "$O/done"
