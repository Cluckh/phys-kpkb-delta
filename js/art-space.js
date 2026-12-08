// Космічні спрайти й іконки для рівня III («Станція Дельта»).
// Додаються в спільні таблиці SPR та ICON з art.js.
import { SPR, ICON } from './art.js';

export const S = {
  ink: '#05070f', hull: '#2a3550', hullHi: '#46557a', hullLo: '#1a2238', hullDk: '#0e1424',
  steel: '#7d8aa8', steelHi: '#b7c3dc', steelLo: '#4b5672',
  cyan: '#38d6ff', cyanHi: '#b8f3ff', cyanLo: '#1478a8', cyanDk: '#0b3a5a',
  blue: '#2b6cff', blueLo: '#173b8f',
  amber: '#ffb238', amberLo: '#a8651a', red: '#ff4a5e', redLo: '#8f1f2c',
  green: '#5cff9d', greenLo: '#1f8a4c',
  violet: '#a259ff', violetHi: '#e2c8ff', violetLo: '#5a1f9c', violetDk: '#2a0d55',
  white: '#eef4ff', glass: '#123056', glassHi: '#2f6fb0',
};

// рамка дверей у металевій стіні
function frame(r) {
  r(S.hullDk, 0, 0, 16, 16);
  r(S.steelLo, 1, 1, 14, 15);
  r(S.steel, 1, 1, 14, 1);
  r(S.hullDk, 3, 3, 10, 13);
}

const SPACE_SPR = {
  // ----- двері -----
  hatch: { w: 16, h: 16, frames: 2, draw(r, f) {
    frame(r);
    r(S.hull, 3, 3, 10, 13); r(S.hullHi, 3, 3, 10, 1);
    for (let i = 0; i < 5; i++) { r(S.amber, 3 + i * 2, 13, 1, 2); r(S.ink, 4 + i * 2, 13, 1, 2); }
    r(S.hullLo, 7, 4, 2, 8); r(S.steel, 5, 7, 6, 2);
    r(f ? S.red : S.redLo, 7, 1, 2, 1);
  } },
  hatch_open: { w: 16, h: 16, draw(r) {
    frame(r); r(S.ink, 3, 3, 10, 13); r(S.hull, 3, 3, 10, 2); r(S.green, 7, 1, 2, 1);
    r(S.cyanDk, 4, 14, 8, 2);
  } },
  ffield: { w: 16, h: 16, frames: 4, draw(r, f) {
    frame(r);
    r(S.cyanDk, 3, 3, 10, 13);
    for (let x = 0; x < 5; x++) {
      const on = (x + f) % 4;
      r(on === 0 ? S.cyanHi : S.cyan, 3 + x * 2, 3, 1, 13);
    }
    r(S.cyan, 1, 0, 14, 1);
  } },
  ffield_open: { w: 16, h: 16, draw(r) { frame(r); r(S.ink, 3, 3, 10, 13); r(S.green, 7, 1, 2, 1); } },
  airlock: { w: 16, h: 16, frames: 4, draw(r, f) {
    frame(r);
    r(S.hull, 3, 3, 10, 13);
    r(S.steel, 4, 5, 8, 8); r(S.hullLo, 5, 6, 6, 6); r(S.glass, 6, 7, 4, 4); r(S.glassHi, 6, 7, 2, 1);
    const lights = [[4, 4], [11, 4], [11, 12], [4, 12]];
    lights.forEach(([x, y], i) => r(i === f ? S.amber : S.amberLo, x, y, 1, 1));
    r(S.amber, 3, 15, 10, 1);
  } },
  airlock_open: { w: 16, h: 16, draw(r) { frame(r); r(S.ink, 3, 3, 10, 13); r(S.amber, 3, 15, 10, 1); r(S.green, 7, 1, 2, 1); } },
  ai_door: { w: 16, h: 16, frames: 4, draw(r, f) {
    frame(r);
    r(S.hullLo, 3, 3, 10, 13);
    r(S.ink, 5, 5, 6, 6); r(S.cyanDk, 6, 6, 4, 4);
    const eye = [S.cyan, S.cyanHi, S.cyan, S.cyanLo][f];
    r(eye, 7, 7, 2, 2);
    r(S.cyanLo, 4, 12, 8, 1); r(S.cyan, 4 + (f * 2), 12, 2, 1);
    r(S.steel, 3, 14, 10, 1);
  } },
  ai_door_open: { w: 16, h: 16, draw(r) { frame(r); r(S.ink, 3, 3, 10, 13); r(S.green, 7, 1, 2, 1); } },
  core: { w: 48, h: 16, frames: 4, draw(r, f) {
    r(S.hullDk, 0, 0, 48, 16); r(S.steelLo, 1, 1, 46, 15); r(S.steel, 1, 1, 46, 1);
    r(S.hull, 3, 3, 42, 12);
    for (let i = 0; i < 3; i++) {
      const cx = 8 + i * 14;
      r(S.ink, cx, 5, 8, 8); r(i === f % 3 ? S.cyanHi : S.cyanLo, cx + 2, 7, 4, 4); r(S.cyan, cx + 3, 8, 2, 2);
    }
    r(S.amber, 3, 14, 42, 1);
    r(f % 2 ? S.red : S.redLo, 23, 1, 2, 1);
  } },
  core_open: { w: 48, h: 16, draw(r) {
    r(S.hullDk, 0, 0, 48, 16); r(S.steelLo, 1, 1, 46, 15); r(S.ink, 3, 3, 42, 13);
    r(S.cyanDk, 4, 13, 40, 3); r(S.green, 23, 1, 2, 1);
  } },
  portal: { w: 16, h: 16, frames: 4, draw(r, f) {
    r(S.violetDk, 2, 0, 12, 16); r(S.violetLo, 1, 2, 14, 14);
    r(S.ink, 3, 3, 10, 13);
    const rings = [[4, 4, 8, 11], [5, 5, 6, 9], [6, 7, 4, 6], [7, 9, 2, 3]];
    rings.forEach(([x, y, w, h], i) => {
      const c = (i + f) % 4 === 0 ? S.violetHi : (i + f) % 2 ? S.violet : S.violetLo;
      r(c, x, y, w, 1); r(c, x, y + h - 1, w, 1); r(c, x, y, 1, h); r(c, x + w - 1, y, 1, h);
    });
    r(S.white, 2 + f * 3, 1, 1, 1);
  } },
  portal_open: { w: 16, h: 16, draw(r) {
    r(S.violetDk, 2, 0, 12, 16); r(S.violetLo, 1, 2, 14, 14); r(S.ink, 3, 3, 10, 13); r(S.violet, 5, 13, 6, 1);
  } },
  portal_broken: { w: 16, h: 16, draw(r) {
    r(S.hullDk, 2, 6, 12, 10); r(S.violetDk, 3, 9, 3, 7); r(S.violetDk, 9, 7, 4, 9);
    r(S.violetLo, 4, 14, 8, 2); r(S.violet, 6, 15, 1, 1); r(S.violet, 10, 14, 1, 1);
  } },

  // ----- підказки й предмети -----
  terminal: { w: 16, h: 16, frames: 2, draw(r, f) {
    r(S.hullDk, 3, 9, 10, 7); r(S.hull, 4, 10, 8, 6); r(S.steel, 2, 8, 12, 2);
    r(S.hullDk, 4, 1, 8, 7); r(S.cyanDk, 5, 2, 6, 5);
    r(S.cyan, 6, 3, 4, 1); r(S.cyan, 6, 5, f ? 3 : 2, 1);
    r(S.amber, 5, 12, 1, 1); r(S.green, 7, 12, 1, 1); r(S.red, 9, 12, 1, 1);
  } },
  holo: { w: 16, h: 18, frames: 4, draw(r, f) {
    r(S.steelLo, 4, 15, 8, 3); r(S.steel, 5, 15, 6, 1); r(S.cyan, 7, 14, 2, 1);
    const a = [S.cyanLo, S.cyan, S.cyanHi, S.cyan][f];
    r(a, 5, 3 + (f % 2), 6, 6); r(S.cyanDk, 6, 4 + (f % 2), 4, 4); r(S.cyanHi, 7, 5 + (f % 2), 2, 2);
    r(S.cyanLo, 6, 10, 1, 4); r(S.cyanLo, 9, 10, 1, 4);
  } },
  robot: { w: 16, h: 16, frames: 2, draw(r, f) {
    const y = f ? 1 : 0;
    r(S.steelLo, 4, 4 + y, 8, 6); r(S.steel, 4, 4 + y, 8, 1); r(S.ink, 5, 5 + y, 6, 3);
    r(S.cyan, 6, 6 + y, 1, 1); r(S.cyan, 9, 6 + y, 1, 1);
    r(S.steel, 7, 2 + y, 2, 2); r(S.red, 7, 1 + y, 2, 1);
    r(S.hull, 5, 10, 6, 4); r(S.amber, 7, 11, 2, 1);
    r(S.hullDk, 4, 14, 3, 2); r(S.hullDk, 9, 14, 3, 2);
  } },
  crate_s: { w: 16, h: 16, draw(r) {
    r(S.hullDk, 1, 4, 14, 12); r(S.hull, 2, 5, 12, 10); r(S.hullHi, 2, 5, 12, 1);
    r(S.amber, 2, 9, 12, 2); r(S.ink, 4, 9, 1, 2); r(S.ink, 8, 9, 1, 2); r(S.ink, 12, 9, 1, 2);
  } },
  tank: { w: 16, h: 18, draw(r) {
    r(S.hullDk, 3, 1, 10, 17); r(S.steelLo, 4, 2, 8, 15); r(S.steel, 5, 2, 2, 15);
    r(S.red, 4, 7, 8, 3); r(S.white, 6, 8, 4, 1);
  } },
  winch: { w: 16, h: 16, draw(r) {
    r(S.hullDk, 1, 0, 14, 3); r(S.steel, 2, 1, 12, 1);
    r(S.steelHi, 7, 3, 1, 7);
    r(S.hullDk, 3, 10, 10, 6); r(S.amber, 4, 11, 8, 4); r(S.amberLo, 4, 14, 8, 1); r(S.ink, 6, 12, 4, 1);
  } },
  battery_big: { w: 16, h: 16, frames: 2, draw(r, f) {
    r(S.hullDk, 4, 2, 8, 14); r(S.steel, 6, 1, 4, 1); r(S.ink, 5, 3, 6, 12);
    const lv = f ? 4 : 3;
    for (let i = 0; i < lv; i++) r(S.green, 6, 12 - i * 3, 4, 2);
  } },
  dish: { w: 16, h: 16, draw(r) {
    r(S.steel, 2, 3, 10, 2); r(S.steelHi, 3, 2, 8, 1); r(S.steelLo, 4, 5, 6, 2);
    r(S.steelLo, 7, 7, 2, 6); r(S.hullDk, 4, 13, 8, 3); r(S.red, 11, 1, 1, 1);
  } },
  plant_s: { w: 16, h: 16, draw(r) {
    r(S.glass, 3, 2, 10, 10); r(S.glassHi, 4, 3, 2, 1);
    r(S.green, 7, 5, 2, 6); r(S.green, 5, 7, 2, 2); r(S.green, 9, 6, 2, 2);
    r(S.steelLo, 3, 12, 10, 4); r(S.steel, 3, 12, 10, 1);
  } },
  cat_space: { w: 16, h: 16, frames: 2, draw(r, f) {
    const c = '#e8a05a', d = '#b8743a';
    r(c, 4, 9, 8, 5); r(d, 4, 13, 8, 1); r(c, 11, 8 - f, 3, 1); r(c, 13, 6 - f, 1, 3);
    r(c, 3, 5, 6, 5); r(c, 3, 4, 1, 1); r(c, 8, 4, 1, 1);
    r(S.ink, 4, 7, 1, 1); r(S.ink, 7, 7, 1, 1);
    // скляний шолом
    r('rgba(184,243,255,.55)', 2, 3, 8, 8); r(S.cyanHi, 3, 3, 2, 1); r(S.steel, 2, 10, 8, 1);
  } },

  // ----- на стінах -----
  porthole: { w: 16, h: 16, draw(r) {
    r(S.steelLo, 2, 2, 12, 12); r(S.steel, 3, 2, 10, 1);
    r('#03040a', 4, 4, 8, 8); r(S.white, 5, 5, 1, 1); r(S.white, 10, 9, 1, 1);
    r('#3b7bd6', 7, 7, 4, 4); r('#9fd0ff', 7, 7, 2, 1); r('#2a5a3a', 9, 9, 2, 1);
  } },
  lamp: { w: 16, h: 16, draw(r) { r(S.hullDk, 3, 6, 10, 4); r(S.cyanHi, 4, 7, 8, 2); } },
  pipes: { w: 16, h: 16, draw(r) {
    r(S.steelLo, 0, 3, 16, 3); r(S.steel, 0, 3, 16, 1); r(S.hullLo, 0, 9, 16, 2);
    r(S.amber, 6, 2, 2, 5); r(S.steelLo, 11, 8, 2, 4);
  } },
  screen: { w: 16, h: 16, frames: 4, draw(r, f) {
    r(S.hullDk, 1, 2, 14, 11); r(S.ink, 2, 3, 12, 9);
    const ys = [8, 6, 7, 4, 5, 3];
    for (let i = 0; i < 6; i++) r(S.green, 3 + i * 2, 3 + ys[(i + f) % 6], 1, 1);
    r(S.greenLo, 2, 10, 12, 1);
  } },
  poster: { w: 16, h: 16, draw(r) {
    r(S.hullDk, 2, 2, 12, 12); r('#1a2238', 3, 3, 10, 10);
    r('#2a3550', 5, 5, 6, 1); r('#2a3550', 4, 8, 4, 1); r('#2a3550', 9, 10, 3, 1);
  } },
  poster_on: { w: 16, h: 16, draw(r) {
    r(S.hullDk, 2, 2, 12, 12); r(S.cyanDk, 3, 3, 10, 10);
    r(S.cyanHi, 5, 5, 6, 1); r(S.cyan, 4, 8, 4, 1); r(S.amber, 9, 10, 3, 1); r(S.cyan, 4, 11, 7, 1);
  } },
  panel_crack: { w: 16, h: 16, draw(r) {
    r(S.hull, 1, 1, 14, 14); r(S.hullHi, 1, 1, 14, 1);
    r(S.ink, 4, 4, 1, 3); r(S.ink, 5, 6, 3, 1); r(S.ink, 8, 7, 1, 4); r(S.ink, 9, 10, 3, 1);
    r(S.amber, 6, 8, 1, 1);
    [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(([x, y]) => r(S.steelHi, x, y, 1, 1));
  } },
  panel_open: { w: 16, h: 16, draw(r) {
    r(S.hullDk, 1, 1, 14, 14); r(S.ink, 3, 3, 10, 10); r(S.amberLo, 4, 9, 8, 3); r(S.amber, 5, 9, 6, 1);
  } },
};
Object.assign(SPR, SPACE_SPR);

const SPACE_ICON = {
  card: (r) => { r(S.hullDk, 2, 4, 12, 9); r(S.cyanLo, 3, 5, 10, 7); r(S.cyan, 3, 5, 10, 1); r(S.amber, 4, 7, 3, 3); r(S.cyanHi, 9, 8, 3, 1); r(S.cyanHi, 9, 10, 2, 1); },
  barrier: (r) => { r(S.cyanLo, 3, 2, 10, 2); r(S.cyanLo, 2, 4, 12, 6); r(S.cyanLo, 3, 10, 10, 2); r(S.cyanLo, 5, 12, 6, 2); r(S.cyan, 4, 3, 8, 8); r(S.cyanHi, 5, 4, 3, 2); r(S.cyanDk, 7, 6, 2, 4); r(S.cyanDk, 6, 8, 4, 1); },
  chip: (r) => { r(S.hullDk, 4, 4, 8, 8); r(S.green, 5, 5, 6, 6); r(S.greenLo, 6, 6, 4, 4); r(S.white, 7, 7, 2, 2); for (let i = 0; i < 3; i++) { r(S.steel, 2, 5 + i * 2, 2, 1); r(S.steel, 12, 5 + i * 2, 2, 1); r(S.steel, 5 + i * 2, 2, 1, 2); r(S.steel, 5 + i * 2, 12, 1, 2); } },
  battery: (r) => { r(S.steel, 6, 1, 4, 2); r(S.hullDk, 4, 3, 8, 12); r(S.green, 5, 8, 6, 6); r(S.greenLo, 5, 4, 6, 4); r(S.white, 7, 9, 2, 1); },
  warp: (r) => { const o = '#ff8a1f', d = '#b85a10'; r(d, 2, 7, 12, 2); r(o, 3, 4, 10, 1); r(o, 3, 11, 10, 1); r('#ffe0b8', 6, 6, 4, 4); r(o, 7, 2, 2, 12); r('#fff1a8', 1, 1, 1, 1); r('#fff1a8', 14, 13, 1, 1); },
  singularity: (r) => { r(S.violetLo, 3, 3, 10, 10); r(S.violet, 4, 4, 8, 8); r(S.ink, 6, 6, 4, 4); r(S.violetHi, 5, 4, 3, 1); r(S.white, 1, 2, 1, 1); r(S.white, 13, 12, 1, 1); r(S.violetHi, 12, 6, 2, 1); r(S.violetHi, 2, 9, 2, 1); },
  thrusters: (r) => { r(S.steel, 3, 2, 4, 9); r(S.steel, 9, 2, 4, 9); r(S.steelHi, 4, 2, 1, 8); r(S.steelHi, 10, 2, 1, 8); r(S.amber, 4, 11, 2, 2); r(S.amber, 10, 11, 2, 2); r(S.red, 4, 13, 2, 2); r(S.red, 10, 13, 2, 2); },
  jetpack: (r) => { r(S.hullDk, 4, 2, 8, 10); r(S.steelLo, 5, 3, 6, 8); r(S.cyan, 6, 4, 4, 2); r(S.steel, 4, 12, 3, 2); r(S.steel, 9, 12, 3, 2); r(S.amber, 5, 14, 1, 2); r(S.amber, 10, 14, 1, 2); },
  badge_joule: (r) => {
    r(S.red, 4, 0, 3, 5); r(S.blue, 9, 0, 3, 5);
    r(S.violetLo, 4, 5, 8, 1); r(S.violetLo, 3, 6, 10, 8); r(S.violetLo, 4, 14, 8, 1);
    r(S.violet, 4, 6, 8, 8); r(S.violetHi, 5, 6, 3, 2);
    r(S.white, 6, 8, 4, 1); r(S.white, 8, 8, 1, 4); r(S.white, 6, 11, 3, 1); r(S.white, 6, 10, 1, 1); // «J»
  },
  rocket: (r) => { r(S.steel, 6, 2, 4, 9); r(S.white, 7, 1, 2, 1); r(S.cyan, 7, 4, 2, 2); r(S.red, 4, 8, 2, 4); r(S.red, 10, 8, 2, 4); r(S.amber, 6, 11, 4, 2); r(S.red, 7, 13, 2, 2); },
};
Object.assign(ICON, SPACE_ICON);
