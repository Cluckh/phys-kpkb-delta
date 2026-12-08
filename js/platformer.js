// Рушій рівня III: 2D-платформер на космічній станції.
// Той самий інтерфейс, що й у Game (game.js), тож двері, підказки, бонуси
// й міфічні двері обробляє той самий код у app.js.
//
// Карта: '#' корпус, '.' повітря, '-' решітка (стрибай знизу, стій зверху),
// 'S' гравітаційний батут, '^' плазма (обпікає), '~' охолоджувач (обпікає).
// 1 клітинка = 1 м. Герой: 60 кг.
import { T, SPR, sprite, heroSprite, makeCanvas, hh } from './art.js';
import { S } from './art-space.js';
import { sfx } from './audio.js';

const G = 38;            // клітинок/с² (гра «прискорена», див. energy())
const RUN = 6.2;         // клітинок/с
const JUMP_V = 16.5;     // ≈ 3,6 клітинки вгору
const SPRING_V = 24.5;   // ≈ 7,9 клітинки вгору
const MAX_FALL = 22;
const HB_W = 0.62, HB_H = 1.4; // хітбокс героя
const MASS = 60;
const FPS = { hatch: 1.5, ffield: 8, airlock: 4, ai_door: 3, core: 3, portal: 6, terminal: 1.5, holo: 6, robot: 1.4, battery_big: 1, screen: 5, cat_space: 0.8 };
const LIGHTS = {
  cyan: { c: '56,214,255', r: 3.2, a: 0.26 },
  amber: { c: '255,178,56', r: 3, a: 0.26 },
  red: { c: '255,74,94', r: 2.6, a: 0.22 },
  violet: { c: '162,89,255', r: 3.6, a: 0.34 },
  green: { c: '92,255,157', r: 2.6, a: 0.2 },
};

const solidCh = (k) => k === '#' || k === 'S';
const hazardCh = (k) => k === '^' || k === '~';

export class Platformer {
  constructor(canvas, hooks) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.hooks = hooks;
    this.k = 4;
    this.viewW = 320; this.viewH = 200;
    this.pix = makeCanvas(this.viewW, this.viewH);
    this.pg = this.pix.getContext('2d');
    this.running = false;
    this.locked = false;
    this.speedMul = 1;
    this.doubleJump = false;
    this.keys = { left: false, right: false, jump: false, act: false, down: false };
    this.t0 = performance.now();
    this.p = { x: 2, y: 10, vx: 0, vy: 0, ground: null, coyote: 0, buf: 0, air: 0, face: 1, walk: 0, inv: 0, jumps: 0 };
    this.cam = { x: 0, y: 0 };
    this.stars = this.makeStars();
    this.loop = this.loop.bind(this);

    this.onKey = (e) => this.key(e);
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKey);
    this.onTap = (e) => this.tap(e);
    canvas.addEventListener('pointerdown', this.onTap);
    this.buildPad();
  }

  // ---------- керування ----------
  key(e) {
    if (!this.running) return;
    const down = e.type === 'keydown';
    const k = e.key.toLowerCase();
    const map = { arrowleft: 'left', a: 'left', 'ф': 'left', arrowright: 'right', d: 'right', 'в': 'right',
      arrowup: 'jump', w: 'jump', 'ц': 'jump', ' ': 'jump', arrowdown: 'down', s: 'down', 'і': 'down', 'ы': 'down',
      e: 'act', 'у': 'act', enter: 'act' };
    const a = map[k];
    if (!a) return;
    if (this.locked) { if (!down) this.keys[a] = false; return; }
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
    e.preventDefault();
    if (down && !e.repeat) {
      if (a === 'jump') this.p.buf = 0.14;
      if (a === 'act') this.action();
    }
    this.keys[a] = down;
  }

  buildPad() {
    const pad = document.createElement('div');
    pad.className = 'pad';
    pad.hidden = true;
    pad.innerHTML = `
      <div class="pad-l">
        <button class="pad-b" data-k="left" aria-label="Ліворуч"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button class="pad-b" data-k="right" aria-label="Праворуч"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
      <div class="pad-r">
        <button class="pad-b act" data-k="act" aria-label="Дія"><span>Дія</span></button>
        <button class="pad-b jump" data-k="jump" aria-label="Стрибок"><svg viewBox="0 0 24 24"><path d="M5 15l7-7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </div>
      <div class="pad-keys">← → або A D · стрибок: пробіл / ↑ · дія: E</div>`;
    pad.querySelectorAll('.pad-b').forEach((b) => {
      const k = b.dataset.k;
      const on = (e) => {
        e.preventDefault();
        if (this.locked) return;
        try { b.setPointerCapture(e.pointerId); } catch (err) { /* старі браузери */ }
        b.classList.add('on');
        this.keys[k] = true;
        if (k === 'jump') this.p.buf = 0.14;
        if (k === 'act') this.action();
      };
      const off = (e) => { e.preventDefault(); b.classList.remove('on'); this.keys[k] = false; };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointercancel', off);
      b.addEventListener('lostpointercapture', off);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    this.pad = pad;
    this.actLabel = pad.querySelector('.act span');
    this.actBtn = pad.querySelector('.act');
  }

  attachPad(parent) { if (this.pad.parentNode !== parent) parent.appendChild(this.pad); }

  tap(e) {
    if (!this.running || this.locked || !this.room) return;
    e.preventDefault();
    const rect = this.cv.getBoundingClientRect();
    const wx = (e.clientX - rect.left) / rect.width * this.viewW + this.cam.x;
    const wy = (e.clientY - rect.top) / rect.height * this.viewH + this.cam.y;
    const hit = this.objs.filter((o) => this.interactive(o)).find((o) => {
      const b = this.box(o);
      return wx >= b.x - 3 && wx < b.x + b.w + 3 && wy >= b.y - 3 && wy < b.y + b.h + 3;
    });
    if (!hit) return;
    const b = this.box(hit);
    const d = Math.hypot((b.x + b.w / 2) / T - this.p.x, (b.y + b.h / 2) / T - (this.p.y - 0.7));
    if (d > 2.6 + b.w / T / 2) { this.hooks.toast?.('Підійди ближче'); return; }
    this.use(hit);
  }

  action() {
    if (this.locked || this.entering) return;
    if (this.near) this.use(this.near);
  }

  use(o) {
    if (o.kind === 'door' && o.open) { this.walkIntoDoor(); return; }
    this.keys.left = this.keys.right = false;
    this.p.vx = 0;
    sfx('tap');
    this.hooks.interact(o);
  }

  setHero(cls, gender) { this.hero = { cls, gender }; }
  setSpeed(mult) { this.speedMul = mult > 1 ? 1.45 : 1; }
  setDoubleJump(on) { this.doubleJump = !!on; }

  // ---------- кімната ----------
  loadRoom(room, objs, entry) {
    this.room = room;
    this.map = room.map;
    this.rows = this.map.length;
    this.cols = this.map[0].length;
    this.objs = objs.map((o) => {
      const big = o.kind === 'door' || o.kind === 'mythic';
      return { w: 1, scale: big ? 2 : 1, ...o };
    });
    this.lifts = (room.lifts || []).map((l) => ({ ...l, cx: l.x, cy: l.y, px: l.x, py: l.y }));
    const p = this.p;
    p.x = entry[0] + 0.5; p.y = entry[1] + 1; p.vx = 0; p.vy = 0;
    p.ground = 'solid'; p.coyote = 0; p.buf = 0; p.face = 1; p.inv = 0; p.jumps = 0;
    this.safe = { x: p.x, y: p.y };
    this.entering = null;
    this.near = null;
    this.springT = {};
    this.time = 0;
    // «нуль» висоти для енергії: найнижча підлога кімнати
    let floor = 0;
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) if (!solidCh(this.map[y][x]) && y + 1 > floor) floor = y + 1;
    this.floorY = floor;
    this.eMax = MASS * 10 * (floor - 1) + 1;
    this.buildStatic();
    this.snapCam();
  }

  ch(x, y) {
    if (x < 0 || x >= this.cols) return '#';
    if (y < 0) return '#';
    if (y >= this.rows) return '.';
    return this.map[y][x];
  }

  buildStatic() {
    const W = this.cols * T, H = this.rows * T;
    const c = makeCanvas(W, H);
    const g = c.getContext('2d');
    const r = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const k = this.map[y][x], ox = x * T, oy = y * T;
        if (solidCh(k)) {
          const top = !solidCh(this.ch(x, y - 1)) && y > 0;
          r(S.hullLo, ox, oy, T, T);
          r(S.hull, ox + 1, oy + 1, T - 2, T - 2);
          if (hh(x, y, 3) < 0.5) r(S.hullDk, ox + 1, oy + 8, T - 2, 1);
          r(S.hullDk, ox, oy + T - 1, T, 1); r(S.hullDk, ox + T - 1, oy, 1, T);
          r(S.steelLo, ox + 2, oy + 2, 1, 1); r(S.steelLo, ox + T - 3, oy + 2, 1, 1);
          if (top) {
            r(S.steel, ox, oy, T, 2); r(S.steelHi, ox, oy, T, 1);
            if (hh(x, y, 5) < 0.25) r(S.amber, ox + 6, oy + 2, 4, 1);
          }
          if (k === 'S') {
            r(S.ink, ox + 1, oy + 3, T - 2, T - 4);
            r(S.cyanDk, ox + 2, oy + 4, T - 4, T - 6);
            for (let i = 0; i < 3; i++) r(S.cyan, ox + 4, oy + 6 + i * 3, T - 8, 1);
            r(S.cyanHi, ox + 1, oy, T - 2, 2);
          }
        } else {
          // задня стіна станції: панелі, крізь які видно космос
          const panel = hh(x >> 1, y >> 1, 9);
          if (panel < 0.78) {
            r('rgba(18,26,48,.86)', ox, oy, T, T);
            if (x % 2 === 0) r('rgba(8,12,26,.9)', ox, oy, 1, T);
            if (y % 2 === 0) r('rgba(8,12,26,.9)', ox, oy, T, 1);
            if (hh(x, y, 2) < 0.06) r(S.cyanLo, ox + 6, oy + 7, 3, 1);
          } else {
            // ілюмінатор — космос прозорий
            r('rgba(60,90,150,.35)', ox, oy, T, 1);
          }
          if (k === '-') {
            r(S.steelLo, ox, oy, T, 3); r(S.steel, ox, oy, T, 1);
            for (let i = 1; i < T; i += 3) r(S.hullDk, ox + i, oy + 1, 1, 2);
          }
          if (k === '^') {
            r(S.hullDk, ox, oy + T - 3, T, 3);
            for (let i = 0; i < 4; i++) { r(S.redLo, ox + i * 4 + 1, oy + 8, 2, 5); r(S.red, ox + i * 4 + 1, oy + 9, 2, 2); r('#ffd0d6', ox + i * 4 + 1, oy + 8, 2, 1); }
          }
        }
      }
    }
    this.staticLayer = c;
  }

  makeStars() {
    const c = makeCanvas(256, 256);
    const g = c.getContext('2d');
    g.fillStyle = '#03050d'; g.fillRect(0, 0, 256, 256);
    // туманність
    const gr = g.createRadialGradient(170, 90, 0, 170, 90, 120);
    gr.addColorStop(0, 'rgba(60,40,140,.35)'); gr.addColorStop(1, 'rgba(60,40,140,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const gr2 = g.createRadialGradient(60, 200, 0, 60, 200, 90);
    gr2.addColorStop(0, 'rgba(20,90,160,.3)'); gr2.addColorStop(1, 'rgba(20,90,160,0)');
    g.fillStyle = gr2; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 170; i++) {
      const x = Math.floor(hh(i, 1, 7) * 256), y = Math.floor(hh(i, 2, 7) * 256), b = hh(i, 3, 7);
      g.fillStyle = b > 0.9 ? '#ffffff' : b > 0.6 ? '#9fb6e8' : '#4a5a88';
      g.fillRect(x, y, 1, 1);
      if (b > 0.97) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
    }
    return c;
  }

  // ---------- геометрія ----------
  spriteName(o) {
    if (o.kind === 'door') return o.sprite + (o.open ? '_open' : '');
    if (o.kind === 'mythic') return o.state === 'won' ? 'portal_open' : o.state === 'lost' ? 'portal_broken' : 'portal';
    if (o.kind === 'fresco') return o.restored ? 'poster_on' : 'poster';
    if (o.kind === 'crack') return o.broken ? 'panel_open' : 'panel_crack';
    if (o.kind === 'cat') return 'cat_space';
    return o.sprite;
  }

  box(o) {
    const def = SPR[this.spriteName(o)];
    const s = o.scale || 1;
    const w = def.w * s, h = def.h * s;
    return { x: o.x * T + (o.w * T - w) / 2, y: (o.y + 1) * T - h, w, h };
  }

  interactive(o) {
    if (o.hidden) return false;
    if (o.kind === 'decor') return !o.wall;
    return ['door', 'mythic', 'hint', 'cat', 'fresco', 'crack'].includes(o.kind);
  }

  solidAt(x, y) { return solidCh(this.ch(Math.floor(x), Math.floor(y))); }

  // ---------- фізика ----------
  update(dt) {
    this.time += dt;
    // ліфти рухаються завжди (навіть коли герой читає підказку — так красивіше)
    for (const l of this.lifts) {
      const s = (1 - Math.cos((2 * Math.PI * this.time) / l.period)) / 2;
      l.px = l.cx; l.py = l.cy;
      l.cx = l.x + (l.dx || 0) * s;
      l.cy = l.y + (l.dy || 0) * s;
    }
    if (this.locked) { this.keys.left = this.keys.right = this.keys.jump = false; return; }
    const p = this.p;
    if (this.entering) {
      this.entering.t += dt;
      if (this.entering.t > 0.55 && !this.entering.done) { this.entering.done = true; this.hooks.exit(); }
      return;
    }
    // їдемо разом з ліфтом
    if (p.ground && p.ground.lift) {
      const l = p.ground.lift;
      p.x += l.cx - l.px;
      p.y = l.cy;
    }
    // горизонталь
    const dir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    const target = dir * RUN * this.speedMul;
    const acc = p.ground ? 70 : 60;
    if (p.vx < target) p.vx = Math.min(target, p.vx + acc * dt);
    else if (p.vx > target) p.vx = Math.max(target, p.vx - acc * dt);
    if (dir) p.face = dir;

    // стрибок
    p.buf = Math.max(0, p.buf - dt);
    p.coyote = p.ground ? 0.1 : Math.max(0, p.coyote - dt);
    if (p.buf > 0) {
      if (p.ground || p.coyote > 0) {
        p.vy = -JUMP_V * (this.speedMul > 1 ? 1.05 : 1); p.ground = null; p.coyote = 0; p.buf = 0; p.jumps = 1; p.cut = true;
        sfx('tap');
      } else if (this.doubleJump && p.jumps < 2) {
        p.vy = -JUMP_V * 0.92; p.buf = 0; p.jumps = 2; p.cut = true;
        sfx('key');
        this.puff = { x: p.x, y: p.y, t: 0 };
      }
    }
    if (p.cut && !this.keys.jump && p.vy < -7) p.vy = -7; // відпустив — нижчий стрибок
    if (p.vy >= 0) p.cut = false;
    p.vy = Math.min(MAX_FALL, p.vy + G * dt);

    const steps = Math.ceil(Math.max(Math.abs(p.vx), Math.abs(p.vy)) * dt / 0.2) || 1;
    const h = dt / steps;
    const wasGround = p.ground;
    p.ground = null;
    for (let i = 0; i < steps; i++) { this.moveX(p.vx * h); this.moveY(p.vy * h); }
    if (!p.ground && wasGround && p.vy >= 0) p.coyote = 0.1;

    // анімація кроку
    if (p.ground && Math.abs(p.vx) > 0.5) {
      const before = Math.floor(p.walk);
      p.walk += Math.abs(p.vx) * dt * 1.3;
      if (Math.floor(p.walk) !== before && Math.floor(p.walk) % 2 === 0) sfx('step');
    }

    // небезпеки
    p.inv = Math.max(0, p.inv - dt);
    if (p.y > this.rows + 2) this.hurt();
    else if (p.inv <= 0 && this.touchHazard()) this.hurt();
    if (p.ground === 'solid' && !this.nearHazard()) this.safe = { x: p.x, y: p.y };

    // що поруч
    this.near = this.findNear();
    if (this.actBtn) {
      const label = this.near ? this.actionLabel(this.near) : 'Дія';
      if (this.actLabel.textContent !== label) this.actLabel.textContent = label;
      this.actBtn.classList.toggle('ready', !!this.near);
    }
    if (this.puff) { this.puff.t += dt; if (this.puff.t > 0.4) this.puff = null; }
    for (const k in this.springT) { this.springT[k] -= dt; if (this.springT[k] <= 0) delete this.springT[k]; }
    this.updateCam(dt);
  }

  moveX(dx) {
    const p = this.p;
    p.x += dx;
    const top = p.y - HB_H + 0.02, bot = p.y - 0.02;
    if (dx > 0) {
      const ex = p.x + HB_W / 2;
      for (let y = Math.floor(top); y <= Math.floor(bot); y++) {
        if (solidCh(this.ch(Math.floor(ex), y))) { p.x = Math.floor(ex) - HB_W / 2 - 0.001; p.vx = 0; break; }
      }
    } else if (dx < 0) {
      const ex = p.x - HB_W / 2;
      for (let y = Math.floor(top); y <= Math.floor(bot); y++) {
        if (solidCh(this.ch(Math.floor(ex), y))) { p.x = Math.floor(ex) + 1 + HB_W / 2 + 0.001; p.vx = 0; break; }
      }
    }
  }

  moveY(dy) {
    const p = this.p;
    const prevY = p.y;
    p.y += dy;
    const l = p.x - HB_W / 2 + 0.02, rgt = p.x + HB_W / 2 - 0.02;
    if (dy > 0) {
      const ty = Math.floor(p.y);
      // підлога, решітки й батути
      if (ty >= 0 && ty < this.rows && ty >= Math.floor(prevY - 0.001)) {
        for (let x = Math.floor(l); x <= Math.floor(rgt); x++) {
          const k = this.ch(x, ty);
          const oneWay = k === '-' && prevY <= ty + 0.01;
          if (solidCh(k) || oneWay) {
            p.y = ty;
            if (k === 'S') { p.vy = -SPRING_V; p.jumps = 1; p.cut = false; this.springT[x + ',' + ty] = 0.25; sfx('open'); return; }
            p.vy = 0; p.ground = 'solid'; p.jumps = 0;
            return;
          }
        }
      }
      // ліфти
      for (const lf of this.lifts) {
        if (prevY <= lf.cy + 0.05 && p.y >= lf.cy && rgt > lf.cx && l < lf.cx + lf.w) {
          p.y = lf.cy; p.vy = 0; p.ground = { lift: lf }; p.jumps = 0;
          return;
        }
      }
    } else if (dy < 0) {
      const ty = Math.floor(p.y - HB_H);
      for (let x = Math.floor(l); x <= Math.floor(rgt); x++) {
        if (solidCh(this.ch(x, ty))) { p.y = ty + 1 + HB_H; p.vy = 0; return; }
      }
    }
  }

  touchHazard() {
    const p = this.p;
    const l = p.x - HB_W / 2 + 0.08, rgt = p.x + HB_W / 2 - 0.08;
    const top = p.y - HB_H, bot = p.y - 0.05;
    for (let y = Math.floor(top); y <= Math.floor(bot); y++) {
      for (let x = Math.floor(l); x <= Math.floor(rgt); x++) {
        const k = this.ch(x, y);
        if (hazardCh(k) && bot > y + 0.45) return true;
      }
    }
    return false;
  }

  nearHazard() {
    const x = Math.floor(this.p.x), y = Math.floor(this.p.y - 0.5);
    for (let dx = -1; dx <= 1; dx++) if (hazardCh(this.ch(x + dx, y))) return true;
    return false;
  }

  hurt() {
    const p = this.p;
    p.x = this.safe.x; p.y = this.safe.y; p.vx = 0; p.vy = 0; p.inv = 1.2; p.ground = 'solid';
    sfx('wrong');
    this.flash = 0.35;
    this.hooks.hurt?.();
  }

  findNear() {
    const p = this.p;
    const px0 = (p.x - HB_W / 2) * T - 5, px1 = (p.x + HB_W / 2) * T + 5;
    const py0 = (p.y - HB_H) * T - 4, py1 = p.y * T + 2;
    let best = null, bd = 1e9;
    for (const o of this.objs) {
      if (!this.interactive(o)) continue;
      const b = this.box(o);
      if (b.x > px1 || b.x + b.w < px0 || b.y > py1 || b.y + b.h < py0) continue;
      const pr = o.kind === 'door' || o.kind === 'mythic' ? 0 : o.kind === 'hint' ? 1 : 2;
      const d = pr * 100 + Math.abs(b.x + b.w / 2 - p.x * T);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  actionLabel(o) {
    if (o.kind === 'door') return o.open ? 'Увійти' : 'Двері';
    if (o.kind === 'mythic') return 'Портал';
    if (o.kind === 'hint') return 'Читати';
    if (o.kind === 'cat') return 'Погладити';
    return 'Оглянути';
  }

  walkIntoDoor() {
    if (this.entering) return;
    this.keys.left = this.keys.right = false;
    this.p.vx = 0;
    this.entering = { t: 0 };
    sfx('open');
  }

  // ---------- камера й екран ----------
  snapCam() { this.updateCam(1, true); }
  updateCam(dt, snap) {
    const W = this.cols * T, H = this.rows * T;
    let tx = this.p.x * T - this.viewW / 2;
    // insetT/insetB — смуги, закриті панеллю зверху й кнопками знизу (альбомний режим):
    // камера тримає героя й підлогу у вільній частині екрана
    const iT = this.insetT || 0, iB = this.insetB || 0, freeH = this.viewH - iT - iB;
    let ty = (this.p.y - 1.2) * T - iT - freeH * 0.55;
    tx = W <= this.viewW ? (W - this.viewW) / 2 : Math.max(0, Math.min(W - this.viewW, tx));
    ty = H <= freeH ? (H - freeH) / 2 - iT : Math.max(-iT, Math.min(H - this.viewH + iB, ty));
    if (snap) { this.cam.x = tx; this.cam.y = ty; return; }
    const a = Math.min(1, dt * 7);
    this.cam.x += (tx - this.cam.x) * a;
    this.cam.y += (ty - this.cam.y) * a;
  }

  resize(cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const W = Math.max(64, Math.round(cssW * dpr)), H = Math.max(64, Math.round(cssH * dpr));
    // у вузькому альбомному вікні (телефон боком) наближаємо: видно ~9 клітинок у висоту
    const rows = cssW > cssH * 1.25 && cssH < 560 ? 9 : 12.5;
    const k = Math.max(1, Math.round(Math.min(W, H) / (rows * T)));
    this.k = k;
    this.cv.width = W; this.cv.height = H;
    this.cv.style.width = cssW + 'px';
    this.cv.style.height = cssH + 'px';
    this.viewW = Math.ceil(W / k); this.viewH = Math.ceil(H / k);
    const land = rows === 9;
    this.insetT = land ? Math.ceil((46 * dpr) / k) : 0;   // меню й таймер
    this.insetB = land ? Math.ceil((92 * dpr) / k) : 0;   // кнопки руху й стрибка
    this.pix = makeCanvas(this.viewW, this.viewH);
    this.pg = this.pix.getContext('2d');
    if (this.room) this.snapCam();
  }

  // енергія героя: Eп = m·g·h, Eк = m·v²/2. Гра «прискорена» (G ≠ 10),
  // тож швидкість перераховуємо, щоб сума зберігалась, як у справжньому падінні.
  energy() {
    const p = this.p;
    const h = Math.max(0, this.floorY - p.y);
    const v = Math.hypot(p.vx, p.vy) * Math.sqrt(10 / G);
    return { h, v, Ep: MASS * 10 * h, Ek: (MASS * v * v) / 2 };
  }

  draw(now) {
    const t = (now - this.t0) / 1000;
    const g = this.pg, cx = Math.round(this.cam.x), cy = Math.round(this.cam.y);
    g.imageSmoothingEnabled = false;
    // космос із паралаксом
    const sx = ((-cx * 0.25) % 256 + 256) % 256 - 256, sy = ((-cy * 0.25) % 256 + 256) % 256 - 256;
    for (let x = sx; x < this.viewW; x += 256) for (let y = sy; y < this.viewH; y += 256) g.drawImage(this.stars, x, y);
    g.save();
    g.translate(-cx, -cy);
    g.drawImage(this.staticLayer, 0, 0);

    // охолоджувач (анімований)
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) {
      if (this.map[y][x] !== '~') continue;
      const ox = x * T, oy = y * T;
      g.fillStyle = 'rgba(56,214,255,.55)'; g.fillRect(ox, oy + 6, T, T - 6);
      g.fillStyle = S.cyanHi;
      const w = Math.floor((Math.sin(t * 4 + x) + 1) * 2);
      g.fillRect(ox, oy + 5 + w % 2, T, 1);
    }

    // предмети: спершу на стінах, потім на підлозі
    const list = this.objs.filter((o) => !o.hidden).sort((a, b) => (a.wall ? 0 : 1) - (b.wall ? 0 : 1));
    for (const o of list) {
      const name = this.spriteName(o);
      const def = SPR[name];
      if (!def) continue;
      const fps = FPS[name] || FPS[name.replace(/_open|_broken/, '')] || 0;
      const f = def.frames ? Math.floor(t * fps + (o.x * 7 + o.y * 3)) % def.frames : 0;
      const b = this.box(o);
      const img = sprite(name, f);
      if ((o.scale || 1) !== 1) g.drawImage(img, Math.round(b.x), Math.round(b.y), b.w, b.h);
      else g.drawImage(img, Math.round(b.x), Math.round(b.y));
    }
    // іскорки на непрочитаних підказках
    for (const o of this.objs) {
      if (o.hidden) continue;
      const fresh = (o.kind === 'hint' && !o.read) || (o.kind === 'crack' && o.glint && !o.broken) || (o.kind === 'fresco' && o.glint && !o.restored);
      if (!fresh) continue;
      const ph = (t * 0.9 + (o.x * 0.37 + o.y * 0.61)) % 2.2;
      if (ph < 0.6) {
        const b = this.box(o);
        g.drawImage(sprite('sparkle', Math.min(2, Math.floor(ph / 0.2))), Math.round(b.x + b.w - 5), Math.round(b.y + 1));
      }
    }

    // ліфти
    for (const l of this.lifts) {
      const x = Math.round(l.cx * T), y = Math.round(l.cy * T), w = l.w * T;
      g.fillStyle = S.hullDk; g.fillRect(x, y, w, 5);
      g.fillStyle = S.steel; g.fillRect(x, y, w, 2);
      g.fillStyle = S.steelHi; g.fillRect(x, y, w, 1);
      g.fillStyle = Math.floor(t * 4) % 2 ? S.cyan : S.cyanLo;
      g.fillRect(x + 2, y + 3, 2, 1); g.fillRect(x + w - 4, y + 3, 2, 1);
      // реактивні струмені
      g.fillStyle = 'rgba(56,214,255,.5)';
      g.fillRect(x + 4, y + 5, 2, 2 + Math.floor(t * 12) % 3); g.fillRect(x + w - 6, y + 5, 2, 2 + Math.floor(t * 12 + 1) % 3);
    }

    // батути, що спрацювали
    for (const key in this.springT) {
      const [x, y] = key.split(',').map(Number);
      g.fillStyle = `rgba(184,243,255,${this.springT[key] * 3})`;
      g.fillRect(x * T - 2, y * T - 3, T + 4, 3);
    }

    this.drawHero(g, t);
    if (this.puff) {
      const a = 1 - this.puff.t / 0.4;
      g.fillStyle = `rgba(255,178,56,${a})`;
      const px = Math.round(this.puff.x * T), py = Math.round(this.puff.y * T);
      g.fillRect(px - 6, py - 1, 3, 2); g.fillRect(px + 3, py - 1, 3, 2); g.fillRect(px - 1, py + 1, 2, 3);
    }
    // підказка «можна взаємодіяти»
    if (this.near && !this.entering) {
      const b = this.box(this.near);
      const x = Math.round(b.x + b.w / 2), y = Math.round(b.y - 6 + Math.sin(t * 5) * 1.5);
      g.fillStyle = S.ink; g.fillRect(x - 4, y - 4, 9, 8);
      g.fillStyle = S.cyan; g.fillRect(x - 3, y - 3, 7, 6);
      g.fillStyle = S.ink; g.fillRect(x - 1, y - 2, 3, 1); g.fillRect(x - 1, y - 2, 1, 4); g.fillRect(x - 1, y, 2, 1); g.fillRect(x - 1, y + 1, 3, 1);
    }
    g.restore();

    // масштаб у екран
    const ctx = this.ctx, k = this.k, W = this.cv.width, H = this.cv.height;
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(this.pix, 0, 0, this.viewW * k, this.viewH * k);
    const SX = (wx) => (wx - this.cam.x) * k, SY = (wy) => (wy - this.cam.y) * k;

    // світло
    ctx.globalCompositeOperation = 'lighter';
    const glow = (x, y, rad, rgb, a) => {
      const R = rad * T * k;
      if (x + R < 0 || y + R < 0 || x - R > W || y - R > H) return;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = gr; ctx.fillRect(x - R, y - R, R * 2, R * 2);
    };
    for (const o of this.objs) {
      if (o.hidden) continue;
      const b = this.box(o);
      let L = o.light && LIGHTS[o.light];
      if (o.kind === 'mythic' && o.state !== 'lost') L = LIGHTS.violet;
      if (o.kind === 'door' && o.open) L = LIGHTS.green;
      if (!L) continue;
      const fl = 0.9 + 0.1 * Math.sin(t * 3 + o.x);
      glow(SX(b.x + b.w / 2), SY(b.y + b.h / 2), L.r * (o.scale || 1) * 0.8, L.c, L.a * fl);
    }
    // плазма світиться
    for (let y = Math.max(0, Math.floor(this.cam.y / T)); y < Math.min(this.rows, Math.ceil((this.cam.y + this.viewH) / T)); y++) {
      for (let x = Math.max(0, Math.floor(this.cam.x / T)); x < Math.min(this.cols, Math.ceil((this.cam.x + this.viewW) / T)); x++) {
        const ch = this.map[y][x];
        if (ch === '^') glow(SX((x + 0.5) * T), SY((y + 0.7) * T), 1.1, '255,74,94', 0.18 + 0.05 * Math.sin(t * 6 + x));
        else if (ch === '~') glow(SX((x + 0.5) * T), SY((y + 0.6) * T), 1.2, '56,214,255', 0.14);
        else if (ch === 'S') glow(SX((x + 0.5) * T), SY(y * T), 1.3, '56,214,255', 0.2);
      }
    }
    glow(SX(this.p.x * T), SY((this.p.y - 0.8) * T), 2.2, '150,200,255', 0.08);
    ctx.globalCompositeOperation = 'source-over';

    // віньєтка
    const vg = ctx.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,10,0)'); vg.addColorStop(1, 'rgba(0,0,10,.5)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (this.flash) {
      ctx.fillStyle = `rgba(255,74,94,${this.flash})`; ctx.fillRect(0, 0, W, H);
      this.flash = Math.max(0, this.flash - 0.03);
    }
    if (this.entering) {
      ctx.fillStyle = `rgba(0,0,0,${Math.min(1, this.entering.t / 0.55)})`; ctx.fillRect(0, 0, W, H);
    }
    this.drawEnergy(ctx, W);
  }

  drawEnergy(ctx, W) {
    const e = this.energy();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const s = dpr;
    const w = 168 * s, x = W - w - 10 * s, y = 8 * s, bh = 7 * s;
    const max = Math.max(this.eMax, e.Ep + e.Ek, 1);
    ctx.fillStyle = 'rgba(5,8,20,.72)';
    ctx.fillRect(x - 6 * s, y - 4 * s, w + 12 * s, 54 * s);
    ctx.font = `700 ${9.5 * s}px Manrope, system-ui, sans-serif`;
    ctx.textBaseline = 'top';
    const row = (i, label, val, col) => {
      const yy = y + i * 16 * s;
      ctx.fillStyle = '#9fb6e8'; ctx.fillText(label, x, yy);
      ctx.fillStyle = '#eef4ff'; ctx.textAlign = 'right'; ctx.fillText(`${Math.round(val / 10) * 10} Дж`, x + w, yy); ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x, yy + 11 * s, w, bh * 0.5);
      ctx.fillStyle = col; ctx.fillRect(x, yy + 11 * s, Math.min(w, (w * val) / max), bh * 0.5);
    };
    row(0, 'Eп = m·g·h', e.Ep, '#38d6ff');
    row(1, 'Eк = m·v²/2', e.Ek, '#ffb238');
    ctx.fillStyle = '#6f80a8';
    ctx.fillText(`h ${e.h.toFixed(1).replace('.', ',')} м · v ${e.v.toFixed(1).replace('.', ',')} м/с · m 60 кг`, x, y + 32 * s + 4 * s);
  }

  drawHero(g, t) {
    const p = this.p;
    if (p.inv > 0 && Math.floor(t * 16) % 2) return;
    const air = !p.ground;
    const moving = Math.abs(p.vx) > 0.5;
    const frame = air ? 1 : moving ? (Math.floor(p.walk) % 2) + 1 : 0;
    const img = heroSprite(this.hero.cls, this.hero.gender, 2, frame);
    const x = Math.round(p.x * T - 8), y = Math.round(p.y * T - 24);
    if (!air) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x + 3, y + 23, 10, 1); }
    let a = 1;
    if (this.entering) a = Math.max(0, 1 - this.entering.t / 0.5);
    g.globalAlpha = a;
    if (p.face < 0) { g.save(); g.translate(x + 16, y); g.scale(-1, 1); g.drawImage(img, 0, 0); g.restore(); }
    else g.drawImage(img, x, y);
    g.globalAlpha = 1;
  }

  loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.033, (now - (this.last || now)) / 1000);
    this.last = now;
    if (this.room) { this.update(dt); this.draw(now); }
    requestAnimationFrame(this.loop);
  }

  start() {
    if (this.running) return;
    this.running = true; this.last = 0;
    this.pad.hidden = false;
    requestAnimationFrame(this.loop);
  }
  stop() {
    this.running = false;
    this.pad.hidden = true;
    for (const k in this.keys) this.keys[k] = false;
  }
}
