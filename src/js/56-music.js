// ===================== Музыка миров: сочиняется на ходу =====================
// У каждого мира — темп, лад, аккорды и голоса (WMUS). Мелодия собирается из короткого мотива (hash1 — всегда одинаково для мира),
// мотив проходит как A A B A и с каждым кругом меняется. В мастерской — спокойно, в заезде добавляются бас и ударные, на паузе тише.
// Ноты ставятся в расписание Web Audio на 0,35 с вперёд (musTick, 8 раз в секунду), поэтому рывки кадров музыке не мешают.
const MUS = { on: true, w: 0, run: false, duck: false, bar: 0, step: 0, at: 0, tm: 0, echo: null };
const MUS_VOL = 0.5;
// root — нота MIDI, sc — ступени лада, ch — аккорды (ступени), lead — голос мелодии, dens — как часто звучат ноты, dr — ударные, st — шагов в такте
const WMUS = {
  1: { bpm: 104, root: 60, sc: [0, 2, 4, 7, 9], maj: [0, 2, 4, 5, 7, 9, 11], ch: [0, 5, 3, 4], lead: 'wood', dens: 0.5, dr: 'soft', st: 16 },
  2: { bpm: 84, root: 62, sc: [0, 3, 5, 7, 10], maj: [0, 2, 3, 5, 7, 9, 10], ch: [0, 6, 3, 0], lead: 'flute', dens: 0.34, dr: 'soft', st: 16 },
  3: { bpm: 68, root: 64, sc: [0, 2, 4, 6, 7, 11], maj: [0, 2, 4, 6, 7, 9, 11], ch: [0, 1, 0, 4], lead: 'bell', dens: 0.26, dr: 'air', st: 16 },
  4: { bpm: 112, root: 57, sc: [0, 3, 5, 7, 10], maj: [0, 2, 3, 5, 7, 8, 10], ch: [0, 0, 5, 6], lead: 'pluck', dens: 0.46, dr: 'metal', st: 16 },
  5: { bpm: 98, root: 54, sc: [0, 2, 3, 7, 9], maj: [0, 2, 3, 5, 7, 9, 10], ch: [0, 3, 6, 4], lead: 'blip', dens: 0.5, dr: 'tick', st: 16 },
  6: { bpm: 74, root: 55, sc: [0, 2, 4, 7, 9], maj: [0, 2, 4, 5, 7, 9, 10], ch: [0, 6, 3, 0], lead: 'bell', dens: 0.3, dr: 'air', st: 16 },
  7: { bpm: 94, root: 52, sc: [0, 1, 5, 7, 8], maj: [0, 1, 3, 5, 7, 8, 10], ch: [0, 1, 0, 6], lead: 'pluck', dens: 0.36, dr: 'tom', st: 16 },
  8: { bpm: 126, root: 60, sc: [0, 2, 4, 5, 7, 9], maj: [0, 2, 4, 5, 7, 9, 11], ch: [0, 4, 4, 0], lead: 'organ', dens: 0.55, dr: 'waltz', st: 12 },
  9: { bpm: 102, root: 57, sc: [0, 3, 5, 7, 10], maj: [0, 2, 3, 5, 7, 8, 10], ch: [0, 6, 5, 6], lead: 'wood', dens: 0.48, dr: 'tom', st: 16 },
  10: { bpm: 108, root: 60, sc: [0, 3, 5, 7, 10], maj: [0, 2, 3, 5, 7, 8, 10], ch: [0, 5, 2, 6], lead: 'saw', dens: 0.5, dr: 'tick', st: 16 }
};
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
// один голос: форма волны, частота, начало, длина, громкость, фильтр, нарастание
function mnote(type, f, t, dur, vol, cut, at, echo) {
  const c = SND.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (at || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let out = g;
  if (cut) { const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(cut, t); b.frequency.exponentialRampToValueAtTime(Math.max(180, cut * 0.35), t + dur); o.connect(b); b.connect(g); } else o.connect(g);
  out.connect(SND.mus); if (echo && MUS.echo) out.connect(MUS.echo);
  o.start(t); o.stop(t + dur + 0.03);
}
function mhit(t, dur, vol, type, f, q) {
  const c = SND.ctx, n = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
  n.buffer = SND.nb; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q || 0.7;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(b); b.connect(g); g.connect(SND.mus); n.start(t, (t * 7.3) % 0.8); n.stop(t + dur + 0.02);
}
const LEADS = {
  wood: (f, t, d, v) => { mnote('sine', f, t, 0.32, v * 1.2, 0, 0.004); mnote('sine', f * 3.93, t, 0.07, v * 0.35, 0, 0.002); },
  flute: (f, t, d, v) => { mnote('triangle', f, t, d * 1.5, v * 0.95, 1800, 0.06, true); mnote('sine', f * 1.004, t, d * 1.5, v * 0.5, 0, 0.08); },
  bell: (f, t, d, v) => { mnote('sine', f, t, 1.5, v * 0.9, 0, 0.005, true); mnote('sine', f * 2.76, t, 0.5, v * 0.2, 0, 0.003, true); },
  pluck: (f, t, d, v) => { mnote('sawtooth', f, t, 0.24, v * 0.62, 2100, 0.004); mnote('square', f / 2, t, 0.2, v * 0.24, 900, 0.004); },
  blip: (f, t, d, v) => { mnote('square', f, t, 0.13, v * 0.4, 2600, 0.003, true); mnote('sine', f * 2, t, 0.1, v * 0.4, 0, 0.003); },
  organ: (f, t, d, v) => { for (const [k, a] of [[1, 0.55], [2, 0.32], [3, 0.16]]) mnote('triangle', f * k, t, d * 0.9, v * a, 0, 0.012); },
  saw: (f, t, d, v) => { mnote('sawtooth', f, t, 0.28, v * 0.42, 1700, 0.006, true); mnote('sawtooth', f * 1.006, t, 0.28, v * 0.3, 1500, 0.006); }
};
// ступень лада → нота; ступени за пределами октавы продолжаются в следующей
const deg = (sc, k) => sc[((k % sc.length) + sc.length) % sc.length] + 12 * Math.floor(k / sc.length);
// всё, что звучит на шаге s такта bar, — в момент t; d — длина шага
function musStep(w, bar, s, t, d, run) {
  const M = WMUS[w], ci = M.ch[bar % M.ch.length], pass = Math.floor(bar / 16) % 4, form = [0, 0, 1, 0][Math.floor(bar / 4) % 4];
  const chord = [0, 2, 4].map((k) => M.root + deg(M.maj, ci + k)), beat = M.st === 12 ? 4 : 4;
  // подклад: аккорд на весь такт
  if (s === 0) chord.forEach((n, i) => mnote('triangle', midi(n - 12), t, d * M.st * 1.05, 0.034 - i * 0.004, 900, d * 2));
  // мелодия: мотив в два такта, вариация с каждым кругом; на сильной доле — нота аккорда
  const id = w * 1000 + pass * 100 + form * 40 + (bar % 2) * M.st + s;
  const rest = bar % 4 === 3 && s >= M.st / 2;
  if (s % 2 === 0 && !rest && hash1(id) < M.dens * (s % beat === 0 ? 1.35 : 0.8)) {
    let n = M.root + 12 + deg(M.sc, Math.floor(hash1(id + 0.37) * (M.sc.length + 2)) - 1);
    if (s === 0) n = chord[Math.floor(hash1(id + 0.7) * 3)] + 12;
    if (n > 84) n -= 12;
    LEADS[M.lead](midi(n), t, d * (hash1(id + 0.11) > 0.6 ? 4 : 2), (s % beat === 0 ? 0.105 : 0.08) * (run ? 1 : 0.9));
  }
  // перебор аккорда
  if (s % 2 === 1 || (run && s % 4 === 2)) { if (hash1(id + 5.5) < (run ? 0.55 : 0.3)) mnote('sine', midi(chord[(s + bar) % 3]), t, d * 2.4, 0.034, 0, 0.006, true); }
  // бас: в мастерской — раз в такт, в заезде — ходит
  const bass = midi(M.root + deg(M.maj, ci) - 24 + (M.root > 58 ? 0 : 12));
  if (s === 0 || (run && (s === M.st / 2 || (s % 4 === 2 && hash1(id + 9.1) < 0.4)))) { mnote('triangle', bass, t, d * (run ? 2.6 : 6), run ? 0.15 : 0.1, 600, 0.01); }
  if (!run) return;
  const kick = (v) => { mnote('sine', 118, t, 0.02, v * 0.5, 0, 0.002); mnote('sine', 56, t, 0.16, v, 0, 0.003); };
  const D = M.dr;
  if (D === 'waltz') { if (s === 0) kick(0.2); else if (s % 4 === 0) mhit(t, 0.06, 0.05, 'highpass', 5200); return; }
  if (D === 'air') { if (s === 0) kick(0.13); if (s % 8 === 4) mhit(t, 0.18, 0.022, 'bandpass', 3800, 1.4); return; }
  if (s % 8 === 0) kick(D === 'soft' ? 0.17 : 0.21);
  if (D === 'tom') { if ([3, 6, 11, 14].includes(s)) mnote('sine', s > 8 ? 132 : 98, t, 0.18, 0.12, 0, 0.003); if (s % 4 === 2) mhit(t, 0.04, 0.03, 'bandpass', 4600, 2); }
  else if (D === 'metal') { if (s % 8 === 4) { mhit(t, 0.12, 0.07, 'bandpass', 1900, 3); mnote('square', 1240, t, 0.05, 0.012, 0, 0.002); } if (s % 2 === 0) mhit(t, 0.03, 0.028, 'highpass', 7000); }
  else { if (s % 8 === 4) mhit(t, 0.1, D === 'tick' ? 0.05 : 0.042, 'bandpass', 2300, 0.9); if (s % 4 === 2) mhit(t, 0.03, 0.026, 'highpass', 7500); }
}
function musEcho() {
  const c = SND.ctx, dl = c.createDelay(1), fb = c.createGain(), wet = c.createGain();
  dl.delayTime.value = 0.33; fb.gain.value = 0.34; wet.gain.value = 0.3;
  wet.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(SND.mus); MUS.echo = wet;
}
// что сейчас должно играть: мир w (0 — тишина), заезд ли это
function musWorld(w, run) {
  if (w !== MUS.w) { MUS.w = w; MUS.bar = 0; MUS.step = 0; MUS.at = 0; }
  MUS.run = !!run; MUS.duck = false; musTick();
}
function musDuck(on) { MUS.duck = on; musTick(); }
function musTick() {
  const c = SND.ctx; if (!c) return;
  const play = MUS.on && MUS.w > 0 && c.state === 'running' && !document.hidden;
  SND.mus.gain.setTargetAtTime(play ? MUS_VOL * (MUS.duck ? 0.35 : 1) : 0, c.currentTime, 0.25);
  if (!play) { MUS.at = 0; if (MUS.tm) { clearInterval(MUS.tm); MUS.tm = 0; } return; }
  if (!MUS.echo) musEcho();
  if (!MUS.tm) MUS.tm = setInterval(musTick, 125);
  const M = WMUS[MUS.w], d = 60 / M.bpm / 4;
  if (MUS.at < c.currentTime) MUS.at = c.currentTime + 0.06;
  while (MUS.at < c.currentTime + 0.35) {
    musStep(MUS.w, MUS.bar, MUS.step, MUS.at, d, MUS.run);
    MUS.at += d; if (++MUS.step >= M.st) { MUS.step = 0; MUS.bar++; }
  }
}
// приложение свернули — звук замолкает целиком и не тратит батарею; вернулись — просыпается (Safari — по первому касанию)
document.addEventListener('visibilitychange', () => {
  const c = SND.ctx; if (!c) return;
  if (document.hidden) { sndStop(); musTick(); if (c.suspend) c.suspend().catch(() => {}); } else sndUnlock();
});
