// Трейлер рівня III «Енергія» (космічна станція, платформер).
// Кадри малює сам рушій рівня (js/platformer.js), герой керується сценарієм,
// а титри, картки й табло енергії домальовуються поверх.
// renderFrame(i) дає детермінований кадр, renderAudio() рендерить саундтрек офлайн. Збирає render.mjs.
import { Platformer } from '../js/platformer.js';
import { LEVELS, DOOR_TYPES } from '../js/levels.js';
import { sprite, ICON, makeCanvas } from '../js/art.js';
import '../js/art-space.js';

export const W = 1080, H = 1920, FPS = 30;

let rs = 4242;
Math.random = () => { rs = (rs * 16807) % 2147483647; return (rs - 1) / 2147483646; };

const cv = document.getElementById('c');
cv.width = W; cv.height = H;
const ctx = cv.getContext('2d');

const COL = { cyan: '#38d6ff', hi: '#b8f3ff', lo: '#1478a8', dk: '#14203d', amber: '#ffb238', violet: '#a259ff', vhi: '#e2c8ff', text: '#eef4ff', muted: '#7f8fb6', green: '#5cff9d' };
const UNB = 'Unbounded, "Arial Black", sans-serif';
const MAN = 'Manrope, "Segoe UI", sans-serif';
const SERIF = '"Cambria Math", "Times New Roman", serif';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const eOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const eInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eBack = (t) => { t = clamp(t); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const seg = (t, a, b) => clamp((t - a) / (b - a));

function txt(s, x, y, { size = 40, font = MAN, weight = 700, color = COL.text, align = 'left', ls = 0, alpha = 1, shadow = 0, italic = false, glow = 'rgba(56,214,255,.6)' } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = ls + 'px';
  if (shadow) { ctx.shadowColor = glow; ctx.shadowBlur = shadow; }
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
  ctx.restore();
}
function measure(s, size, font = MAN, weight = 700) { ctx.save(); ctx.font = `${weight} ${size}px ${font}`; const w = ctx.measureText(s).width; ctx.restore(); return w; }
function wrap(s, maxW, size, font = MAN, weight = 700) {
  const words = s.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (measure(t, size, font, weight) > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function panel(x, y, w, h, r = 36, { stroke = '#1f3160', lw = 3, glow = 0, glowCol = 'rgba(56,214,255,.5)' } = {}) {
  ctx.save();
  if (glow) { ctx.shadowColor = glowCol; ctx.shadowBlur = glow; }
  rrect(x, y, w, h, r);
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#0c1630'); g.addColorStop(1, '#04070f');
  ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0;
  ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke();
  ctx.restore();
}
function pix(img, x, y, scale, { alpha = 1, flip = false } = {}) {
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha *= alpha;
  if (flip) { ctx.translate(x + img.width * scale, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, img.width * scale, img.height * scale); }
  else ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
  ctx.restore();
}
const iconCache = {};
function icon(name) {
  if (!iconCache[name]) { const c = makeCanvas(16, 16), g = c.getContext('2d'); ICON[name]((col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); }); iconCache[name] = c; }
  return iconCache[name];
}
function vignette(a = 0.6) {
  const g = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.25, W / 2, H * 0.5, H * 0.75);
  g.addColorStop(0, 'rgba(0,0,10,0)'); g.addColorStop(1, `rgba(0,0,10,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function glowBg(cx, cy, r, a = 0.2, rgb = '56,120,255') {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function flash(a, col = '184,243,255') { if (a > 0) { ctx.fillStyle = `rgba(${col},${clamp(a)})`; ctx.fillRect(0, 0, W, H); } }
function caption(kicker, title, t, y = 120, { size = 70 } = {}) {
  const a = eOut(t / 0.35), dy = (1 - a) * 40;
  if (kicker) txt(kicker, W / 2, y + dy, { size: 30, weight: 800, color: COL.cyan, align: 'center', ls: 8, alpha: a });
  (Array.isArray(title) ? title : [title]).forEach((l, i) => txt(l, W / 2, y + 90 + i * size * 1.1 + dy, { size, font: UNB, weight: 800, align: 'center', alpha: a, shadow: 30 }));
}
function topShade(h = 320) {
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(2,3,10,.92)'); g.addColorStop(1, 'rgba(2,3,10,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, h);
}

// ---------- зоряне небо ----------
const stars = Array.from({ length: 220 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() < 0.1 ? 5 : Math.random() < 0.4 ? 3 : 2, v: 10 + Math.random() * 70, p: Math.random() * 6 }));
function space(t, speed = 1, a = 1) {
  ctx.fillStyle = '#02030a'; ctx.fillRect(0, 0, W, H);
  glowBg(W * 0.7, H * 0.3, 900, 0.18, '90,50,200');
  glowBg(W * 0.2, H * 0.8, 800, 0.14, '20,110,200');
  for (const s of stars) {
    const y = (s.y + t * s.v * speed) % H;
    ctx.fillStyle = `rgba(220,235,255,${a * (0.35 + 0.5 * Math.sin(t * 2 + s.p) ** 2)})`;
    ctx.fillRect(s.x, y, s.s, s.s);
  }
}

// ---------- рушій ----------
const L3 = LEVELS.find((l) => l.id === 3);
const PARAMS = [
  { F: 400, s: 3, A: 1200 },
  { N: 150, t: 20, A: 3000 },
  { m: 5, h: 6, Ep: 300 },
  { m: 4, v: 6, Ek: 72, M: 8, v2: 5, E2: 100, mm: 40, hh: 10, vv: 10, Atr: 2000 },
  { m: 4, h: 20, Ep: 800, v: 20 },
];
const GV_H = 1180; // висота «вікна гри» на кадрі
function mkGame(ri, cls, gender, start) {
  const c = document.createElement('canvas');
  const g = new Platformer(c, { interact() {}, exit() {}, toast() {}, hurt() {} });
  g.setHero(cls, gender);
  const room = L3.rooms[ri];
  const objs = room.objects(PARAMS[ri]).map((o) => (o.kind === 'door' ? { ...o, sprite: DOOR_TYPES[o.door].sprite } : { ...o }));
  objs.push({ id: 'cat', kind: 'cat', x: room.catSpots[0][0], y: room.catSpots[0][1], title: 'Кіт', text: '' });
  g.loadRoom(room, objs, start || room.entry);
  g.drawEnergy = () => {};
  g.running = true;
  g.resize(W, GV_H);
  g.snapCam();
  return g;
}
function drawGame(g, T, y = 430) {
  g.draw(T * 1000);
  ctx.drawImage(g.cv, 0, y);
  // м'які краї
  const a = ctx.createLinearGradient(0, y, 0, y + 90); a.addColorStop(0, 'rgba(2,3,10,1)'); a.addColorStop(1, 'rgba(2,3,10,0)');
  ctx.fillStyle = a; ctx.fillRect(0, y, W, 90);
  const b = ctx.createLinearGradient(0, y + GV_H - 120, 0, y + GV_H); b.addColorStop(0, 'rgba(2,3,10,0)'); b.addColorStop(1, 'rgba(2,3,10,1)');
  ctx.fillStyle = b; ctx.fillRect(0, y + GV_H - 120, W, 120);
}
const near = (g, x) => Math.abs(g.p.x - x) < 0.25;
function step(g, plan) {
  // plan: список кроків; план будується щокадру (свіжі замикання з поточним t), стан кроку живе в g
  const p = g.p;
  if (g._i == null) { g._i = 0; g._st = {}; }
  const cur = plan[g._i], st = g._st;
  g.keys.left = g.keys.right = false;
  if (cur) {
    if (cur.right) g.keys.right = true;
    if (cur.left) g.keys.left = true;
    if (cur.jumpAt && !st.j && cur.jumpAt(p)) { g.keys.jump = true; p.buf = 0.14; st.j = true; }
    if (st.j && cur.hold != null) { st.h = (st.h || 0) + 1 / FPS; if (st.h > cur.hold) g.keys.jump = false; }
    if (cur.done(p, g)) { g._i++; g._st = {}; g.keys.jump = false; }
  }
  const sub = 4;
  for (let i = 0; i < sub; i++) g.update(1 / FPS / sub);
}

function energyPanel(g, x, y, w, a = 1) {
  const e = g.energy();
  const max = Math.max(g.eMax, 1);
  ctx.save(); ctx.globalAlpha = a;
  panel(x, y, w, 250, 30, { glow: 30 });
  const row = (i, label, val, col) => {
    const yy = y + 70 + i * 92;
    txt(label, x + 34, yy, { size: 38, font: SERIF, weight: 400, italic: true, color: COL.hi });
    txt(`${Math.round(val / 10) * 10} Дж`, x + w - 34, yy, { size: 38, weight: 800, align: 'right' });
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x + 34, yy + 18, w - 68, 16);
    ctx.fillStyle = col; ctx.fillRect(x + 34, yy + 18, (w - 68) * clamp(val / max), 16);
  };
  row(0, 'Eп = m·g·h', e.Ep, COL.cyan);
  row(1, 'Eк = m·v²/2', e.Ek, COL.amber);
  ctx.restore();
}

// ---------- сцени ----------
const scenes = [];
const scene = (dur, init, draw) => scenes.push({ dur, init, draw });

// 1. Інтро
scene(3.2, null, (t, T) => {
  space(T, 1, eOut(t));
  // планета
  const pr = 520, px = W / 2, py = H + 140 - eOut(t / 2) * 260;
  const pg = ctx.createRadialGradient(px - 160, py - 200, 40, px, py, pr);
  pg.addColorStop(0, '#3b7bd6'); pg.addColorStop(0.6, '#173b8f'); pg.addColorStop(1, '#050a1c');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px, py, pr, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(56,214,255,.5)'; ctx.lineWidth = 6; ctx.stroke();
  const a = eOut(seg(t, 0.3, 0.8));
  txt('ОРДЕН ДЕЛЬТИ', W / 2, 640 - (1 - a) * 30, { size: 34, weight: 800, color: COL.cyan, align: 'center', ls: 14, alpha: a });
  const b = eBack(seg(t, 0.6, 1.1));
  ctx.save(); ctx.translate(W / 2, 800); ctx.scale(b, b); ctx.translate(-W / 2, -800);
  txt('РІВЕНЬ III', W / 2, 830, { size: 120, font: UNB, weight: 800, align: 'center', shadow: 40 });
  ctx.restore();
  const c = eOut(seg(t, 1.1, 1.6));
  txt('ЕНЕРГІЯ', W / 2, 990 + (1 - c) * 50, { size: 130, font: UNB, weight: 800, align: 'center', color: COL.hi, shadow: 60, alpha: c });
  const d = eOut(seg(t, 1.8, 2.3));
  txt('Космічна станція «Дельта-3»', W / 2, 1100, { size: 46, weight: 700, align: 'center', alpha: d });
  vignette(0.5);
});

// 2. Новий жанр: платформер (вантажний док)
let g2;
scene(6.4, () => {
  g2 = mkGame(0, 'welder', 'm', [2, 10]);
  g2._plan = null;
}, (t, T) => {
  step(g2, [
    { right: true, jumpAt: (p) => p.x > 5.3, hold: 0.25, done: (p, g) => g.p.ground && p.x > 7.5 && p.y <= 9.01 },
    { right: true, jumpAt: (p) => p.x > 9.2, hold: 0.3, done: (p, g) => g.p.ground && p.x > 12.3 && p.y <= 7.01 },
    { right: true, jumpAt: (p) => p.x > 15.3, hold: 0.35, done: (p, g) => g.p.ground && p.x > 18.2 && p.y <= 5.01 },
    { right: true, done: (p, g) => p.x > 26.6 && g.p.ground },
  ]);
  space(T, 0.3);
  drawGame(g2, T);
  topShade();
  if (t < 3.2) caption('НОВИЙ ЖАНР', ['ПЛАТФОРМЕР', 'У КОСМОСІ'], t, 90, { size: 74 });
  else caption('БІЖИ · СТРИБАЙ', 'ПЛАЗМА ОБПІКАЄ', t - 3.2, 90, { size: 66 });
  // кнопки
  const ba = eOut(seg(t, 0.6, 1));
  ctx.save(); ctx.globalAlpha = ba * 0.9;
  for (const [x, lbl, col] of [[110, '◀', COL.cyan], [270, '▶', COL.cyan], [970, '▲', COL.amber]]) {
    ctx.beginPath(); ctx.arc(x, 1700, 70, 0, 7); ctx.fillStyle = 'rgba(10,18,40,.7)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = col; ctx.stroke();
    txt(lbl, x, 1718, { size: 50, weight: 800, align: 'center', color: col });
  }
  ctx.restore();
  txt('на телефоні — кнопки, на ПК — клавіші', W / 2, 1840, { size: 32, weight: 700, color: COL.muted, align: 'center', alpha: ba });
  flash(0.45 - t / 0.12);
  vignette(0.35);
});

// 3. Формули
scene(3.6, null, (t, T) => {
  space(T, 0.6);
  txt('ФІЗИКА РІВНЯ', W / 2, 170, { size: 32, weight: 800, color: COL.cyan, align: 'center', ls: 10, alpha: eOut(t / 0.3) });
  const F = [['A = F·s', 'робота'], ['N = A / t', 'потужність'], ['Eп = m·g·h', 'потенціальна енергія'], ['Eк = m·v² / 2', 'кінетична енергія']];
  F.forEach(([f, n], i) => {
    const a = eBack(seg(t, 0.2 + i * 0.45, 0.6 + i * 0.45));
    const y = 520 + i * 300;
    ctx.save(); ctx.translate(W / 2, y); ctx.scale(a, a);
    txt(f, 0, 0, { size: 110, font: SERIF, weight: 400, italic: true, color: i % 2 ? COL.hi : COL.text, align: 'center', shadow: 40 });
    txt(n, 0, 70, { size: 38, weight: 700, color: COL.muted, align: 'center' });
    ctx.restore();
  });
  vignette(0.5);
  flash(0.5 - t / 0.12);
});

// 4. Батут і табло енергії (шахта)
let g4;
scene(6.2, () => {
  g4 = mkGame(2, 'painter', 'f', [3, 18]);
  g4._plan = null;
}, (t, T) => {
  step(g4, [
    { done: () => t > 0.4 },
    { right: true, jumpAt: (p) => p.x > 3.7, hold: 0.3, done: (p) => p.x > 5.0 },
    { done: (p) => p.vy < -18 },
    { done: (p) => p.vy > -4 },
    { left: true, done: (p) => p.x < 4.2 },
    { done: (p, g) => g.p.ground && p.y < 12 },
    { done: () => t > 4.4 },
    { right: true, jumpAt: (p) => p.x > 7.2, hold: 0.4, done: (p, g) => g.p.ground && p.y <= 8.01 && p.x > 10 },
    { done: () => false },
  ]);
  space(T, 0.3);
  drawGame(g4, T);
  topShade();
  caption('ГРАВІТАЦІЙНИЙ БАТУТ', ['Eп ⇄ Eк', 'НАЖИВО'], t, 90, { size: 76 });
  energyPanel(g4, 90, 1600, W - 180, eOut(seg(t, 0.3, 0.7)));
  flash(0.45 - t / 0.12);
  vignette(0.3);
});

// 5. Платформи на реактивній тязі (енергоблок)
let g5;
scene(4.6, () => {
  g5 = mkGame(1, 'radio', 'm', [22, 11]);
  g5.time = 0; g5.p.x = 22.5; g5._plan = null;
}, (t, T) => {
  step(g5, [{ done: (p) => p.y <= 5.2 }, { right: true, done: (p) => p.x > 26.6 }, { done: () => false }]);
  space(T, 0.3);
  drawGame(g5, T);
  topShade();
  caption('ЕНЕРГОБЛОК', ['РЕАКТИВНІ', 'ПЛАТФОРМИ'], t, 90, { size: 74 });
  txt('N = A / t', W / 2, 1760, { size: 80, font: SERIF, italic: true, weight: 400, color: COL.hi, align: 'center', alpha: eOut(seg(t, 1, 1.4)), shadow: 30 });
  flash(0.45 - t / 0.12);
  vignette(0.3);
});

// 6. ШІ-ядро ставить питання
let g6;
scene(5.2, () => { g6 = mkGame(3, 'carpenter', 'f', [31, 12]); g6._plan = null; }, (t, T) => {
  step(g6, [{ right: true, done: (p) => p.x > 33.2 }, { done: () => false }]);
  space(T, 0.3);
  drawGame(g6, T, 330);
  topShade();
  caption('ШІ-ЯДРО «ДЕЛЬТА»', 'ПИТАЄ', t, 90, { size: 74 });
  if (t > 0.9) {
    const tt = t - 0.9;
    const y = H - eOut(tt / 0.3) * 820;
    panel(40, y, W - 80, 900, 44, { glow: 40, stroke: '#1f6f9a' });
    pix(sprite('ai_door', Math.floor(T * 3) % 4), 80, y + 60, 8);
    txt('ДВЕРІ · ВІДСІК 4', 240, y + 110, { size: 28, weight: 800, color: COL.cyan, ls: 6 });
    txt('ШІ-ядро «Дельта»', 240, y + 180, { size: 50, font: UNB, weight: 700 });
    const q = wrap('Дрон масою 8 кг має кінетичну енергію 100 Дж. З якою швидкістю він летить?', W - 180, 44);
    q.forEach((l, i) => txt(l, 80, y + 300 + i * 58, { size: 44, weight: 700 }));
    const yy = y + 300 + q.length * 58 + 30;
    const typed = tt < 1.0 ? '' : '5';
    ctx.save(); rrect(80, yy, 560, 120, 26); ctx.fillStyle = '#02030a'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = COL.lo; ctx.stroke(); ctx.restore();
    txt(typed + (Math.floor(T * 2) % 2 && tt < 1.5 ? '|' : ''), 110, yy + 82, { size: 60, weight: 800 });
    txt('м/с', 520, yy + 80, { size: 44, weight: 700, color: COL.muted });
    const ok = tt > 1.6;
    ctx.save(); rrect(680, yy, 320, 120, 26); ctx.fillStyle = ok ? COL.green : COL.cyan; ctx.fill(); ctx.restore();
    txt('OK', 840, yy + 82, { size: 56, font: UNB, weight: 800, color: '#02030a', align: 'center' });
    if (ok) txt('✓ Правильно! v = √(2·Eк/m)', 80, yy + 220, { size: 48, weight: 800, color: COL.green, alpha: eOut(seg(tt, 1.6, 1.9)) });
  }
  flash(0.45 - t / 0.12);
  vignette(0.3);
});

// 7. Космічні бонуси
scene(4.2, null, (t, T) => {
  space(T, 0.8);
  caption('КОСМІЧНІ БОНУСИ', ['НОВІ', 'ЗДІБНОСТІ'], t, 110, { size: 74 });
  const cards = [
    ['battery', 'Батарея', '−20 с від часу', '#f2c94c', 'РІДКІСНИЙ'],
    ['jetpack', 'Джетпак', 'другий стрибок у повітрі', '#ff8a1f', 'ЛЕГЕНДАРНИЙ'],
    ['singularity', 'Сингулярність', '−60 с від часу', COL.vhi, 'МІФІЧНИЙ'],
  ];
  cards.forEach(([ic, name, text, col, tier], i) => {
    const a = eBack(seg(t, 0.4 + i * 0.35, 0.8 + i * 0.35));
    const y = 560 + i * 380;
    ctx.save(); ctx.translate(W / 2, y + 150); ctx.scale(a, a); ctx.translate(-W / 2, -(y + 150));
    panel(80, y, W - 160, 300, 40, { stroke: col, lw: 5, glow: 40, glowCol: col });
    pix(icon(ic), 130, y + 70, 10);
    txt(tier, 340, y + 95, { size: 30, weight: 800, color: col, ls: 6 });
    txt(name, 340, y + 170, { size: 60, font: UNB, weight: 700 });
    txt(text, 340, y + 235, { size: 38, weight: 600, color: COL.muted });
    ctx.restore();
  });
  vignette(0.5);
  flash(0.45 - t / 0.12);
});

// 8. Міфічний портал
let g8;
scene(6.2, () => { g8 = mkGame(3, 'welder', 'f', [14, 4]); g8.p.x = 14.5; g8._plan = null; }, (t, T) => {
  step(g8, [
    { done: () => t > 0.5 },
    { left: true, jumpAt: (p) => p.x < 14.3, hold: 0.4, done: (p, g) => g.p.ground && p.x < 11 && p.y <= 5.01 },
    { left: true, jumpAt: (p) => p.x < 10.3, hold: 0.4, done: (p, g) => g.p.ground && p.x < 7 && p.y <= 5.01 },
    { left: true, jumpAt: (p) => p.x < 6.3, hold: 0.4, done: (p, g) => g.p.ground && p.x < 4.2 && p.y <= 4.01 },
    { left: true, done: (p) => p.x < 3.1 },
    { done: () => false },
  ]);
  space(T, 0.3);
  drawGame(g8, T);
  topShade();
  if (t < 3.6) caption('ДЛЯ НАЙСМІЛИВІШИХ', ['МІФІЧНИЙ', 'ПОРТАЛ'], t, 90, { size: 74 });
  else {
    const tt = t - 3.6;
    ctx.fillStyle = `rgba(20,5,40,${0.75 * eOut(tt / 0.3)})`; ctx.fillRect(0, 0, W, H);
    glowBg(W / 2, 860, 700, 0.35 * eOut(tt / 0.4), '162,89,255');
    txt('ОДНА СПРОБА', W / 2, 330, { size: 40, weight: 800, color: COL.vhi, align: 'center', ls: 10, alpha: eOut(tt / 0.3) });
    const b = eBack(seg(tt, 0.2, 0.7));
    ctx.save(); ctx.translate(W / 2, 860); ctx.scale(b, b);
    pix(icon('badge_joule'), -200, -200, 25);
    ctx.restore();
    txt('Медаль Джоуля', W / 2, 1210, { size: 80, font: UNB, weight: 800, align: 'center', color: COL.vhi, shadow: 50, glow: 'rgba(162,89,255,.8)', alpha: eOut(seg(tt, 0.6, 1)) });
    txt('|Aтр| = m·g·h − m·v²/2', W / 2, 1330, { size: 54, font: SERIF, italic: true, weight: 400, align: 'center', alpha: eOut(seg(tt, 0.9, 1.3)) });
  }
  flash(0.45 - t / 0.12, '226,200,255');
  vignette(0.35);
});

// 8½. Можна грати боком: поворот телефона
const DOCK_PLAN = () => [
  { right: true, jumpAt: (p) => p.x > 5.3, hold: 0.25, done: (p, g) => g.p.ground && p.x > 7.5 && p.y <= 9.01 },
  { right: true, jumpAt: (p) => p.x > 9.2, hold: 0.3, done: (p, g) => g.p.ground && p.x > 12.3 && p.y <= 7.01 },
  { right: true, jumpAt: (p) => p.x > 15.3, hold: 0.35, done: (p, g) => g.p.ground && p.x > 18.2 && p.y <= 5.01 },
  { right: true, done: (p, g) => p.x > 26.6 && g.p.ground },
  { done: () => false },
];
const PH_L = 900, PH_S = 440; // екран телефона: довга й коротка сторони
let gPort, gLand;
function phoneFrame(w, h, glow) {
  ctx.save();
  ctx.shadowColor = `rgba(56,214,255,${0.5 * glow})`; ctx.shadowBlur = 60;
  rrect(-w / 2 - 22, -h / 2 - 22, w + 44, h + 44, 56); ctx.fillStyle = '#0a1024'; ctx.fill();
  ctx.restore();
  rrect(-w / 2 - 22, -h / 2 - 22, w + 44, h + 44, 56); ctx.lineWidth = 5; ctx.strokeStyle = '#2b4a8a'; ctx.stroke();
}
function phoneScreen(g, w, h, T, pad) {
  ctx.save(); rrect(-w / 2, -h / 2, w, h, 34); ctx.clip();
  ctx.fillStyle = '#02030a'; ctx.fillRect(-w / 2, -h / 2, w, h);
  g.draw(T * 1000);
  ctx.drawImage(g.cv, -w / 2, -h / 2, w, h);
  if (pad) {
    ctx.globalAlpha = 0.8;
    for (const [x, col, r] of [[-w / 2 + 70, COL.cyan, 34], [-w / 2 + 160, COL.cyan, 34], [w / 2 - 70, COL.amber, 40]]) {
      ctx.beginPath(); ctx.arc(x, h / 2 - 66, r, 0, 7); ctx.fillStyle = 'rgba(10,18,40,.45)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = col; ctx.stroke();
    }
  }
  ctx.restore();
}
scene(4.4, () => {
  gPort = mkGame(0, 'radio', 'f', [2, 10]); gPort.resize(PH_S, PH_L); gPort.snapCam(); gPort._plan = null;
  gLand = mkGame(0, 'radio', 'f', [2, 10]); gLand.resize(PH_L, PH_S); gLand.snapCam(); gLand._plan = null;
}, (t, T) => {
  step(gPort, DOCK_PLAN()); step(gLand, DOCK_PLAN());
  space(T, 0.5);
  const r = eInOut(seg(t, 1.0, 1.7)); // 0 — вертикально, 1 — боком
  const cy = 940;
  glowBg(W / 2, cy, 700, 0.18 + 0.12 * r);
  ctx.save(); ctx.translate(W / 2, cy); ctx.rotate(r * Math.PI / 2);
  // до повороту — вертикальний телефон; після — альбомний (картинку малюємо вже «рівно»)
  if (r < 1) { phoneFrame(PH_S, PH_L, r); phoneScreen(gPort, PH_S, PH_L, T, false); }
  ctx.restore();
  if (r >= 1) {
    ctx.save(); ctx.translate(W / 2, cy);
    const s = 0.96 + 0.04 * eBack(seg(t, 1.7, 2.1));
    ctx.scale(s, s);
    phoneFrame(PH_L, PH_S, 1); phoneScreen(gLand, PH_L, PH_S, T, true);
    ctx.restore();
  }
  // стрілка повороту
  const ra = seg(t, 0.4, 0.8) * (1 - seg(t, 1.6, 1.9));
  if (ra > 0) {
    ctx.save(); ctx.globalAlpha = ra; ctx.strokeStyle = COL.amber; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(W / 2, cy, 560, -Math.PI * 0.35, -Math.PI * 0.12); ctx.stroke();
    const ax = W / 2 + 560 * Math.cos(-Math.PI * 0.12), ay = cy + 560 * Math.sin(-Math.PI * 0.12);
    ctx.fillStyle = COL.amber; ctx.beginPath(); ctx.moveTo(ax + 26, ay - 10); ctx.lineTo(ax - 22, ay - 20); ctx.lineTo(ax - 4, ay + 26); ctx.fill();
    ctx.restore();
  }
  topShade();
  if (t < 1.9) caption('ПІДКАЗКА', ['ПОВЕРНИ', 'ТЕЛЕФОН'], t, 90, { size: 80 });
  else caption('МОЖНА ГРАТИ БОКОМ', ['УСЕ БІЛЬШЕ', 'Й ЗРУЧНІШЕ'], t - 1.9, 90, { size: 70 });
  const c = eOut(seg(t, 2.3, 2.7));
  txt('кнопки по краях, гра на весь екран', W / 2, 1380, { size: 38, weight: 700, color: COL.muted, align: 'center', alpha: c });
  flash(0.45 - t / 0.12);
  vignette(0.35);
});

// 9. Фінал
const confetti = Array.from({ length: 120 }, () => ({ x: Math.random() * W, y: -Math.random() * H * 0.6, vx: (Math.random() - 0.5) * 120, vy: 300 + Math.random() * 500, r: Math.random() * 6, s: 10 + Math.random() * 18, c: ['#38d6ff', '#b8f3ff', '#a259ff', '#ffb238', '#fff'][Math.floor(Math.random() * 5)] }));
scene(5.4, null, (t, T) => {
  space(T, 0.6);
  for (const p of confetti) {
    const y = p.y + p.vy * t, x = p.x + p.vx * t;
    if (y > H + 40) continue;
    ctx.save(); ctx.translate(x, y); ctx.rotate(p.r + t * 4); ctx.fillStyle = p.c; ctx.globalAlpha = 0.85; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
  }
  pix(icon('rocket'), W / 2 - 120, 260 - eOut(t / 0.8) * 40, 15);
  const a = eBack(seg(t, 0.1, 0.5));
  ctx.save(); ctx.translate(W / 2, 760); ctx.scale(a, a); ctx.translate(-W / 2, -760);
  txt('РІВЕНЬ III', W / 2, 720, { size: 96, font: UNB, weight: 800, align: 'center', shadow: 40 });
  txt('ЕНЕРГІЯ', W / 2, 840, { size: 110, font: UNB, weight: 800, align: 'center', color: COL.hi, shadow: 50 });
  ctx.restore();
  const b = eBack(seg(t, 0.6, 1.0));
  ctx.save(); ctx.translate(W / 2, 1010); ctx.scale(b, b); ctx.translate(-W / 2, -1010);
  panel(70, 940, W - 140, 150, 40, { stroke: COL.cyan, lw: 5, glow: 50 });
  txt('phys-kpkb.github.io/gra', W / 2, 1038, { size: 60, font: UNB, weight: 700, align: 'center', color: COL.hi });
  ctx.restore();
  const c = eOut(seg(t, 1.1, 1.5));
  txt('Обери себе в профілі:', W / 2, 1200, { size: 42, weight: 700, align: 'center', alpha: c });
  txt('+3 бали в рейтинг', W / 2, 1290, { size: 64, font: UNB, weight: 800, align: 'center', color: COL.green, alpha: c, shadow: 30, glow: 'rgba(92,255,157,.6)' });
  txt('за перше проходження рівня', W / 2, 1360, { size: 42, weight: 700, align: 'center', alpha: c });
  const ca = eOut(seg(t, 1.8, 2.2));
  const fl = Math.sin(T * 2) * 14;
  pix(sprite('cat_space', Math.floor(T * 1.2)), W / 2 - 8 * 16, 1480 + fl + (1 - ca) * 80, 16, { alpha: ca });
  if (t > 2.4) txt('Ньютон уже на орбіті', W / 2, 1800, { size: 36, weight: 700, color: COL.muted, align: 'center', alpha: eOut(seg(t, 2.4, 2.8)) });
  vignette(0.45);
  flash(0.6 - t / 0.25);
  ctx.fillStyle = `rgba(0,0,0,${seg(t, 5.0, 5.4)})`; ctx.fillRect(0, 0, W, H);
});

export const DURATION = scenes.reduce((a, s) => a + s.dur, 0);
export const CUTS = scenes.reduce((acc, s) => { acc.push((acc[acc.length - 1] || 0) + s.dur); return acc; }, []);

let curScene = -1;
export function renderFrame(i) {
  const T = i / FPS;
  let acc = 0, si = 0;
  while (si < scenes.length - 1 && T >= acc + scenes[si].dur) { acc += scenes[si].dur; si++; }
  const sc = scenes[si];
  if (si !== curScene) { curScene = si; sc.init && sc.init(); }
  ctx.save();
  sc.draw(T - acc, T);
  ctx.restore();
}

// ---------- саундтрек (офлайн): синтвейв, ре мінор, 124 BPM ----------
export async function renderAudio() {
  const SR = 44100, dur = DURATION + 0.5;
  const ac = new OfflineAudioContext(2, Math.ceil(SR * dur), SR);
  let ar = 919; const rnd = () => { ar = (ar * 16807) % 2147483647; return (ar - 1) / 2147483646; };
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
  const master = ac.createGain(); master.gain.value = 0.9;
  comp.connect(master); master.connect(ac.destination);
  const rev = ac.createConvolver();
  const len = SR * 3.2, buf = ac.createBuffer(2, len, SR);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / len, 2.2); }
  rev.buffer = buf;
  const wet = ac.createGain(); wet.gain.value = 0.45; rev.connect(wet); wet.connect(comp);
  const bus = ac.createGain(); bus.connect(comp); bus.connect(rev);
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const osc = (type, f, t, d, v, { att = 0.01, f2 = null, lp = null } = {}) => {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let n = o; if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); n = f; }
    n.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.05);
  };
  const noise = (t, d, freq, q, v, type = 'bandpass', f2 = null) => {
    const n = Math.ceil(SR * d), b = ac.createBuffer(1, n, SR), dd = b.getChannelData(0);
    for (let i = 0; i < n; i++) dd[i] = rnd() * 2 - 1;
    const s = ac.createBufferSource(); s.buffer = b;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + d);
    const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t);
  };
  const pad = (n, t, d, v = 0.04) => {
    for (const det of [-9, 8]) {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midi(n); o.detune.value = det;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1600, t + d * 0.6);
      const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.4); g.gain.setValueAtTime(v, t + d - 0.2); g.gain.linearRampToValueAtTime(0, t + d + 0.4);
      o.connect(f); f.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.5);
    }
  };
  const kick = (t, v = 0.9) => osc('sine', 140, t, 0.35, v, { att: 0.002, f2: 38 });
  const snare = (t, v = 0.32) => { noise(t, 0.22, 1600, 0.7, v); osc('triangle', 200, t, 0.1, v * 0.4, { att: 0.002, f2: 110 }); };
  const hat = (t, v = 0.07) => noise(t, 0.05, 9000, 1, v, 'highpass');
  const boom = (t) => { osc('sine', 80, t, 1.8, 0.9, { att: 0.005, f2: 28 }); noise(t, 0.7, 260, 0.6, 0.4, 'lowpass', 70); };
  const whoosh = (t, d = 0.45, v = 0.25) => noise(t, d, 500, 1.2, v, 'bandpass', 6000);
  const laser = (t, v = 0.1) => osc('square', 1800, t, 0.25, v, { att: 0.003, f2: 200, lp: 3000 });
  const blip = (n, t, v = 0.08) => osc('square', midi(n), t, 0.16, v, { att: 0.003, lp: 2600 });
  const boing = (t) => osc('sine', 180, t, 0.6, 0.35, { att: 0.005, f2: 900 });
  const shimmer = (t, v = 0.08) => [587, 740, 880, 1175, 1480].forEach((f, i) => { osc('sine', f, t + i * 0.06, 1.4, v); osc('triangle', f * 1.5, t + i * 0.06 + 0.03, 1, v * 0.3); });

  const B = 60 / 124; // доля
  const ROOT = 50; // ре
  const PROG = [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]];
  const start = CUTS[0], end = CUTS[8];
  const tenseA = CUTS[6], tenseB = CUTS[7];
  pad(ROOT - 12, 0, 3.4, 0.05); pad(ROOT + 3, 0, 3.4, 0.03); pad(ROOT + 7, 0, 3.4, 0.03);
  boom(0.05); boom(0.7); shimmer(1.1, 0.06); boom(1.15);
  for (let bar = 0; start + bar * 4 * B < end; bar++) {
    const t0 = start + bar * 4 * B;
    const ch = PROG[bar % 4].map((x) => ROOT + x);
    pad(ch[0], t0, 4 * B, 0.03); pad(ch[1] + 12, t0, 4 * B, 0.022); pad(ch[2], t0, 4 * B, 0.022);
    for (let b = 0; b < 4; b++) {
      const t = t0 + b * B;
      if (t >= end) break;
      const tense = t >= tenseA && t < tenseB;
      if (tense) { if (b % 2 === 0) { kick(t, 0.6); kick(t + 0.2, 0.4); } continue; }
      kick(t, b === 0 ? 0.95 : 0.75);
      if (b % 2 === 1) snare(t);
      hat(t + B / 2, 0.09); hat(t, 0.035); hat(t + B / 4, 0.03); hat(t + 3 * B / 4, 0.03);
      if (b === 3 && bar % 4 === 3) { snare(t + B / 2, 0.18); snare(t + 3 * B / 4, 0.24); }
      for (let k = 0; k < 2; k++) osc('sawtooth', midi(ch[0] - 24), t + k * B / 2, B / 2 * 0.9, 0.11, { att: 0.005, lp: 380 });
    }
    const arp = [0, 1, 2, 1, 2, 1, 0, 2, 0, 2, 1, 2, 0, 1, 2, 1];
    for (let k = 0; k < 16; k++) {
      const t = t0 + k * B / 4;
      if (t >= end) break;
      if (rnd() < (t >= tenseA && t < tenseB ? 0.3 : 0.8)) blip(ch[arp[k]] + (k % 4 === 3 ? 36 : 24), t, 0.04 + rnd() * 0.02);
    }
  }
  // події
  for (let i = 1; i < 9; i++) { whoosh(CUTS[i - 1] - 0.15, 0.4, 0.2); boom(CUTS[i - 1]); }
  [0.9, 2.1, 3.3].forEach((x) => osc('sine', 300, CUTS[0] + x, 0.2, 0.12, { att: 0.003, f2: 600 }));
  [0.5, 3.0].forEach((x) => boing(CUTS[2] + x));
  laser(CUTS[5] + 0.9); osc('triangle', 1319, CUTS[5] + 2.5, 0.5, 0.12, { att: 0.004 }); osc('triangle', 1760, CUTS[5] + 2.58, 0.6, 0.12, { att: 0.004 });
  [0.4, 0.75, 1.1].forEach((x) => shimmer(CUTS[6] + x, 0.05));
  shimmer(CUTS[8] + 3.6, 0.1); boom(CUTS[8] + 3.6);
  whoosh(CUTS[7] + 1.0, 0.7, 0.3); boing(CUTS[7] + 1.7);
  const F0 = CUTS[8];
  pad(ROOT - 12, F0, DURATION - F0, 0.05); pad(ROOT + 3, F0, DURATION - F0, 0.035); pad(ROOT + 7, F0, DURATION - F0, 0.035); pad(ROOT + 12, F0, DURATION - F0, 0.025);
  boom(F0); shimmer(F0 + 0.1, 0.1);
  const rendered = await ac.startRendering();
  return wavBlob(rendered);
}

function wavBlob(ab) {
  const ch = ab.numberOfChannels, len = ab.length, sr = ab.sampleRate;
  const buf = new ArrayBuffer(44 + len * ch * 2), v = new DataView(buf);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); v.setUint32(4, 36 + len * ch * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, sr, true);
  v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, len * ch * 2, true);
  const data = []; for (let c = 0; c < ch; c++) data.push(ab.getChannelData(c));
  let o = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { const s = Math.max(-1, Math.min(1, data[c][i])); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
  return new Blob([buf], { type: 'audio/wav' });
}

window.trailer = { DURATION, FPS, CUTS, renderFrame, renderAudio };

// перегляд у браузері
const play = document.getElementById('play');
if (play) play.onclick = () => {
  let i = 0; const t0 = performance.now();
  const tick = () => { i = Math.floor((performance.now() - t0) / 1000 * FPS); if (i < DURATION * FPS) { renderFrame(i); requestAnimationFrame(tick); } };
  tick();
};
renderFrame(0);
