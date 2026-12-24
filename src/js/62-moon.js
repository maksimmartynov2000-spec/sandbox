// Луна (третий мир): рисунок лунных участков трассы — посадочные площадки, канистры, образцы, невесомость, тень,
// тяжёлые зоны, метеоритный дождь, разгонный рельс, парящие платформы, пыль, лунотрясение, шлюзы.
// В мастерской — по трассе (moonStatic + moonItems из tr), в заезде — по состоянию S.

// полоса над участком: заливка от земли вверх и пунктир по краям
function moonSpan(c, tr, a, b, rgb, k) {
  c.fillStyle = `rgba(${rgb},${k || 0.12})`; c.fillRect(a, tr.lo - 2, b - a, tr.hi - tr.lo + 32);
  c.strokeStyle = `rgba(${rgb},.5)`; c.lineWidth = 0.05; c.setLineDash([0.25, 0.2]);
  for (const x of [a, b]) { c.beginPath(); c.moveTo(x, tr.lo - 2); c.lineTo(x, tr.hi + 30); c.stroke(); }
  c.setLineDash([]);
}
function moonArrow(c, x, y, up, rgb) {
  const d = up ? 1 : -1;
  c.beginPath(); c.moveTo(x, y - 0.35 * d); c.lineTo(x, y + 0.35 * d);
  c.moveTo(x - 0.22, y + 0.13 * d); c.lineTo(x, y + 0.38 * d); c.lineTo(x + 0.22, y + 0.13 * d);
  c.strokeStyle = `rgba(${rgb},.75)`; c.lineWidth = 0.08; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}
// всё, что лежит на трассе неподвижно (до машинки)
function drawMoonStatic(c, tr, t) {
  if (!tr.pads) return;
  // невесомость — сиреневая полоса со стрелками вверх, тяжёлая аномалия — красная со стрелками вниз
  for (const [a, b] of tr.zerog) {
    moonSpan(c, tr, a, b, '170,120,230');
    for (let x = a + 1.2; x < b - 0.6; x += 2.4) { const g = groundAt(tr, x) ?? 0, y = g + 2.2 + ((t * 0.6 + x * 0.37) % 4); moonArrow(c, x, y, true, '170,120,230'); }
  }
  for (const [a, b, k] of tr.heavy) {
    moonSpan(c, tr, a, b, '220,80,70', 0.1);
    for (let x = a + 1.2; x < b - 0.6; x += 2.4) { const g = groundAt(tr, x) ?? 0, y = g + 5.5 - ((t * 1.2 + x * 0.37) % 4); moonArrow(c, x, y, false, '220,80,70'); }
    const g = groundAt(tr, (a + b) / 2) ?? 0;
    c.save(); c.translate((a + b) / 2, g + 7); c.scale(1, -1);
    c.fillStyle = 'rgba(200,70,60,.85)'; c.font = 'bold 0.9px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('×' + k, 0, 0); c.restore();
  }
  // метеоритный дождь: знак у начала и косые штрихи в небе
  for (const [a, b] of tr.mets) {
    moonSpan(c, tr, a, b, '240,150,60', 0.07);
    const g = groundAt(tr, a) ?? 0;
    c.beginPath(); c.moveTo(a - 1, g); c.lineTo(a - 1, g + 1.6); c.strokeStyle = PAINT.steelEdge; c.lineWidth = 0.08; c.stroke();
    c.beginPath(); c.moveTo(a - 1, g + 2.4); c.lineTo(a - 1.55, g + 1.5); c.lineTo(a - 0.45, g + 1.5); c.closePath();
    c.fillStyle = '#F2B630'; c.fill(); c.strokeStyle = '#7A4F10'; c.lineWidth = 0.05; c.stroke();
    disc(c, a - 1, g + 1.78, 0.12, '#7A4F10');
  }
  // разгонный рельс: две полосы и бегущие шевроны
  for (const [a, b, y] of tr.rails) {
    c.fillStyle = '#5C6470'; c.fillRect(a, y - 0.12, b - a, 0.14);
    c.strokeStyle = '#9AA6B4'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(a, y + 0.02); c.lineTo(b, y + 0.02); c.stroke();
    const off = (t * 3) % 1.2;
    for (let x = a + off; x < b - 0.3; x += 1.2) {
      c.beginPath(); c.moveTo(x, y - 0.45); c.lineTo(x + 0.3, y - 0.3); c.lineTo(x, y - 0.15);
      c.strokeStyle = 'rgba(90,200,255,.9)'; c.lineWidth = 0.07; c.stroke();
    }
  }
  // пыль: серые крупинки поверх земли
  for (const [a, b] of tr.dust) for (let x = a + 0.2; x < b; x += 0.45) {
    const y = groundAt(tr, x); if (y === null) continue;
    disc(c, x + Math.sin(x * 7.1) * 0.12, y + 0.06, 0.07 + 0.04 * Math.sin(x * 3.3) ** 2, THEME_DARK ? 'rgba(200,200,210,.55)' : 'rgba(150,150,160,.75)');
  }
  // посадочные площадки: плита с жёлто-чёрной кромкой и буквой H
  tr.pads.forEach(([a, b, y]) => {
    c.fillStyle = '#7C8590'; c.fillRect(a, y - 0.3, b - a, 0.3);
    for (let x = a; x < b; x += 0.6) { c.fillStyle = Math.round((x - a) / 0.6) % 2 ? '#2B2E33' : '#F2B630'; c.fillRect(x, y - 0.08, Math.min(0.6, b - x), 0.08); }
    for (const x of [a + 0.25, b - 0.25]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 0.8); c.strokeStyle = '#5C6470'; c.lineWidth = 0.07; c.stroke(); disc(c, x, y + 0.85, 0.12, (Math.floor(t * 2) % 2) ? '#5AD06A' : '#2F7A3A'); }
    c.save(); c.translate((a + b) / 2, y - 0.25); c.scale(1, -1);
    c.fillStyle = '#F4F6F8'; c.font = 'bold 0.22px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('H', 0, 0); c.restore();
  });
  // шлюзы: стена базы над проёмом и площадка-кнопка перед дверью
  for (const [x, y, , h] of tr.doors) {
    c.fillStyle = '#8A939E'; c.fillRect(x - 0.3, y + h + 0.15, 1.1, 30);
    c.strokeStyle = '#5C6470'; c.lineWidth = 0.06; c.strokeRect(x - 0.3, y + h + 0.15, 1.1, 30);
    c.fillStyle = '#5C6470'; c.fillRect(x - 3.4, y - 0.06, 3.0, 0.1);
    c.fillStyle = 'rgba(90,200,255,.8)'; c.fillRect(x - 3.2, y + 0.02, 2.6, 0.05);
  }
}
// канистра с топливом
function drawCan(c, x, y, t) {
  const bob = Math.sin(t * 2.4 + x) * 0.06;
  c.save(); c.translate(x, y + bob);
  rrect(c, -0.22, -0.28, 0.44, 0.56, 0.06); c.fillStyle = '#D9443A'; c.fill(); c.strokeStyle = '#7A1F18'; c.lineWidth = 0.04; c.stroke();
  c.fillStyle = '#7A1F18'; c.fillRect(-0.12, 0.28, 0.12, 0.08);
  c.beginPath(); c.moveTo(-0.12, -0.12); c.lineTo(0.12, 0.12); c.moveTo(0.12, -0.12); c.lineTo(-0.12, 0.12); c.strokeStyle = '#FBE3DF'; c.lineWidth = 0.05; c.stroke();
  c.restore();
}
// образец — фиолетовый кристалл
function drawGem(c, x, y, t) {
  const X = G && WX[curLv().w]; if (X && X.look.gem) { X.look.gem(c, x, y, t); return; }
  const bob = Math.sin(t * 2 + x * 1.3) * 0.07;
  c.save(); c.translate(x, y + bob);
  c.beginPath(); c.moveTo(0, 0.36); c.lineTo(0.24, 0.08); c.lineTo(0.14, -0.3); c.lineTo(-0.14, -0.3); c.lineTo(-0.24, 0.08); c.closePath();
  c.fillStyle = '#9B6BE0'; c.fill(); c.strokeStyle = '#4B2A85'; c.lineWidth = 0.04; c.stroke();
  c.beginPath(); c.moveTo(-0.24, 0.08); c.lineTo(0.24, 0.08); c.moveTo(0, 0.36); c.lineTo(-0.06, 0.08); c.lineTo(0, -0.3); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.03; c.stroke();
  c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + x); disc(c, 0.08, 0.14, 0.04, '#fff'); c.globalAlpha = 1;
  c.restore();
}
// парящая платформа: плита с соплами снизу
function drawFerry(c, x, y) {
  const X = G && WX[curLv().w]; if (X && X.look.ferry) { X.look.ferry(c, x, y); return; }
  const w = FERRY_W / 2;
  rrect(c, x - w, y - 0.4, 2 * w, 0.4, 0.1); c.fillStyle = '#A9B3BE'; c.fill(); c.strokeStyle = '#5C6470'; c.lineWidth = 0.05; c.stroke();
  c.fillStyle = '#F2B630'; c.fillRect(x - w + 0.1, y - 0.1, 2 * w - 0.2, 0.06);
  for (const dx of [-w + 0.6, w - 0.6]) {
    c.beginPath(); c.moveTo(dx + x - 0.2, y - 0.4); c.lineTo(dx + x + 0.2, y - 0.4); c.lineTo(dx + x, y - 0.95); c.closePath();
    c.fillStyle = 'rgba(90,200,255,.55)'; c.fill();
  }
}
// бортик платформы (виден над плитой)
function drawFerryGate(c, x, y, top) {
  const X = G && WX[curLv().w]; if (X && X.look.ferryGate) { X.look.ferryGate(c, x, y, top); return; }
  const h = y + 0.35 - top; if (h < 0.05) return;
  c.fillStyle = '#F2B630'; c.fillRect(x - 0.08, top, 0.16, h); c.strokeStyle = '#7A4F10'; c.lineWidth = 0.04; c.strokeRect(x - 0.08, top, 0.16, h);
}
// плита моста лунотрясения
function drawQuakePlate(c, x, y, hw, shake) {
  c.fillStyle = shake ? '#9C8B7A' : '#8E949B'; c.fillRect(x - hw, y - 0.3, 2 * hw, 0.6);
  c.strokeStyle = '#4F545B'; c.lineWidth = 0.05; c.strokeRect(x - hw, y - 0.3, 2 * hw, 0.6);
  c.beginPath(); c.moveTo(x - hw * 0.5, y + 0.3); c.lineTo(x - hw * 0.2, y); c.lineTo(x + hw * 0.1, y + 0.15); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 0.04; c.stroke();
}
// дверь шлюза: поднимается на rise, лампа зелёная, пока открыта
function drawDoor(c, x, y, h, rise, st, left) {
  const b = y + rise;
  c.fillStyle = '#C7CED6'; c.fillRect(x, b, 0.5, h);
  c.strokeStyle = '#5C6470'; c.lineWidth = 0.05; c.strokeRect(x, b, 0.5, h);
  for (let k = 0.5; k < h; k += 0.7) { c.fillStyle = Math.round(k / 0.7) % 2 ? '#2B2E33' : '#F2B630'; c.fillRect(x + 0.05, b + k - 0.1, 0.4, 0.14); }
  const on = st === 'open' || st === 'rise';
  disc(c, x - 0.15, y + h + 0.5, 0.16, on ? '#5AD06A' : '#D9443A', '#2B2E33', 0.04);
  if (left != null && st === 'open') {
    c.save(); c.translate(x - 0.15, y + h + 0.95); c.scale(1, -1);
    c.fillStyle = THEME_DARK ? '#E8EEF4' : '#2B2E33'; c.font = 'bold 0.42px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(Math.ceil(left) + '', 0, 0); c.restore();
  }
}
// метеорит с огненным хвостом
function drawMeteor(c, x, y, vx, vy) {
  const n = Math.hypot(vx, vy) || 1, ux = -vx / n, uy = -vy / n, R = PHYS.metR;
  const g = c.createLinearGradient(x, y, x + ux * 2.2, y + uy * 2.2);
  g.addColorStop(0, 'rgba(255,190,80,.9)'); g.addColorStop(1, 'rgba(255,120,40,0)');
  c.beginPath(); c.moveTo(x - uy * R, y + ux * R); c.lineTo(x + ux * 2.2, y + uy * 2.2); c.lineTo(x + uy * R, y - ux * R); c.closePath();
  c.fillStyle = g; c.fill();
  disc(c, x, y, R, '#6B5A4E', '#2F2620', 0.05);
  disc(c, x - R * 0.3, y + R * 0.25, R * 0.3, 'rgba(255,170,60,.7)');
}
// лунная ночь: тень поверх всего на участке
function drawShade(c, tr) {
  for (const [a, b] of tr.shade || []) {
    const g = c.createLinearGradient(a - 1, 0, a + 1, 0);
    g.addColorStop(0, 'rgba(8,10,25,0)'); g.addColorStop(1, 'rgba(8,10,25,.55)');
    c.fillStyle = g; c.fillRect(a - 1, tr.lo - 40, 2, tr.hi - tr.lo + 74);
    c.fillStyle = 'rgba(8,10,25,.55)'; c.fillRect(a + 1, tr.lo - 40, b - a - 2, tr.hi - tr.lo + 74);
    const g2 = c.createLinearGradient(b - 1, 0, b + 1, 0);
    g2.addColorStop(0, 'rgba(8,10,25,.55)'); g2.addColorStop(1, 'rgba(8,10,25,0)');
    c.fillStyle = g2; c.fillRect(b - 1, tr.lo - 40, 2, tr.hi - tr.lo + 74);
  }
}
// мастерская: подвижное — в начальном положении, предметы — все
function drawMoonBuild(c, tr, t) {
  if (!tr.pads) return;
  for (const F of tr.ferries) { const x = ferryX(F, 0); drawFerryGate(c, x + FERRY_W / 2 - 0.08, F[2] + 0.35, F[2]); drawFerry(c, x, F[2]); }
  for (const [x0, x1, y, , , n] of tr.quakes) { const w = (x1 - x0) / n; for (let k = 0; k < n; k++) drawQuakePlate(c, x0 + (k + 0.5) * w, y - 0.3, w / 2 - 0.03, false); }
  for (const [x, y, , h] of tr.doors) drawDoor(c, x, y, h, 0, 'shut');
  for (const [x, y] of tr.cans) drawCan(c, x, y, t);
  for (const [x, y] of tr.gems) drawGem(c, x, y, t);
}
// заезд
function drawMoonRun(c, S) {
  if (!S.ferries) return;
  for (const F of S.ferries) { const p = F.body.getPosition(), g = F.gate.getPosition(); drawFerryGate(c, g.x, g.y, p.y + 0.2); drawFerry(c, p.x, p.y + 0.2); }
  for (const Q of S.quakes) for (const p of Q.plates) { const q = p.body.getPosition(); drawQuakePlate(c, q.x, q.y, (Q.Q[1] - Q.Q[0]) / Q.Q[5] / 2 - 0.03, Q.on); }
  for (const d of S.doors) drawDoor(c, d.x, d.y, d.h, d.rise, d.st, d.st === 'open' ? d.T - d.t : null);
  for (const k of S.cans) if (!k.got) drawCan(c, k.x, k.y, S.t);
  for (const k of S.gems) if (!k.got) drawGem(c, k.x, k.y, S.t);
}
