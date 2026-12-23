// ===================== Звук: синтезированный (Web Audio), без файлов =====================
// Два тракта: SND.out — звуки игры, SND.mus — музыка (56-music.js); оба идут через общий ограничитель громкости.
const SND = { ctx: null, on: true, out: null, mus: null, motor: null, nb: null };
function sndInit() {
  if (SND.ctx || !(SND.on || MUS.on)) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    // iPhone: звук игры не прерывает музыку из других приложений и слушается переключателя «без звука»
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
  } catch (e) { /* старый Safari */ }
  try { sndGraph(new AC()); } catch (e) { SND.ctx = null; }
}
// собрать тракты на этом контексте (проверки подставляют OfflineAudioContext)
function sndGraph(c) {
  const cmp = c.createDynamicsCompressor();
  cmp.threshold.value = -14; cmp.knee.value = 12; cmp.ratio.value = 6; cmp.attack.value = 0.004; cmp.release.value = 0.18;
  cmp.connect(c.destination);
  const out = c.createGain(), mus = c.createGain();
  out.gain.value = 1; mus.gain.value = 0; out.connect(cmp); mus.connect(cmp);
  SND.ctx = c; SND.out = out; SND.mus = mus; SND.nb = noiseBuf(c);
}
// Safari после звонка или блокировки экрана ставит контекст в 'interrupted' — будим из любого состояния, кроме рабочего
function sndUnlock() { sndInit(); if (SND.ctx && SND.ctx.state !== 'running' && SND.ctx.resume) SND.ctx.resume().then(musTick, () => {}); else musTick(); }
function noiseBuf(c) {
  const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
  let s = 7; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
  return b;
}
// тон: частота, длина, форма, громкость, к какой частоте съезжает, задержка
function tone(f, dur, type, vol, f2, delay) {
  if (!SND.on || !SND.ctx) return;
  const c = SND.ctx, t = c.currentTime + (delay || 0);
  const o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(SND.out); o.start(t); o.stop(t + dur + 0.02);
}
// шум через фильтр: удары, осыпь, вода, пар. f → f2 — частота фильтра, q — насколько узкий, at — как быстро нарастает
function hush(dur, vol, f, f2, q, type, delay, at) {
  if (!SND.on || !SND.ctx) return;
  const c = SND.ctx, t = c.currentTime + (delay || 0);
  const n = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
  n.buffer = SND.nb; n.loop = true; b.type = type || 'bandpass'; b.Q.value = q || 0.8;
  b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (at || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(b); b.connect(g); g.connect(SND.out); n.start(t, Math.random() * 0.8); n.stop(t + dur + 0.02);
}
// колокольчик: основной тон и два обертона
function bell(f, dur, vol, delay) { tone(f, dur, 'sine', vol, 0, delay); tone(f * 2.76, dur * 0.45, 'sine', vol * 0.28, 0, delay); tone(f * 5.4, dur * 0.2, 'sine', vol * 0.12, 0, delay); }

const SFX = {
  tap: () => { tone(620, 0.045, 'sine', 0.05, 480); hush(0.02, 0.03, 3200, 0, 1); },
  put: () => { hush(0.035, 0.14, 4200, 2400, 1.2); tone(1350, 0.05, 'square', 0.035, 880); tone(310, 0.08, 'triangle', 0.11, 190); bell(2100, 0.12, 0.018, 0.01); },
  lift: () => { tone(90, 0.6, 'sawtooth', 0.035, 140); hush(0.6, 0.05, 260, 420, 1.5); tone(900, 0.04, 'square', 0.04, 600); },
  pick: () => { tone(520, 0.07, 'triangle', 0.09, 820); hush(0.03, 0.05, 3000, 0, 1); },
  del: () => { tone(500, 0.09, 'triangle', 0.09, 210); hush(0.05, 0.07, 1500, 700, 1); },
  turn: () => { hush(0.02, 0.08, 3600, 0, 2); tone(900, 0.05, 'square', 0.035, 1200); },
  no: () => { tone(190, 0.1, 'square', 0.04, 150); tone(150, 0.14, 'square', 0.04, 110, 0.09); },
  star: () => [880, 1175, 1568].forEach((f, i) => bell(f, 0.3, 0.09, i * 0.07)),
  pop1: () => bell(1047, 0.3, 0.1), pop2: () => bell(1319, 0.3, 0.1), pop3: () => { bell(1568, 0.55, 0.11); bell(2093, 0.5, 0.05, 0.07); },
  win: () => {
    [523, 659, 784, 1046].forEach((f, i) => { tone(f, 0.28, 'triangle', 0.12, 0, i * 0.1); tone(f * 2, 0.2, 'sine', 0.03, 0, i * 0.1); });
    [523, 659, 784, 1046].forEach((f) => tone(f, 0.75, 'triangle', 0.05, 0, 0.42)); hush(0.7, 0.05, 3000, 9000, 0.5, 'highpass', 0.42, 0.05);
  },
  fail: () => { [392, 330, 262].forEach((f, i) => tone(f, 0.24, 'triangle', 0.1, f * 0.97, i * 0.14)); tone(131, 0.45, 'sine', 0.08, 98, 0.3); },
  go: () => { tone(330, 0.1, 'triangle', 0.09, 440); tone(440, 0.16, 'triangle', 0.09, 660, 0.08); hush(0.16, 0.06, 700, 2200, 0.8, 'bandpass', 0.06); },
  prize: () => { [659, 784, 988, 1319].forEach((f, i) => bell(f, 0.5, 0.08, i * 0.09)); hush(0.8, 0.03, 5000, 9500, 0.6, 'highpass', 0.2, 0.1); },
  land: () => { hush(0.14, 0.2, 260, 110, 0.7, 'lowpass'); tone(105, 0.13, 'sine', 0.16, 52); },
  pop: () => { hush(0.05, 0.24, 2600, 900, 0.7); tone(1800, 0.04, 'square', 0.05, 300); tone(220, 0.08, 'triangle', 0.08, 90); },
  drop: () => { hush(0.03, 0.09, 3200, 0, 1.4); tone(700, 0.18, 'triangle', 0.07, 240); },
  crack: () => { for (let i = 0; i < 5; i++) { hush(0.05 + i * 0.02, 0.13 - i * 0.02, 5200 + i * 500, 3000, 3, 'bandpass', i * 0.035); tone(2400 + i * 430, 0.09, 'sine', 0.025, 0, i * 0.03); } },
  click: () => { hush(0.02, 0.1, 2600, 0, 1.5); tone(900, 0.05, 'square', 0.05, 600); },
  gate: () => { hush(0.5, 0.07, 320, 620, 1.2, 'bandpass', 0.05, 0.05); tone(110, 0.5, 'sawtooth', 0.035, 150, 0.08); },
  crumble: () => { hush(0.34, 0.2, 520, 140, 0.6, 'lowpass'); hush(0.1, 0.08, 1500, 600, 1, 'bandpass', 0.08); tone(90, 0.18, 'triangle', 0.05, 40, 0.1); },
  splash: () => { hush(0.4, 0.2, 1500, 420, 0.5); hush(0.3, 0.09, 4200, 1800, 0.7, 'bandpass', 0.06); tone(300, 0.22, 'sine', 0.05, 90, 0.04); },
  rock: () => { hush(0.2, 0.22, 360, 120, 0.7, 'lowpass'); tone(110, 0.22, 'triangle', 0.1, 45); },
  fuel: () => { tone(330, 0.1, 'sine', 0.08, 660); tone(660, 0.16, 'triangle', 0.07, 990, 0.08); hush(0.25, 0.03, 900, 1800, 2); },
  gem: () => [1318, 1760, 2093].forEach((f, i) => bell(f, 0.28, 0.06, i * 0.06)),
  meteor: () => { hush(0.55, 0.09, 3000, 500, 1); tone(1400, 0.5, 'sawtooth', 0.012, 200); hush(0.3, 0.2, 260, 80, 0.7, 'lowpass', 0.45); tone(90, 0.3, 'triangle', 0.08, 40, 0.45); },
  quake: () => { hush(0.9, 0.24, 130, 70, 0.8, 'lowpass', 0, 0.12); tone(48, 0.8, 'triangle', 0.09, 30, 0.05); },
  door: () => { hush(0.35, 0.06, 900, 500, 1.4); tone(240, 0.35, 'sawtooth', 0.025, 180); tone(520, 0.08, 'sine', 0.05, 0, 0.32); },
  geyser: () => { hush(0.9, 0.17, 900, 2600, 0.6, 'bandpass', 0, 0.12); tone(160, 0.6, 'sine', 0.05, 380, 0.05); },
  avalanche: () => { hush(1.5, 0.26, 180, 420, 0.6, 'lowpass', 0, 0.35); tone(70, 1.1, 'sawtooth', 0.03, 45); },
  winch: () => { [0, 0.06, 0.12, 0.18].forEach((d) => { hush(0.02, 0.07, 2800, 0, 2, 'bandpass', d); tone(700, 0.04, 'square', 0.025, 500, d); }); },
  crash: () => { hush(0.3, 0.26, 900, 160, 0.6, 'lowpass'); hush(0.12, 0.1, 3400, 1200, 1); tone(140, 0.2, 'square', 0.07, 60); }
};
// звуки миров с шестого: WX_SND[событие] = () => tone(…)
const WX_SND = {};
function sfx(name) {
  if (!SND.on) return;
  sndInit(); if (!SND.ctx) return;
  const f = WX_SND[name] || SFX[name];
  if (f) f();
}
// мотор, ракета и шорох колёс — постоянные голоса, громкость и высота меняются по ходу заезда
function sndLoop(motorRate, rocketOn, roll) {
  if (!SND.on || !SND.ctx) { sndStop(); return; }
  const c = SND.ctx;
  if (!SND.motor) {
    if (!motorRate && !rocketOn && !roll) return;
    const a = c.createOscillator(), b = c.createOscillator(), bg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
    a.type = 'sawtooth'; b.type = 'square'; bg.gain.value = 0.35; f.type = 'lowpass'; f.Q.value = 1.2; f.frequency.value = 300; g.gain.value = 0;
    a.connect(f); b.connect(bg); bg.connect(f); f.connect(g); g.connect(SND.out); a.start(); b.start();
    const noise = (type, fr, q) => { const n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(); n.buffer = SND.nb; n.loop = true; nf.type = type; nf.frequency.value = fr; nf.Q.value = q; ng.gain.value = 0; n.connect(nf); nf.connect(ng); ng.connect(SND.out); n.start(); return { n, f: nf, g: ng }; };
    SND.motor = { a, b, f, g, fire: noise('bandpass', 700, 0.5), roll: noise('lowpass', 240, 0.4) };
  }
  const t = c.currentTime, M = SND.motor, r = Math.min(motorRate, 30), hz = 38 + r * 4.6;
  M.a.frequency.setTargetAtTime(hz, t, 0.09); M.b.frequency.setTargetAtTime(hz * 1.503, t, 0.09);   // два голоса чуть расходятся — мотор «живой»
  M.f.frequency.setTargetAtTime(230 + r * 28, t, 0.1);
  M.g.gain.setTargetAtTime(motorRate > 0.2 ? 0.034 : 0, t, 0.1);
  M.fire.g.gain.setTargetAtTime(rocketOn ? 0.1 : 0, t, 0.05);
  const v = Math.min(roll || 0, 14);
  M.roll.g.gain.setTargetAtTime(v > 0.6 ? 0.012 + v * 0.0042 : 0, t, 0.08); M.roll.f.frequency.setTargetAtTime(170 + v * 42, t, 0.1);
}
function sndStop() {
  const M = SND.motor; SND.motor = null;
  if (M) for (const o of [M.a, M.b, M.fire.n, M.roll.n]) try { o.stop(); } catch (e) { /* уже остановлен */ }
}
