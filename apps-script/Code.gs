/**
 * Орден Дельти: рейтинг у Google Таблиці.
 * Встановлення описано в README.md (розділ «Рейтинг у Google Таблиці»).
 *
 * POST: гра надсилає результат, а він дописується рядком у лист «Результати».
 * GET ?action=top&level=1: найкращий час кожного гравця, кількість спроб і бейджі.
 *
 * Бейджі рахуються з усіх рядків гравця:
 *   both   — є результати і рівня 1, і рівня 2;
 *   mythic — хоч раз відчинено міфічні двері рівня 1–2 (колонка «Міфічні»);
 *   joule  — підкорено міфічний портал рівня 3.
 *
 * БАЛИ В РЕЙТИНГ ГРУП (data.json у GitHub):
 *   перший пройдений рівень (будь-який) +3, кожен наступний НОВИЙ рівень +1, міфічні двері рівня
 *   (уперше) ще +1. Лише якщо в грі обрано групу і себе. Повтори того самого рівня балів не дають.
 *   Кожне нарахування записується в лист «Бали за гру».
 *
 * Налаштування (Налаштування проєкту ⚙ → Властивості скрипта):
 *   GITHUB_TOKEN — той самий токен, що й у скрипті Classroom (доступ лише до phys-kpkb-gamma);
 *   GITHUB_REPO  — за замовчуванням Cluckh/phys-kpkb-gamma;
 *   AWARD_LEVELS — за які рівні давати бали. Порожньо (за замовчуванням) = за всі рівні,
 *                  зокрема майбутні IV, V…, без змін у скрипті. Напр. «1,2,3» — лише ці.
 *
 * Функції, які можна запускати вручну (обрати зверху → ▶ «Виконати»):
 *   perevirytyToken     — перевіряє, чи токен бачить рейтинг (нічого не пише);
 *   vypravytyRetroPerehlyanuty / vypravytyRetro — перерахунок ретро-балів за новою схемою (спершу перегляд);
 *   retroPerehlyanuty   — складає лист «Ретро-бали»: хто вже пройшов рівні I–II і ще не мав
 *                         ручних +3 (нічого не пише в рейтинг);
 *   retroNarakhuvaty    — нараховує бали за листом «Ретро-бали» одним записом на студента;
 *   povtorytyNevdali    — повторює нарахування, які не вдалися (наприклад, через збій GitHub).
 */

const SHEET_NAME = 'Результати';
const HEAD = [
  'Записано', 'Рівень', 'Нік', 'Група', 'Студент',
  'Час, с', 'Час', 'Помилки', 'Штраф, с', 'Бонус, с', 'Чистий час, с',
  'Герой', 'ID групи', 'ID студента', 'Пристрій', 'ID забігу', 'Міфічні',
];
const COL = { level: 2, nick: 3, group: 4, student: 5, sec: 6, groupId: 13, studentId: 14, device: 15, runId: 16, mythic: 17 };

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold');
  }
  // таблиця зі старої версії: дописати нові заголовки
  if (sh.getLastColumn() < HEAD.length) {
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
  }
  return sh;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// обрізає рядок і не дає вписати формулу в клітинку
function cut_(v, n) {
  let s = String(v == null ? '' : v).trim().slice(0, n);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function fmt_(ms) {
  const t = Math.round(ms / 100) / 10;
  const m = Math.floor(t / 60), s = (t % 60).toFixed(1);
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const level = Number(d.level);
    const ms = Number(d.timeMs);
    const nick = cut_(d.nick, 24);
    if (!(level >= 1 && level <= 50)) throw new Error('bad level');
    if (!(ms >= 0 && ms <= 6 * 3600 * 1000)) throw new Error('bad time');
    // бонуси можуть сильно зменшити час, тож на «надто швидко» перевіряємо чистий час
    if (Number(d.rawMs) && Number(d.rawMs) < 30000) throw new Error('too fast');
    if (nick.length < 2) throw new Error('bad nick');
    const runId = cut_(d.runId, 40);

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sh = sheet_();
      const last = sh.getLastRow();
      const studentId = cut_(d.studentId, 40), groupId = cut_(d.groupId, 40);
      let first = !!studentId, anyBefore = false, mythicBefore = false;
      if (last > 1) {
        const rows = sh.getRange(2, 1, last - 1, HEAD.length).getValues();
        for (let i = 0; i < rows.length; i++) {
          if (runId && String(rows[i][COL.runId - 1]) === runId) return out_({ ok: true, duplicate: true });
          if (!studentId || String(rows[i][COL.studentId - 1]) !== studentId) continue;
          anyBefore = true;
          if (Number(rows[i][COL.level - 1]) === level) { first = false; if (rows[i][COL.mythic - 1]) mythicBefore = true; }
        }
      }
      sh.appendRow([
        new Date(), level, nick, cut_(d.group, 12), cut_(d.student, 80),
        Math.round(ms) / 1000, fmt_(ms), Number(d.mistakes) || 0, Number(d.penalty) || 0, Number(d.bonus) || 0,
        Math.round(Number(d.rawMs) || 0) / 1000,
        cut_(d.hero, 20), cut_(d.groupId, 40), cut_(d.studentId, 40), cut_(d.device, 40), runId,
        d.mythic ? 1 : '',
      ]);
      // бали в рейтинг груп: перший пройдений рівень +3, кожен наступний новий рівень +1,
      // міфічні двері рівня (уперше) ще +1
      if (studentId && groupId && awardLevels_().indexOf(level) >= 0 && Number(d.rawMs) >= AWARD_MIN_RAW_MS) {
        const lvlPts = first && !awardedBefore_(studentId, level) ? (anyBefore || anyAwardBefore_(studentId) ? AWARD_NEXT : AWARD_FIRST) : 0;
        const mythPts = d.mythic && !mythicBefore && !awardedBefore_(studentId, level, true) ? AWARD_MYTHIC : 0;
        if (lvlPts || mythPts) {
          const res = awardOne_({ level: level, lvlPts: lvlPts, mythPts: mythPts, groupId: groupId, studentId: studentId, group: cut_(d.group, 12), student: cut_(d.student, 80), runId: runId });
          if (res === 'ok') return out_({ ok: true, award: lvlPts + mythPts });
        }
      }
    } finally {
      lock.releaseLock();
    }
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  const level = Number(p.level || 1);
  const sh = sheet_();
  const last = sh.getLastRow();
  if (last < 2) return out_({ ok: true, level: level, rows: [] });
  const vals = sh.getRange(2, 1, last - 1, HEAD.length).getValues();
  const keyOf = function (r) {
    const studentId = String(r[COL.studentId - 1] || '');
    return studentId ? 's:' + studentId : 'n:' + String(r[COL.nick - 1]).toLowerCase() + ':' + String(r[COL.device - 1] || '');
  };
  // бейджі по всіх рівнях
  const levelsOf = {}, mythicOf = {};
  for (let i = 0; i < vals.length; i++) {
    const k = keyOf(vals[i]);
    const lv = Number(vals[i][COL.level - 1]);
    (levelsOf[k] = levelsOf[k] || {})[lv] = true;
    if (vals[i][COL.mythic - 1]) (mythicOf[k] = mythicOf[k] || {})[lv] = true;
  }
  const badgesOf = function (k) {
    const b = [];
    const m = mythicOf[k] || {};
    if (levelsOf[k] && levelsOf[k][1] && levelsOf[k][2]) b.push('both');
    if (m[1] || m[2]) b.push('mythic');
    if (m[3]) b.push('joule');
    return b;
  };
  const byKey = {};
  for (let i = 0; i < vals.length; i++) {
    const r = vals[i];
    if (Number(r[COL.level - 1]) !== level) continue;
    const nick = String(r[COL.nick - 1]);
    const key = keyOf(r);
    const ms = Math.round(Number(r[COL.sec - 1]) * 1000);
    const row = {
      key: key, nick: nick,
      group: String(r[COL.group - 1] || ''), groupId: String(r[COL.groupId - 1] || ''),
      student: String(r[COL.student - 1] || ''), best: ms, attempts: 1, badges: badgesOf(key),
    };
    const cur = byKey[key];
    if (!cur) byKey[key] = row;
    else {
      cur.attempts++;
      if (ms < cur.best) { row.attempts = cur.attempts; byKey[key] = row; }
    }
  }
  const rows = Object.keys(byKey).map(function (k) { return byKey[k]; })
    .sort(function (a, b) { return a.best - b.best; })
    .slice(0, 1000);
  return out_({ ok: true, level: level, rows: rows });
}


/* ===================== БАЛИ В РЕЙТИНГ ГРУП ===================== */

const AWARD = 3;          // перший пройдений рівень (будь-який)
const AWARD_FIRST = 3;
const AWARD_NEXT = 1;     // кожен наступний новий рівень
const AWARD_MYTHIC = 1;   // міфічні двері рівня, уперше
const AWARD_MIN_RAW_MS = 45000;   // швидше не пройти чесно: балів не буде, а час запишеться
const AWARD_SHEET = 'Бали за гру';
const AWARD_HEAD = ['Записано', 'Рівень', 'Група', 'Студент', 'ID групи', 'ID студента', 'Бали', 'Стан', 'ID забігу'];
const RETRO_SHEET = 'Ретро-бали';
const RETRO_HEAD = ['Група', 'Студент', 'Пройдені рівні', 'Ручних +3 (7.11–7.12)', 'Нарахувати', 'Примітка', 'ID групи', 'ID студента', 'За рівні'];
const RETRO_LEVELS = [1, 2];
const MANUAL_FROM = new Date(2026, 10, 7);   // 7 листопада 2026
const MANUAL_TO = new Date(2026, 11, 8);     // до кінця 7 грудня 2026
const GH_DEFAULT_REPO = 'Cluckh/phys-kpkb-gamma';
const GH_FILE = 'data.json';
const GH_BRANCH = 'main';
const LOG_MAX = 30;
const ROMAN_ = ['', 'I', 'II', 'III', 'IV', 'V'];

function awardLevels_() {
  const v = PropertiesService.getScriptProperties().getProperty('AWARD_LEVELS');
  if (!v) { const all = []; for (let i = 1; i <= 20; i++) all.push(i); return all; } // усі рівні, включно з майбутніми
  return v.split(/[,\s]+/).map(Number).filter(function (x) { return x > 0; });
}

function awardSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(AWARD_SHEET);
  if (!sh) {
    sh = ss.insertSheet(AWARD_SHEET);
    sh.appendRow(AWARD_HEAD);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, AWARD_HEAD.length).setFontWeight('bold');
  }
  return sh;
}

/** Чи вже були бали (успішні або ретро) цьому студенту за цей рівень (або за його міфічні двері). */
function awardedBefore_(studentId, level, mythic) {
  const sh = awardSheet_();
  const last = sh.getLastRow();
  if (last < 2) return false;
  const v = sh.getRange(2, 1, last - 1, AWARD_HEAD.length).getValues();
  const re = mythic ? /^міфічні (ok|ретро)/ : /^(ok|ретро)/;
  for (let i = 0; i < v.length; i++) {
    if (String(v[i][5]) === studentId && Number(v[i][1]) === level && re.test(String(v[i][7]))) return true;
  }
  return false;
}

/** Чи були в студента хоч якісь бали за гру (будь-який рівень). */
function anyAwardBefore_(studentId) {
  const sh = awardSheet_();
  const last = sh.getLastRow();
  if (last < 2) return false;
  const v = sh.getRange(2, 1, last - 1, AWARD_HEAD.length).getValues();
  for (let i = 0; i < v.length; i++) {
    if (String(v[i][5]) === studentId && /^(ok|ретро)/.test(String(v[i][7]))) return true;
  }
  return false;
}

/** Нарахувати бали одному студенту за рівень (і його міфічні двері) та записати в журнал. */
function awardOne_(a) {
  const lvlPts = a.lvlPts == null ? AWARD_FIRST : a.lvlPts, mythPts = a.mythPts || 0;
  const total = lvlPts + mythPts;
  const parts = [];
  if (lvlPts) parts.push('рівень ' + ROMAN_[a.level]);
  if (mythPts) parts.push('міфічні двері рівня ' + ROMAN_[a.level]);
  let state;
  try {
    state = ghUpdate_(function (data) {
      const s = findStudent_(data, a.groupId, a.studentId);
      if (!s) return null;
      addPoints_(s, total, 'Гра «Орден Дельти»: ' + parts.join(' і '));
      a.student = a.student || s.name;
      return 'Гра: +' + total + ' ' + s.name + ' (' + parts.join(', ') + ')';
    });
  } catch (err) {
    state = 'помилка: ' + String(err && err.message || err).slice(0, 120);
  }
  if (state === null) state = 'не знайдено в рейтингу';
  const aw = awardSheet_(), now = new Date();
  if (lvlPts) aw.appendRow([now, a.level, a.group, a.student, a.groupId, a.studentId, state === 'ok' ? lvlPts : 0, state, a.runId || '']);
  if (mythPts) aw.appendRow([now, a.level, a.group, a.student, a.groupId, a.studentId, state === 'ok' ? mythPts : 0, 'міфічні ' + state, a.runId || '']);
  return state;
}

function findStudent_(data, groupId, studentId) {
  const g = (data.groups || []).filter(function (x) { return x.id === groupId; })[0];
  if (!g) return null;
  return (g.students || []).filter(function (x) { return x.id === studentId; })[0] || null;
}

function addPoints_(s, pts, comment) {
  s.score = (Number(s.score) || 0) + pts;
  s.log = Array.isArray(s.log) ? s.log : [];
  s.log.push({ d: pts, t: Date.now(), c: comment });
  if (s.log.length > LOG_MAX) s.log.splice(0, s.log.length - LOG_MAX);
}

/** Повторити нарахування, що не вдалися. */
function povtorytyNevdali() {
  const sh = awardSheet_();
  const last = sh.getLastRow();
  if (last < 2) { Logger.log('Нічого повторювати.'); return; }
  const v = sh.getRange(2, 1, last - 1, AWARD_HEAD.length).getValues();
  let n = 0;
  for (let i = 0; i < v.length; i++) {
    if (!/^помилка/.test(String(v[i][7]))) continue;
    const a = { level: Number(v[i][1]), group: v[i][2], student: v[i][3], groupId: String(v[i][4]), studentId: String(v[i][5]), runId: v[i][8] };
    a.lvlPts = anyAwardBefore_(a.studentId) ? AWARD_NEXT : AWARD_FIRST;
    if (awardedBefore_(a.studentId, a.level)) { sh.getRange(i + 2, 8).setValue('повтор не потрібен'); continue; }
    const st = awardOne_(a);
    sh.getRange(i + 2, 8).setValue('повторено: ' + st);
    n++;
  }
  Logger.log('Повторено: ' + n);
}

/* ---------- ретро-бали за вже пройдені рівні ---------- */

/** Складає лист «Ретро-бали». У рейтинг НІЧОГО не пише. */
function retroPerehlyanuty() {
  const plan = retroPlan_();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(RETRO_SHEET);
  if (!sh) sh = ss.insertSheet(RETRO_SHEET);
  sh.clear();
  sh.appendRow(RETRO_HEAD);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, RETRO_HEAD.length).setFontWeight('bold');
  const rows = plan.list.map(function (r) {
    return [r.group, r.name, r.passed.join(', '), r.manual, r.points, r.note, r.groupId, r.studentId, r.levels.join(',')];
  });
  if (rows.length) sh.getRange(2, 1, rows.length, RETRO_HEAD.length).setValues(rows);
  sh.autoResizeColumns(1, 6);
  PropertiesService.getScriptProperties().setProperty('RETRO_PREVIEW_AT', String(Date.now()));
  const total = plan.list.reduce(function (a, r) { return a + r.points; }, 0);
  const who = plan.list.filter(function (r) { return r.points > 0; }).length;
  Logger.log('Перегляд готовий: лист «' + RETRO_SHEET + '». Отримають бали: ' + who + ' студ., усього +' + total +
    '. Пройшли без вибору себе (балів не буде): ' + plan.anon + '. Нічого в рейтинг не записано.');
}

/** Нараховує ретро-бали за останнім переглядом. Один запис у рейтингу на студента. */
function retroNarakhuvaty() {
  const P = PropertiesService.getScriptProperties();
  if (P.getProperty('RETRO_DONE')) throw new Error('Ретро-бали вже нараховано ' + P.getProperty('RETRO_DONE') + '. Вдруге не нараховую.');
  const at = Number(P.getProperty('RETRO_PREVIEW_AT') || 0);
  if (!at || Date.now() - at > 3 * 24 * 3600 * 1000) throw new Error('Спершу запустіть retroPerehlyanuty і перегляньте лист «' + RETRO_SHEET + '».');
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(RETRO_SHEET);
  const last = sh.getLastRow();
  if (last < 2) { Logger.log('Список порожній.'); return; }
  // беремо саме те, що в листі (його можна відредагувати: обнулити «Нарахувати» або видалити рядок)
  const v = sh.getRange(2, 1, last - 1, RETRO_HEAD.length).getValues()
    .map(function (r) { return { group: r[0], name: r[1], points: Number(r[4]) || 0, groupId: String(r[6]), studentId: String(r[7]), levels: String(r[8]).split(',').map(Number).filter(Boolean) }; })
    .filter(function (r) { return r.points > 0 && r.studentId; });
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const done = [];
    const state = ghUpdate_(function (data) {
      done.length = 0;
      v.forEach(function (r) {
        const s = findStudent_(data, r.groupId, r.studentId);
        if (!s) return;
        addPoints_(s, r.points, 'Гра «Орден Дельти»: пройдені рівні (ретро)');
        done.push(r);
      });
      return done.length ? 'Гра: ретро-бали за пройдені рівні (' + done.length + ' студ.)' : null;
    });
    if (state !== 'ok') { Logger.log('Нічого не записано: ' + state); return; }
    const aw = awardSheet_();
    const now = new Date();
    done.forEach(function (r) {
      const per = r.levels.length ? Math.round(r.points / r.levels.length) : r.points;
      (r.levels.length ? r.levels : [0]).forEach(function (lv) {
        aw.appendRow([now, lv, r.group, r.name, r.groupId, r.studentId, per, 'ретро', '']);
      });
    });
    P.setProperty('RETRO_DONE', now.toISOString());
    Logger.log('✅ Нараховано ретро-бали: ' + done.length + ' студ.');
  } finally {
    lock.releaseLock();
  }
}

/* ---------- виправлення ретро-балів (8.12): нова схема і жовтневі ручні +3 ---------- */
// Схема: перший пройдений рівень +3, кожен наступний новий рівень +1, міфічні двері рівня +1.
// Ручні +3 Андрія (без коментаря, до 8.12) вважаємо вже виданими балами за гру.
const FIX_SHEET = 'Виправлення ретро';
const FIX_HEAD = ['Група', 'Студент', 'Рівні', 'Міфічні', 'За схемою', 'Ручних +3', 'Авто-бали', 'Було ретро', 'Стане ретро', 'Різниця', 'ID групи', 'ID студента', 'Рівні (код)', 'Міфічні (код)'];
const RETRO_TAG = 'пройдені рівні (ретро)';

function fixPlan_() {
  const res = sheet_(), last = res.getLastRow();
  const vals = last > 1 ? res.getRange(2, 1, last - 1, HEAD.length).getValues() : [];
  const lv = {}, my = {};
  vals.forEach(function (r) {
    const sid = String(r[COL.studentId - 1] || ''); if (!sid) return;
    const l = Number(r[COL.level - 1]);
    (lv[sid] = lv[sid] || {})[l] = true;
    if (r[COL.mythic - 1]) (my[sid] = my[sid] || {})[l] = true;
  });
  const aw = awardSheet_(), al = aw.getLastRow();
  const av = al > 1 ? aw.getRange(2, 1, al - 1, AWARD_HEAD.length).getValues() : [];
  const auto = {};
  av.forEach(function (r) { if (/^(міфічні )?ok/.test(String(r[7]))) auto[String(r[5])] = (auto[String(r[5])] || 0) + (Number(r[6]) || 0); });
  const data = JSON.parse(ghGet_().text);
  const list = [];
  (data.groups || []).forEach(function (g) {
    (g.students || []).forEach(function (s) {
      const log = Array.isArray(s.log) ? s.log : [];
      const retro = log.filter(function (e) { return e.c && String(e.c).indexOf(RETRO_TAG) >= 0; });
      if (!retro.length) return;
      const L = Object.keys(lv[s.id] || {}).map(Number).sort(), M = Object.keys(my[s.id] || {}).map(Number).sort();
      const target = L.length ? AWARD_FIRST + (L.length - 1) * AWARD_NEXT + M.length * AWARD_MYTHIC : 0;
      const manual = log.filter(function (e) { return Number(e.d) === 3 && !e.c && Number(e.t) < MANUAL_TO.getTime(); }).length;
      const was = retro.reduce(function (a, e) { return a + Number(e.d); }, 0);
      const now = Math.max(0, target - manual * 3 - (auto[s.id] || 0));
      list.push({ group: g.name, name: s.name, L: L, M: M, target: target, manual: manual, auto: auto[s.id] || 0, was: was, now: now, groupId: g.id, studentId: s.id });
    });
  });
  list.sort(function (a, b) { return (a.group + a.name).localeCompare(b.group + b.name, 'uk'); });
  return list;
}

/** Показує, як зміняться ретро-бали за новою схемою. У рейтинг НІЧОГО не пише. */
function vypravytyRetroPerehlyanuty() {
  const list = fixPlan_();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(FIX_SHEET);
  if (!sh) sh = ss.insertSheet(FIX_SHEET);
  sh.clear();
  sh.appendRow(FIX_HEAD);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, FIX_HEAD.length).setFontWeight('bold');
  const rows = list.map(function (r) {
    return [r.group, r.name, r.L.map(function (x) { return ROMAN_[x]; }).join(', '), r.M.map(function (x) { return ROMAN_[x]; }).join(', '),
      r.target, r.manual, r.auto, r.was, r.now, r.now - r.was, r.groupId, r.studentId, r.L.join(','), r.M.join(',')];
  });
  if (rows.length) sh.getRange(2, 1, rows.length, FIX_HEAD.length).setValues(rows);
  sh.autoResizeColumns(1, 10);
  PropertiesService.getScriptProperties().setProperty('FIX_PREVIEW_AT', String(Date.now()));
  const was = list.reduce(function (a, r) { return a + r.was; }, 0), now = list.reduce(function (a, r) { return a + r.now; }, 0);
  Logger.log('Перегляд готовий: лист «' + FIX_SHEET + '». Студентів: ' + list.length + '. Ретро було +' + was + ', стане +' + now +
    ' (різниця ' + (now - was) + '). Нічого в рейтинг не записано.');
}

/** Застосовує лист «Виправлення ретро»: змінює лише записи «(ретро)» і бал. Ручні записи не чіпає. */
function vypravytyRetro() {
  const P = PropertiesService.getScriptProperties();
  if (P.getProperty('FIX_DONE')) throw new Error('Виправлення вже зроблено ' + P.getProperty('FIX_DONE') + '. Вдруге не роблю.');
  const at = Number(P.getProperty('FIX_PREVIEW_AT') || 0);
  if (!at || Date.now() - at > 3 * 24 * 3600 * 1000) throw new Error('Спершу запустіть vypravytyRetroPerehlyanuty і перегляньте лист «' + FIX_SHEET + '».');
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(FIX_SHEET);
  const last = sh.getLastRow();
  if (last < 2) { Logger.log('Список порожній.'); return; }
  const v = sh.getRange(2, 1, last - 1, FIX_HEAD.length).getValues().map(function (r) {
    return { group: r[0], name: r[1], now: Math.max(0, Number(r[8]) || 0), groupId: String(r[10]), studentId: String(r[11]),
      L: String(r[12]).split(',').map(Number).filter(Boolean), M: String(r[13]).split(',').map(Number).filter(Boolean) };
  }).filter(function (r) { return r.studentId; });
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const done = [];
    const state = ghUpdate_(function (data) {
      done.length = 0;
      v.forEach(function (r) {
        const s = findStudent_(data, r.groupId, r.studentId);
        if (!s || !Array.isArray(s.log)) return;
        let was = 0;
        const keep = [];
        s.log.forEach(function (e) { if (e.c && String(e.c).indexOf(RETRO_TAG) >= 0) was += Number(e.d); else keep.push(e); });
        if (was === 0 && keep.length === s.log.length) return;
        if (r.now > 0) {
          // лишаємо один ретро-запис на старому місці з новим значенням
          const idx = s.log.findIndex(function (e) { return e.c && String(e.c).indexOf(RETRO_TAG) >= 0; });
          const e0 = s.log[idx];
          s.log = s.log.filter(function (e, i) { return i === idx || !(e.c && String(e.c).indexOf(RETRO_TAG) >= 0); });
          e0.d = r.now;
        } else {
          s.log = keep;
        }
        s.score = (Number(s.score) || 0) + (r.now - was);
        done.push({ r: r, delta: r.now - was });
      });
      return done.length ? 'Гра: виправлення ретро-балів за новою схемою (' + done.length + ' студ.)' : null;
    });
    if (state !== 'ok') { Logger.log('Нічого не записано: ' + state); return; }
    const aw = awardSheet_(), now = new Date();
    done.forEach(function (x) {
      const r = x.r;
      r.L.forEach(function (lv) { if (!awardedBefore_(r.studentId, lv)) aw.appendRow([now, lv, r.group, r.name, r.groupId, r.studentId, 0, 'ретро (за схемою)', '']); });
      r.M.forEach(function (lv) { if (!awardedBefore_(r.studentId, lv, true)) aw.appendRow([now, lv, r.group, r.name, r.groupId, r.studentId, 0, 'міфічні ретро (за схемою)', '']); });
      aw.appendRow([now, '', r.group, r.name, r.groupId, r.studentId, x.delta, 'виправлення ретро', '']);
    });
    P.setProperty('FIX_DONE', now.toISOString());
    Logger.log('✅ Виправлено: ' + done.length + ' студ.');
  } finally {
    lock.releaseLock();
  }
}

function retroPlan_() {
  const sh = sheet_();
  const last = sh.getLastRow();
  const vals = last > 1 ? sh.getRange(2, 1, last - 1, HEAD.length).getValues() : [];
  const passed = {};   // studentId → { groupId, levels: {} }
  let anon = 0;
  vals.forEach(function (r) {
    const lv = Number(r[COL.level - 1]);
    if (RETRO_LEVELS.indexOf(lv) < 0) return;
    const sid = String(r[COL.studentId - 1] || ''), gid = String(r[COL.groupId - 1] || '');
    if (!sid || !gid) { anon++; return; }
    const p = passed[sid] = passed[sid] || { groupId: gid, levels: {} };
    p.levels[lv] = true;
  });
  const data = JSON.parse(ghGet_().text);
  const list = [];
  Object.keys(passed).forEach(function (sid) {
    const p = passed[sid];
    let s = findStudent_(data, p.groupId, sid), g = null;
    (data.groups || []).forEach(function (x) { if (x.id === p.groupId) g = x; });
    if (!s) {
      // студента могли перенести в іншу групу
      (data.groups || []).forEach(function (x) { (x.students || []).forEach(function (y) { if (y.id === sid) { s = y; g = x; } }); });
    }
    const levels = Object.keys(p.levels).map(Number).sort();
    if (!s) { list.push({ group: '', name: '(немає в рейтингу)', groupId: p.groupId, studentId: sid, passed: levels, levels: [], manual: 0, points: 0, note: 'студента вже немає в рейтингу' }); return; }
    const log = Array.isArray(s.log) ? s.log : [];
    const manual = log.filter(function (e) {
      return Number(e.d) === 3 && !e.c && Number(e.t) >= MANUAL_FROM.getTime() && Number(e.t) < MANUAL_TO.getTime();
    }).length;
    // рівні, за які вже є автоматичні бали
    const todo = levels.filter(function (lv) { return !awardedBefore_(sid, lv); });
    const owed = Math.max(0, todo.length - manual);
    let note = '';
    if (log.length >= LOG_MAX && log.length && Number(log[0].t) > MANUAL_FROM.getTime()) note = 'історія балів обрізана, ручні +3 могли загубитися: перевірте';
    if (todo.length < levels.length) note = (note ? note + '; ' : '') + 'частину рівнів уже нараховано';
    list.push({
      group: g ? g.name : '', name: s.name, groupId: g ? g.id : p.groupId, studentId: sid,
      passed: levels.map(function (x) { return ROMAN_[x]; }), levels: todo.slice(todo.length - owed),
      manual: manual, points: owed * AWARD, note: note,
    });
  });
  list.sort(function (a, b) { return (a.group + a.name).localeCompare(b.group + b.name, 'uk'); });
  return { list: list, anon: anon };
}

/* ---------- GitHub ---------- */

function perevirytyToken() {
  const d = JSON.parse(ghGet_().text);
  Logger.log('✅ Токен працює. Груп у рейтингу: ' + (d.groups || []).length + '. Сховище: ' + ghRepo_());
}

function ghRepo_() {
  return PropertiesService.getScriptProperties().getProperty('GITHUB_REPO') || GH_DEFAULT_REPO;
}

function gh_(method, body) {
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) throw new Error('немає GITHUB_TOKEN у властивостях скрипта');
  const url = 'https://api.github.com/repos/' + ghRepo_() + '/contents/' + GH_FILE + (method === 'get' ? '?ref=' + GH_BRANCH : '');
  const opt = {
    method: method, muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
  };
  if (body) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(body); }
  return UrlFetchApp.fetch(url, opt);
}

function ghGet_() {
  const r = gh_('get');
  const code = r.getResponseCode();
  if (code === 401) throw new Error('GitHub: токен недійсний або прострочений');
  if (code === 403 || code === 404) throw new Error('GitHub: немає доступу до ' + ghRepo_());
  if (code !== 200) throw new Error('GitHub: HTTP ' + code);
  const j = JSON.parse(r.getContentText());
  return { sha: j.sha, text: Utilities.newBlob(Utilities.base64Decode(j.content.replace(/\s/g, ''))).getDataAsString('UTF-8') };
}

/** Прочитати data.json, змінити (fn повертає опис коміту або null) і записати. До 4 спроб при конфлікті. */
function ghUpdate_(fn) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const cur = ghGet_();
    const data = JSON.parse(cur.text);
    const msg = fn(data);
    if (!msg) return null;
    data.updated = Date.now();
    const r = gh_('put', { message: msg, sha: cur.sha, branch: GH_BRANCH, content: Utilities.base64Encode(toFile_(data), Utilities.Charset.UTF_8) });
    const code = r.getResponseCode();
    if (code === 200 || code === 201) return 'ok';
    if (code !== 409 && code !== 422) throw new Error('GitHub: не вдалося записати (HTTP ' + code + ')');
    Utilities.sleep(700 + Math.random() * 800);
  }
  throw new Error('GitHub: файл постійно змінюється, спробуйте пізніше');
}

/** Той самий формат, що й у сторінки рейтингу: один студент на рядок. */
function toFile_(data) {
  const J = JSON.stringify;
  const gs = (data.groups || []).map(function (g) {
    const head = J({ id: g.id, name: g.name, order: g.order });
    const st = (g.students || []).map(function (s) {
      return '  ' + J({ id: s.id, name: s.name, score: s.score, picks: s.picks, log: s.log });
    });
    return head.slice(0, -1) + ',"students":[' + (st.length ? '\n' + st.join(',\n') + '\n' : '') + ']}';
  });
  return '{"updated":' + data.updated + ',"groups":[\n' + gs.join(',\n') + '\n]}\n';
}
