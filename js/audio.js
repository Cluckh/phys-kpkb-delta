// Музика й звуки генеруються наживо через Web Audio — жодних файлів.

let ac = null, master = null, musicBus = null, sfxBus = null, reverb = null;
let musicOn = true, sfxOn = true;
let timer = null, nextTime = 0, step = 0, mood = 0;
let style = 'castle', dryBus = null, echo = null, noiseBuf = null;

const MOODS = [
  // корінь (MIDI), лад, темп (с на восьму), акорди (ступені)
  { root: 50, scale: [0, 2, 3, 5, 7, 8, 10], spd: 0.42, prog: [0, 5, 2, 6] },   // ре мінор
  { root: 52, scale: [0, 2, 3, 5, 7, 9, 10], spd: 0.40, prog: [0, 3, 6, 4] },   // мі дорійський
  { root: 47, scale: [0, 2, 3, 5, 7, 8, 10], spd: 0.38, prog: [0, 5, 3, 4] },   // сі мінор
  { root: 53, scale: [0, 2, 4, 5, 7, 9, 10], spd: 0.42, prog: [0, 6, 3, 4] },   // фа міксолідійський
  { root: 50, scale: [0, 2, 3, 5, 7, 8, 11], spd: 0.34, prog: [0, 5, 3, 4] },   // ре гармонічний — фінал
];

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

function makeImpulse(sec, decay) {
  const len = Math.floor(ac.sampleRate * sec);
  const buf = ac.createBuffer(2, len, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
  reverb = ac.createConvolver(); reverb.buffer = makeImpulse(3.2, 2.6);
  const wet = ac.createGain(); wet.gain.value = 0.55; reverb.connect(wet); wet.connect(master);
  musicBus = ac.createGain(); musicBus.gain.value = 0; musicBus.connect(master); musicBus.connect(reverb);
  sfxBus = ac.createGain(); sfxBus.gain.value = sfxOn ? 0.5 : 0; sfxBus.connect(master);
  const toRev = ac.createGain(); toRev.gain.value = 0.25; sfxBus.connect(toRev); toRev.connect(reverb);
  // «сухий» канал для ударних (без реверберації) і ехо для космічного арпеджіо
  dryBus = ac.createGain(); dryBus.gain.value = 0; dryBus.connect(master);
  echo = ac.createDelay(1); echo.delayTime.value = 0.36;
  const fb = ac.createGain(); fb.gain.value = 0.32; const ef = ac.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 2400;
  echo.connect(ef); ef.connect(fb); fb.connect(echo); ef.connect(musicBus);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  if (musicOn) startMusic();
}

// стиль музики: 'castle' (лютня, рівні I–II) або 'space' (синті, рівень III)
export function setStyle(st) {
  if (st === style) return;
  style = st;
  step = 0;
  if (ac) nextTime = Math.max(nextTime, ac.currentTime + 0.05);
}

export function setMusic(on) {
  musicOn = on;
  if (!ac) return;
  if (on) startMusic(); else stopMusic();
}
export function setSfx(on) {
  sfxOn = on;
  if (sfxBus) sfxBus.gain.setTargetAtTime(on ? 0.5 : 0, ac.currentTime, 0.05);
}
export function setMood(i) { mood = Math.max(0, Math.min(MOODS.length - 1, i)); }

function startMusic() {
  if (timer) return;
  musicBus.gain.cancelScheduledValues(ac.currentTime);
  musicBus.gain.setTargetAtTime(0.22, ac.currentTime, 1.5);
  dryBus.gain.setTargetAtTime(0.2, ac.currentTime, 1.5);
  nextTime = ac.currentTime + 0.1;
  timer = setInterval(schedule, 60);
}
function stopMusic() {
  if (!timer) return;
  clearInterval(timer); timer = null;
  musicBus.gain.setTargetAtTime(0, ac.currentTime, 0.4);
  dryBus.gain.setTargetAtTime(0, ac.currentTime, 0.4);
}

function pad(freq, t, dur) {
  for (const det of [-6, 5]) {
    const o = ac.createOscillator(); o.type = 'triangle';
    o.frequency.value = freq; o.detune.value = det;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.045, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(f); f.connect(g); g.connect(musicBus);
    o.start(t); o.stop(t + dur + 0.05);
  }
}

function pluck(freq, t, vol = 0.12, len = 1.6) {
  const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
  const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2.003;
  const f = ac.createBiquadFilter(); f.type = 'lowpass';
  f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.5);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  const g2 = ac.createGain(); g2.gain.value = 0.3;
  o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(musicBus);
  o.start(t); o2.start(t); o.stop(t + len + 0.05); o2.stop(t + len + 0.05);
}

function softDrum(t, vol) {
  const o = ac.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.25);
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.45);
}

// ---------- космос: синті, бас, біт ----------
const SPACE = [
  // корінь, лад, тривалість шістнадцятої (с), акорди, інтенсивність 0..3
  { root: 45, scale: [0, 2, 3, 5, 7, 8, 10], spd: 0.125, prog: [0, 5, 2, 6], lvl: 1 }, // ля мінор, 120 BPM
  { root: 45, scale: [0, 2, 3, 5, 7, 8, 10], spd: 0.12, prog: [0, 3, 5, 4], lvl: 2 },
  { root: 43, scale: [0, 2, 3, 5, 7, 9, 10], spd: 0.118, prog: [0, 6, 5, 6], lvl: 2 }, // соль дорійський
  { root: 46, scale: [0, 2, 3, 5, 7, 8, 10], spd: 0.115, prog: [0, 5, 6, 4], lvl: 3 },
  { root: 45, scale: [0, 2, 3, 5, 7, 8, 11], spd: 0.108, prog: [0, 5, 3, 4], lvl: 3 }, // фінал: гармонічний, швидше
];

function kick(t, vol = 0.9) {
  const o = ac.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  o.connect(g); g.connect(dryBus); o.start(t); o.stop(t + 0.32);
}
function hiss(t, dur, type, freq, vol, bus = dryBus) {
  const n = ac.createBufferSource(); n.buffer = noiseBuf; n.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.8;
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f); f.connect(g); g.connect(bus); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.02);
}
function synthBass(freq, t, dur, vol = 0.22) {
  const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq;
  const o2 = ac.createOscillator(); o2.type = 'square'; o2.frequency.value = freq / 2;
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 6;
  f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(220, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const g2 = ac.createGain(); g2.gain.value = 0.5;
  o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(dryBus);
  o.start(t); o2.start(t); o.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
}
function zap(freq, t, dur, vol = 0.05, type = 'square') {
  const o = ac.createOscillator(); o.type = type; o.frequency.value = freq;
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 8;
  f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(700, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); g.connect(musicBus); g.connect(echo);
  o.start(t); o.stop(t + dur + 0.02);
}
function sawPad(freq, t, dur) {
  for (const det of [-9, 0, 9]) {
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = det;
    const f = ac.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1600, t + dur * 0.6); f.frequency.linearRampToValueAtTime(600, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.018, t + 0.3); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(f); f.connect(g); g.connect(musicBus); o.start(t); o.stop(t + dur + 0.05);
  }
}
let leadDeg = 7;
function scheduleSpace() {
  const M = SPACE[mood];
  while (nextTime < ac.currentTime + 0.3) {
    const t = nextTime;
    const bar = Math.floor(step / 16), s16 = step % 16;
    const ch = M.prog[bar % M.prog.length];
    const deg = (d) => { const o = Math.floor(d / 7), k = ((d % 7) + 7) % 7; return M.root + M.scale[k] + 12 * o; };
    const L = M.lvl, phrase = bar % 8;
    const breakdown = phrase === 7 && s16 >= 8; // наприкінці фрази — коротка пауза ударних
    // біт
    if (!breakdown) {
      if (s16 % 4 === 0) kick(t, 0.55);
      if (L >= 2 && (s16 === 4 || s16 === 12)) { hiss(t, 0.18, 'bandpass', 1800, 0.35); hiss(t, 0.08, 'highpass', 5000, 0.15); }
      if (s16 % 2 === 1) hiss(t, 0.04, 'highpass', 8000, s16 % 4 === 2 ? 0.12 : 0.07);
      if (L >= 3 && s16 % 4 === 2) hiss(t, 0.1, 'highpass', 7000, 0.09);
    } else if (s16 % 2 === 0) hiss(t, 0.12, 'bandpass', 900 + s16 * 250, 0.1 + s16 * 0.02); // підйом
    // бас: пульсуючі восьмі з октавним стрибком
    if (s16 % 2 === 0 && !(breakdown && s16 > 8)) synthBass(midi(deg(ch) - 12 + (s16 % 4 === 2 ? 12 : 0)), t, M.spd * 1.8);
    // пад
    if (s16 === 0) { const d = M.spd * 16 + 0.4; sawPad(midi(deg(ch)), t, d); sawPad(midi(deg(ch + 2)), t, d); sawPad(midi(deg(ch + 4)), t, d); }
    // арпеджіо (з ехо)
    const arp = [0, 2, 4, 7, 9, 7, 4, 2];
    if (L >= 1 && (s16 % 2 === 0 || L >= 3)) zap(midi(deg(ch + arp[(step >> (L >= 3 ? 0 : 1)) % 8]) + 12), t, 0.16, L >= 3 ? 0.05 : 0.065);
    // мелодія-«сигнал» у другій половині фрази
    if (phrase >= 4 && s16 % 4 === 0 && Math.random() < 0.7) {
      leadDeg += [-2, -1, 1, 2, 0][Math.floor(Math.random() * 5)];
      leadDeg = Math.max(ch + 4, Math.min(ch + 11, leadDeg));
      zap(midi(deg(leadDeg) + 12), t, M.spd * 3.5, 0.07, 'sawtooth');
    }
    nextTime += M.spd;
    step++;
  }
}

let melodyDeg = 4;
function schedule() {
  if (style === 'space') return scheduleSpace();
  const M = MOODS[mood];
  while (nextTime < ac.currentTime + 0.3) {
    const t = nextTime;
    const bar = Math.floor(step / 8), inBar = step % 8;
    const chordDeg = M.prog[bar % M.prog.length];
    const deg = (d) => {
      const o = Math.floor(d / 7), k = ((d % 7) + 7) % 7;
      return M.root + M.scale[k] + 12 * o;
    };
    if (inBar === 0) {
      const len = M.spd * 8;
      pad(midi(deg(chordDeg) - 12), t, len + 0.6);
      pad(midi(deg(chordDeg + 2)), t, len + 0.6);
      pad(midi(deg(chordDeg + 4)), t, len + 0.6);
      if (mood === 4) softDrum(t, 0.25);
    }
    if (mood === 4 && inBar === 4) softDrum(t, 0.12);
    // арпеджіо лютні з випадковими паузами
    const pattern = [0, 2, 4, 7, 4, 2, 4, 2];
    if (Math.random() < (inBar % 2 ? 0.55 : 0.85)) {
      pluck(midi(deg(chordDeg + pattern[inBar]) + 12), t, 0.06 + Math.random() * 0.04, 1.4);
    }
    // проста мелодія зверху раз на кілька кроків
    if (inBar % 4 === 0 && Math.random() < 0.6) {
      melodyDeg += [-2, -1, 1, 2, 0][Math.floor(Math.random() * 5)];
      melodyDeg = Math.max(chordDeg + 2, Math.min(chordDeg + 9, melodyDeg));
      pluck(midi(deg(melodyDeg) + 24), t + 0.01, 0.05, 2.2);
    }
    nextTime += M.spd * (inBar % 2 ? 0.92 : 1.08); // легкий свінг
    step++;
  }
}

// ---------- звуки ----------

function tone(freq, t, dur, type = 'sine', vol = 0.2, bus = sfxBus) {
  const o = ac.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  return o;
}

function noise(t, dur, freq, q, vol) {
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(); s.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t);
}

export function sfx(name) {
  if (!ac || !sfxOn) return;
  const t = ac.currentTime + 0.01;
  switch (name) {
    case 'step': noise(t, 0.05, 900 + Math.random() * 300, 2, 0.05); break;
    case 'tap': tone(880, t, 0.08, 'triangle', 0.06); break;
    case 'read': noise(t, 0.18, 3000, 0.8, 0.12); noise(t + 0.08, 0.15, 2200, 0.8, 0.08); break;
    case 'open': tone(523, t, 0.2, 'triangle', 0.12); tone(659, t + 0.06, 0.25, 'triangle', 0.1); break;
    case 'right': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.07, 0.6, 'triangle', 0.13)); break;
    case 'wrong': tone(155, t, 0.35, 'sawtooth', 0.07); tone(146, t + 0.02, 0.35, 'square', 0.04); break;
    case 'door': noise(t, 0.5, 220, 1.5, 0.35); tone(70, t, 0.6, 'sine', 0.3); tone(330, t + 0.15, 0.4, 'triangle', 0.04); break;
    case 'bonus': [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.05, 0.5, 'sine', 0.1)); break;
    case 'key': tone(1319, t, 0.15, 'square', 0.04); tone(1760, t + 0.08, 0.3, 'triangle', 0.08); break;
    case 'smash': noise(t, 0.4, 400, 0.7, 0.5); noise(t + 0.1, 0.3, 160, 1, 0.4); tone(55, t, 0.4, 'sine', 0.35); break;
    case 'mythic': [523, 659, 831, 1047, 1319].forEach((f, i) => { tone(f, t + i * 0.06, 1.2, 'sine', 0.09); tone(f * 1.5, t + i * 0.06 + 0.03, 0.9, 'triangle', 0.03); }); break;
    case 'crumble': noise(t, 0.9, 300, 0.6, 0.45); noise(t + 0.15, 0.7, 900, 0.8, 0.25); tone(90, t, 0.8, 'sine', 0.3); tone(233, t + 0.05, 0.5, 'sawtooth', 0.05); break;
    case 'meow': {
      const o = ac.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(820, t + 0.12); o.frequency.linearRampToValueAtTime(430, t + 0.45);
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 6;
      f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1700, t + 0.15); f.frequency.linearRampToValueAtTime(800, t + 0.45);
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.55);
      break;
    }
    case 'win': {
      const seq = [392, 523, 659, 784, 659, 784, 1047];
      seq.forEach((f, i) => { tone(f, t + i * 0.13, 0.9, 'triangle', 0.13); tone(f / 2, t + i * 0.13, 0.9, 'sine', 0.06); });
      break;
    }
  }
}
