// ===================== Звук: синтезированный (Web Audio), без файлов =====================
const SND = { ctx: null, on: true, motor: null, rocket: null };
function sndInit() {
  if (SND.ctx || !SND.on) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try { SND.ctx = new AC(); } catch (e) { SND.ctx = null; }
}
function sndUnlock() { sndInit(); if (SND.ctx && SND.ctx.state === 'suspended') SND.ctx.resume().catch(() => {}); }
function tone(f, dur, type, vol, f2, delay) {
  if (!SND.on || !SND.ctx) return;
  const c = SND.ctx, t = c.currentTime + (delay || 0);
  const o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noiseBuf() {
  const c = SND.ctx, b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
  let s = 7; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
  return b;
}
// звуки миров с шестого: WX_SND[событие] = () => tone(…)
const WX_SND = {};
function sfx(name) {
  if (!SND.on) return;
  sndInit(); if (!SND.ctx) return;
  if (WX_SND[name]) { WX_SND[name](); return; }
  if (name === 'put') { tone(1400, 0.05, 'square', 0.05, 900); tone(320, 0.06, 'triangle', 0.08, 200); }
  else if (name === 'del') tone(500, 0.08, 'triangle', 0.08, 220);
  else if (name === 'turn') tone(900, 0.05, 'square', 0.04, 1200);
  else if (name === 'no') { tone(160, 0.14, 'square', 0.05, 120); }
  else if (name === 'star') [880, 1175, 1568].forEach((f, i) => tone(f, 0.18, 'triangle', 0.1, 0, i * 0.07));
  else if (name === 'win') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.26, 'triangle', 0.12, 0, i * 0.11));
  else if (name === 'fail') [392, 330, 262].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, 0, i * 0.13));
  else if (name === 'go') tone(440, 0.12, 'triangle', 0.08, 660);
  else if (name === 'pop') { tone(1800, 0.04, 'square', 0.07, 300); tone(220, 0.08, 'triangle', 0.08, 90); }
  else if (name === 'drop') { tone(700, 0.18, 'triangle', 0.07, 240); }
  else if (name === 'crack') { tone(1800, 0.05, 'square', 0.05, 900); tone(1200, 0.08, 'triangle', 0.05, 500, 0.04); tone(700, 0.12, 'sawtooth', 0.04, 200, 0.09); }
  else if (name === 'click') { tone(900, 0.05, 'square', 0.06, 600); }
  else if (name === 'gate') { tone(110, 0.5, 'sawtooth', 0.04, 150, 0.08); }
  else if (name === 'lift') { tone(90, 0.6, 'sawtooth', 0.035, 140, 0); tone(900, 0.04, 'square', 0.04, 600); }
  else if (name === 'crumble') { tone(120, 0.16, 'square', 0.06, 50); tone(180, 0.12, 'sawtooth', 0.04, 70, 0.05); tone(90, 0.18, 'triangle', 0.05, 40, 0.1); }
  else if (name === 'splash') { tone(600, 0.2, 'sine', 0.06, 150); tone(1200, 0.12, 'triangle', 0.03, 300, 0.04); tone(300, 0.25, 'sine', 0.05, 90, 0.08); }
  else if (name === 'rock') { tone(200, 0.12, 'square', 0.05, 80); tone(110, 0.22, 'triangle', 0.07, 45, 0.06); }
  else if (name === 'fuel') { tone(330, 0.1, 'sine', 0.07, 660); tone(660, 0.14, 'triangle', 0.06, 990, 0.08); }
  else if (name === 'gem') [1318, 1760, 2093].forEach((f, i) => tone(f, 0.16, 'sine', 0.07, 0, i * 0.06));
  else if (name === 'meteor') { tone(1400, 0.5, 'sawtooth', 0.025, 200); tone(90, 0.3, 'triangle', 0.06, 40, 0.45); }
  else if (name === 'quake') { tone(60, 0.6, 'square', 0.04, 40); tone(48, 0.7, 'triangle', 0.07, 30, 0.1); }
  else if (name === 'door') { tone(240, 0.35, 'sawtooth', 0.03, 180); tone(520, 0.08, 'sine', 0.05, 0, 0.32); }
  else if (name === 'geyser') { tone(300, 0.7, 'sawtooth', 0.025, 900); tone(160, 0.6, 'sine', 0.05, 380, 0.05); }
  else if (name === 'avalanche') { tone(70, 1.1, 'sawtooth', 0.05, 45); tone(110, 0.9, 'square', 0.025, 60, 0.15); }
  else if (name === 'winch') { [0, 0.06, 0.12, 0.18].forEach((d) => tone(700, 0.04, 'square', 0.035, 500, d)); }
  else if (name === 'crash') { tone(140, 0.18, 'square', 0.08, 70); tone(260, 0.1, 'sawtooth', 0.05, 120, 0.03); }
}
// мотор и ракета — постоянные голоса, громкость и высота меняются по ходу заезда
function sndLoop(motorRate, rocketOn) {
  if (!SND.on || !SND.ctx) { sndStop(); return; }
  const c = SND.ctx;
  if (!SND.motor) {
    const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0;
    o.connect(f); f.connect(g); g.connect(c.destination); o.start();
    SND.motor = { o, g };
    const n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain();
    n.buffer = noiseBuf(); n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 900; nf.Q.value = 0.7; ng.gain.value = 0;
    n.connect(nf); nf.connect(ng); ng.connect(c.destination); n.start();
    SND.rocket = { n, g: ng };
  }
  const t = c.currentTime;
  SND.motor.o.frequency.setTargetAtTime(45 + Math.min(motorRate, 30) * 5, t, 0.08);
  SND.motor.g.gain.setTargetAtTime(motorRate > 0.2 ? 0.035 : 0.0, t, 0.1);
  SND.rocket.g.gain.setTargetAtTime(rocketOn ? 0.09 : 0, t, 0.05);
}
function sndStop() {
  if (SND.motor) { try { SND.motor.o.stop(); SND.rocket.n.stop(); } catch (e) { /* уже остановлен */ } }
  SND.motor = null; SND.rocket = null;
}
