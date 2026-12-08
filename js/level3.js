// Рівень III «Енергія». Космічна станція «Дельта-3», 2D-платформер (js/platformer.js).
// Кімнати — бокові зрізи станції. Об'єкт стоїть на клітинці (x, y): його низ = верх клітинки y+1.
// g береться 10 Н/кг, щоб числа були круглими (про це сказано в підказках). 1 клітинка = 1 м.

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const n = (x) => String(Math.round(x * 1000) / 1000).replace('.', ',');
const F = (s) => `<span class="f">${s}</span>`;
const G = 10;
const blank = (w) => '#' + '.'.repeat(w - 2) + '#';
const wall = (w) => '#'.repeat(w);

// ---------- Відсік 1: Вантажний док ----------
const dock = {
  name: 'Вантажний док',
  intro: 'Шлюз станції «Дельта-3». Роботи-вантажники піднімають контейнери, а кожен підйом коштує енергії. Біжи ← →, стрибай, а біля предметів тисни «Дія».',
  map: [
    wall(30),
    blank(30), blank(30), blank(30), blank(30),
    '#' + '.'.repeat(17) + '----' + '.'.repeat(7) + '#',
    blank(30),
    '#' + '.'.repeat(11) + '####' + '.'.repeat(13) + '#',
    '#' + '.'.repeat(23) + '######',
    '#' + '.'.repeat(6) + '###' + '.'.repeat(11) + '#########',
    '#' + '.'.repeat(10) + '^^^^' + '.'.repeat(5) + '##########',
    wall(30),
  ],
  entry: [2, 10],
  catSpots: [[5, 10], [16, 10], [23, 8]],
  params(rng) {
    const Fz = pick(rng, [150, 200, 250, 400, 500]);
    const s = pick(rng, [2, 3, 4, 6]);
    return { F: Fz, s, A: Fz * s };
  },
  objects: (p) => [
    { id: 'door', kind: 'door', x: 26, y: 7, w: 2, door: 'hatch',
      questions: [{
        kind: 'num', unit: 'Дж', answer: p.A,
        text: 'Яку механічну роботу виконує кран-маніпулятор, коли піднімає контейнер?',
        hint: `${F('A = F·s')} = ${p.F} Н · ${p.s} м`,
      }] },
    { id: 'log', kind: 'hint', sprite: 'terminal', x: 4, y: 10, light: 'cyan',
      title: 'Бортовий журнал: Робота',
      text: `Коли сила переміщує тіло, вона виконує <b>механічну роботу</b>:<div class="formula">A = F · s</div>F — сила (Н), s — переміщення в напрямку сили (м).<br>Роботу вимірюють у <b>джоулях</b> (Дж).` },
    { id: 'crane', kind: 'hint', sprite: 'winch', x: 13, y: 6, light: 'amber',
      title: 'Кран-маніпулятор',
      text: `Табло крана: «Тягне контейнер угору із силою <b>${p.F} Н</b>. Висота підйому <b>${p.s} м</b>.»` },
    { id: 'holo', kind: 'hint', sprite: 'holo', x: 22, y: 8, light: 'cyan',
      title: 'Голограма: Джоуль',
      text: `<b>1 Дж</b> — це робота сили 1 Н на шляху 1 м.<br>Якщо сила й переміщення напрямлені однаково, робота додатна. Якщо тіло не зрушило, робота дорівнює нулю, хоч як напружуйся.` },
    { id: 'bot', kind: 'decor', sprite: 'robot', x: 18, y: 10, light: 'red', title: 'Робот-вантажник R-2', text: '«Піп-піп. Мене звати R-2. Я виконую роботу, а не просто тримаю контейнер. Тримати на місці — нуль джоулів. Перевірено.»' },
    { id: 'cr1', kind: 'decor', sprite: 'crate_s', x: 8, y: 10, title: 'Контейнер', text: 'Наклейка: «Обережно, механічна енергія всередині».' },
    { id: 'tank', kind: 'decor', sprite: 'tank', x: 19, y: 10, title: 'Бак із паливом', text: 'Хімічна енергія палива. Колись вона стане кінетичною енергією ракети.' },
    { id: 'p1', kind: 'decor', sprite: 'porthole', x: 3, y: 5, wall: true },
    { id: 'p2', kind: 'decor', sprite: 'porthole', x: 10, y: 3, wall: true },
    { id: 'p3', kind: 'decor', sprite: 'porthole', x: 21, y: 2, wall: true },
    { id: 'l1', kind: 'decor', sprite: 'lamp', x: 6, y: 7, wall: true, light: 'cyan' },
    { id: 'l2', kind: 'decor', sprite: 'lamp', x: 25, y: 4, wall: true, light: 'cyan' },
    { id: 'pp', kind: 'decor', sprite: 'pipes', x: 15, y: 2, wall: true },
    { id: 'fresco', kind: 'fresco', x: 9, y: 6, wall: true,
      text: `Голо-плакат: робот із контейнером і стрілка вгору. Підпис: «<b>Силу помнож на висоту</b> — і маєш роботу в джоулях».` },
    { id: 'crack', kind: 'crack', x: 17, y: 7, wall: true },
  ],
  cat: 'Ньютон у скафандрі ганяє лазерну точку. Робота, яку він при цьому виконує, нікому не потрібна, але він щасливий.',
};

// ---------- Відсік 2: Енергоблок ----------
const power = {
  name: 'Енергоблок',
  intro: 'Генератори станції. Важливо не лише скільки роботи виконано, а й як швидко. Платформи на реактивній тязі довезуть тебе вгору.',
  map: [
    wall(30),
    blank(30), blank(30), blank(30), blank(30),
    '#' + '.'.repeat(23) + '######',
    blank(30), blank(30), blank(30), blank(30),
    '#..' + '----' + '.'.repeat(22) + '#',
    blank(30),
    '#' + '.'.repeat(9) + '~'.repeat(10) + '.'.repeat(9) + '#',
    wall(30),
  ],
  entry: [2, 12],
  lifts: [
    { x: 10, y: 12, w: 3, dx: 6, dy: 0, period: 4.6 },
    { x: 21, y: 12, w: 3, dx: 0, dy: -7, period: 5.6 },
  ],
  catSpots: [[6, 12], [27, 12], [28, 4]],
  params(rng) {
    const N = pick(rng, [50, 100, 150, 200, 250]);
    const t = pick(rng, [10, 20, 30, 60]);
    return { N, t, A: N * t };
  },
  objects: (p) => [
    { id: 'door', kind: 'door', x: 26, y: 4, w: 2, door: 'ffield',
      questions: [{
        kind: 'num', unit: 'Вт', answer: p.N,
        text: 'Яку потужність розвиває генератор енергоблоку?',
        hint: `${F('N = A / t')} = ${p.A} Дж / ${p.t} с`,
      }] },
    { id: 'log', kind: 'hint', sprite: 'terminal', x: 2, y: 12, light: 'cyan',
      title: 'Бортовий журнал: Потужність',
      text: `<b>Потужність</b> показує, як швидко виконується робота:<div class="formula">N = A / t</div>A — робота (Дж), t — час (с).<br>Потужність вимірюють у <b>ватах</b>: 1 Вт = 1 Дж/с.` },
    { id: 'bat', kind: 'hint', sprite: 'battery_big', x: 4, y: 9, light: 'green',
      title: 'Акумуляторна шафа',
      text: `Наліпка: «Лампа 10 Вт щосекунди споживає 10 Дж. Чайник 2000 Вт — у двісті разів більше.»<br><span class="dim">А одна «кінська сила» ≈ 736 Вт. Коней на станції немає.</span>` },
    { id: 'gen', kind: 'hint', sprite: 'holo', x: 25, y: 12, light: 'cyan',
      title: 'Табло генератора',
      text: `«Генератор виконав роботу <b>${p.A} Дж</b> за <b>${p.t} с</b>. Режим стабільний.»` },
    { id: 'bot', kind: 'decor', sprite: 'robot', x: 7, y: 12, light: 'red', title: 'Робот-технік', text: '«Мій ККД 98 %. Решта йде на тепло і на сумні думки про шкарпетки, яких у мене немає.»' },
    { id: 'cr', kind: 'decor', sprite: 'crate_s', x: 28, y: 12, title: 'Запчастини', text: 'Коробка з написом «Ватметри. Не плутати з ватрушками».' },
    { id: 'p1', kind: 'decor', sprite: 'porthole', x: 12, y: 4, wall: true },
    { id: 'p2', kind: 'decor', sprite: 'porthole', x: 16, y: 4, wall: true },
    { id: 'p3', kind: 'decor', sprite: 'porthole', x: 8, y: 3, wall: true },
    { id: 'l1', kind: 'decor', sprite: 'lamp', x: 2, y: 6, wall: true, light: 'cyan' },
    { id: 'l2', kind: 'decor', sprite: 'lamp', x: 19, y: 8, wall: true, light: 'amber' },
    { id: 'sc', kind: 'decor', sprite: 'screen', x: 14, y: 8, wall: true, light: 'green' },
    { id: 'fresco', kind: 'fresco', x: 18, y: 2, wall: true,
      text: `Голо-плакат: два роботи несуть однакові ящики, але один швидше. Підпис: «<b>Роботу поділи на час</b>. Хто швидший, той потужніший».` },
    { id: 'crack', kind: 'crack', x: 9, y: 11, wall: true },
  ],
  cat: 'Ньютон спить на теплому генераторі. Його потужність зараз приблизно нуль ватів, і він цим пишається.',
};

// ---------- Відсік 3: Гравітаційна шахта ----------
const shaft = {
  name: 'Гравітаційна шахта',
  intro: 'Вертикальна шахта станції. Що вище піднімешся, то більша твоя потенціальна енергія. Табло справа вгорі показує її наживо. Батут підкине тебе вгору.',
  map: [
    wall(20),
    blank(20), blank(20), blank(20),
    '#' + '.'.repeat(10) + '#########',
    '#...' + '-----' + '.'.repeat(10) + '#',
    blank(20), blank(20),
    '#' + '.'.repeat(9) + '----' + '.'.repeat(5) + '#',
    blank(20), blank(20),
    '#.' + '------' + '.'.repeat(11) + '#',
    blank(20), blank(20), blank(20), blank(20), blank(20), blank(20),
    '#....S' + '.'.repeat(6) + '^^^^^^' + '.#',
    wall(20),
  ],
  entry: [2, 18],
  catSpots: [[7, 18], [18, 18], [14, 3]],
  params(rng) {
    const m = pick(rng, [2, 4, 5, 8, 10]);
    const h = pick(rng, [3, 5, 6, 12, 15]);
    return { m, h, Ep: m * G * h };
  },
  objects: (p) => [
    { id: 'door', kind: 'door', x: 16, y: 3, w: 2, door: 'airlock',
      questions: [{
        kind: 'num', unit: 'Дж', answer: p.Ep,
        text: 'Яку потенціальну енергію має вантаж на полиці відносно дна шахти?',
        hint: `${F('Eп = m·g·h')} = ${p.m} кг · 10 Н/кг · ${p.h} м`,
      }] },
    { id: 'log', kind: 'hint', sprite: 'terminal', x: 3, y: 18, light: 'cyan',
      title: 'Бортовий журнал: Потенціальна енергія',
      text: `Тіло, підняте над землею, має <b>потенціальну енергію</b>:<div class="formula">Eп = m · g · h</div>m — маса (кг), g ≈ 10 Н/кг, h — висота над нульовим рівнем (м).<br>Нульовий рівень у шахті — її дно.` },
    { id: 'cargo', kind: 'hint', sprite: 'crate_s', x: 4, y: 10, light: 'amber',
      title: 'Вантаж на полиці',
      text: `Маркування: «Маса <b>${p.m} кг</b>». Датчик під полицею: «Висота над дном шахти <b>${p.h} м</b>».` },
    { id: 'holo', kind: 'hint', sprite: 'holo', x: 11, y: 7, light: 'cyan',
      title: 'Голограма: батут',
      text: `Гравітаційний батут віддає енергію пружності. Поки летиш угору, кінетична енергія переходить у потенціальну, а коли падаєш, навпаки.<br><b>Глянь на табло енергії справа вгорі</b>: у польоті сума Eп + Eк майже не змінюється.` },
    { id: 'bot', kind: 'decor', sprite: 'robot', x: 9, y: 18, light: 'red', title: 'Робот-ліфтер', text: '«Ліфт зламався, тому всі стрибають на батуті. Я теж хотів, але в мене немає колін.»' },
    { id: 'tank', kind: 'decor', sprite: 'tank', x: 18, y: 18, title: 'Бак', text: 'За плазмою. Хтось дуже не хотів, щоб його чіпали.' },
    { id: 'p1', kind: 'decor', sprite: 'porthole', x: 9, y: 14, wall: true },
    { id: 'p2', kind: 'decor', sprite: 'porthole', x: 15, y: 10, wall: true },
    { id: 'p3', kind: 'decor', sprite: 'porthole', x: 5, y: 2, wall: true },
    { id: 'l1', kind: 'decor', sprite: 'lamp', x: 10, y: 16, wall: true, light: 'cyan' },
    { id: 'l2', kind: 'decor', sprite: 'lamp', x: 3, y: 8, wall: true, light: 'amber' },
    { id: 'l3', kind: 'decor', sprite: 'lamp', x: 17, y: 7, wall: true, light: 'cyan' },
    { id: 'pp', kind: 'decor', sprite: 'pipes', x: 1, y: 14, wall: true },
    { id: 'fresco', kind: 'fresco', x: 14, y: 14, wall: true,
      text: `Голо-плакат: ящик на високій полиці і три множники: «<b>маса × 10 × висота</b>». Внизу дрібно: «висоту рахуй від дна».` },
    { id: 'crack', kind: 'crack', x: 7, y: 14, wall: true },
  ],
  cat: 'Ньютон сидить на найвищій полиці. Його потенціальна енергія величезна, а бажання злазити нульове.',
};

// ---------- Відсік 4: Розгінний тунель ----------
const tunnelFric = [[5, 4], [5, 6], [5, 8], [10, 6], [10, 8], [10, 10], [10, 12], [20, 10], [20, 12], [20, 14], [20, 16]];
const tunnel = {
  name: 'Розгінний тунель',
  intro: 'Тут розганяють зонди й дрони. Що більша швидкість, то більша кінетична енергія, причому швидкість іде в квадраті. Десь угорі мерехтить фіолетове світло.',
  map: [
    wall(36),
    blank(36), blank(36), blank(36),
    '#####' + '.'.repeat(30) + '#',
    '#.....#...#...#..-----' + '.'.repeat(13) + '#',
    blank(36), blank(36), blank(36), blank(36), blank(36), blank(36),
    '#' + '.'.repeat(7) + '^^^^' + '....' + '^'.repeat(7) + '.S' + '.'.repeat(10) + '#',
    wall(36),
  ],
  entry: [2, 12],
  lifts: [{ x: 16, y: 12, w: 2, dx: 4, dy: 0, period: 3.4 }],
  catSpots: [[6, 12], [26, 12], [30, 12]],
  params(rng) {
    const m = pick(rng, [2, 4, 5, 8, 10]);
    const v = pick(rng, [2, 4, 6, 10]);
    const M = pick(rng, [2, 4, 8, 50]);
    const v2 = pick(rng, [2, 3, 4, 5, 10]);
    const mm = pick(rng, [20, 40, 50]);
    const [hh, vv] = pick(rng, tunnelFric);
    return { m, v, Ek: (m * v * v) / 2, M, v2, E2: (M * v2 * v2) / 2, mm, hh, vv, Atr: mm * (G * hh - (vv * vv) / 2) };
  },
  objects: (p) => [
    { id: 'door', kind: 'door', x: 33, y: 12, w: 2, door: 'ai',
      questions: [
        { kind: 'num', unit: 'Дж', answer: p.Ek,
          text: 'ШІ-ядро питає: яку кінетичну енергію має зонд у розгінному каналі?',
          hint: `${F('Eк = m·v² / 2')} = ${p.m} · ${p.v}² / 2` },
        { kind: 'num', unit: 'м/с', answer: p.v2,
          text: `Друге питання ШІ: дрон масою <b>${p.M} кг</b> має кінетичну енергію <b>${n(p.E2)} Дж</b>. З якою швидкістю він летить?`,
          hint: `${F('v = √(2·Eк / m)')} = √(2 · ${n(p.E2)} / ${p.M})` },
      ] },
    { id: 'mythic', kind: 'mythic', door: 'portal', badge: 'joule', x: 2, y: 3, w: 2,
      given: [`m = ${p.mm} кг`, `h = ${p.hh} м`, `v = ${p.vv} м/с`, 'g = 10 Н/кг'],
      questions: [{
        kind: 'num', unit: 'Дж', answer: p.Atr,
        text: `Вантажний модуль масою <b>${p.mm} кг</b> з’їжджає з пандуса висотою <b>${p.hh} м</b> без початкової швидкості. Унизу його швидкість <b>${p.vv} м/с</b>. Яку роботу виконала сила тертя? Вкажи модуль.`,
        hint: `${F('|Aтр| = m·g·h − m·v²/2')} = ${p.mm}·10·${p.hh} − ${p.mm}·${p.vv}²/2`,
      }] },
    { id: 'log', kind: 'hint', sprite: 'terminal', x: 3, y: 12, light: 'cyan',
      title: 'Бортовий журнал: Кінетична енергія',
      text: `Кожне тіло, що рухається, має <b>кінетичну енергію</b>:<div class="formula">Eк = m · v² / 2</div>m — маса (кг), v — швидкість (м/с).<br>Удвічі швидше означає учетверо більше енергії!` },
    { id: 'probe', kind: 'hint', sprite: 'holo', x: 13, y: 12, light: 'cyan',
      title: 'Зонд у розгінному каналі',
      text: `Табло: «Маса зонда <b>${p.m} кг</b>. Швидкість <b>${p.v} м/с</b>.»` },
    { id: 'ai', kind: 'hint', sprite: 'terminal', x: 29, y: 12, light: 'green',
      title: 'Журнал ШІ: швидкість з енергії',
      text: `Якщо відомі енергія і маса, швидкість знаходять так:<div class="formula">v = √(2 · Eк / m)</div>Приклад: Eк = 100 Дж, m = 8 кг → v = √25 = 5 м/с.` },
    { id: 'box', kind: 'hint', sprite: 'battery_big', x: 19, y: 4, light: 'violet',
      title: 'Чорна скринька',
      text: `Запис інженера: «Коли модуль їде з тертям, не вся потенціальна енергія стає кінетичною. Різниця йде в тепло, і це і є робота тертя:<div class="formula">|A<sub>тр</sub>| = Eп − Eк = m·g·h − m·v²/2</div>Портал ліворуч перевіряє саме це. Одна спроба.»` },
    { id: 'cr', kind: 'decor', sprite: 'crate_s', x: 5, y: 12, title: 'Зонди в коробці', text: 'Запасні зонди. Кожен важить кілька кілограмів, а на розгоні отримує сотні джоулів.' },
    { id: 'bot', kind: 'decor', sprite: 'robot', x: 27, y: 12, light: 'red', title: 'Робот-диспетчер', text: '«Батут перед тобою кидає аж під стелю. Звідти можна дістатися до чорної скриньки. А далі… тільки для сміливих.»' },
    { id: 'tank', kind: 'decor', sprite: 'tank', x: 31, y: 12, title: 'Бак', text: 'Паливо для розгону. Хімічна енергія → кінетична.' },
    { id: 'dish', kind: 'decor', sprite: 'dish', x: 14, y: 4, title: 'Антена', text: 'Ловить сигнал із Землі. Сьогодні там показують фізику.' },
    { id: 'p1', kind: 'decor', sprite: 'porthole', x: 8, y: 7, wall: true },
    { id: 'p2', kind: 'decor', sprite: 'porthole', x: 18, y: 8, wall: true },
    { id: 'p3', kind: 'decor', sprite: 'porthole', x: 30, y: 6, wall: true },
    { id: 'l1', kind: 'decor', sprite: 'lamp', x: 3, y: 9, wall: true, light: 'cyan' },
    { id: 'l2', kind: 'decor', sprite: 'lamp', x: 13, y: 2, wall: true, light: 'amber' },
    { id: 'l3', kind: 'decor', sprite: 'lamp', x: 27, y: 9, wall: true, light: 'cyan' },
    { id: 'sc', kind: 'decor', sprite: 'screen', x: 23, y: 9, wall: true, light: 'green' },
    { id: 'fresco', kind: 'fresco', x: 14, y: 9, wall: true,
      text: `Голо-плакат: дрон зі слідом швидкості. Підпис: «<b>Швидкість у квадрат, помнож на масу і поділи на два</b>».` },
    { id: 'crack', kind: 'crack', x: 33, y: 9, wall: true },
  ],
  cat: 'Ньютон у скафандрі сидить біля антени й робить вигляд, що ловить сигнал. Насправді він ловить уявну мишу.',
};

// ---------- Відсік 5: Реактор ----------
const reactor = {
  name: 'Реактор',
  intro: 'Серце станції. Енергія не зникає й не з’являється з нізвідки, вона лише переходить з одного виду в інший. Доведи це реакторній печаті.',
  map: [
    wall(30),
    blank(30), blank(30), blank(30), blank(30), blank(30), blank(30),
    '#' + '.'.repeat(10) + '----' + '.'.repeat(14) + '#',
    blank(30), blank(30),
    '#' + '.'.repeat(5) + '---' + '.'.repeat(20) + '#',
    blank(30),
    '#' + '.'.repeat(9) + '^'.repeat(8) + '.'.repeat(11) + '#',
    wall(30),
  ],
  entry: [2, 12],
  lifts: [{ x: 10, y: 12, w: 2, dx: 6, dy: 0, period: 3.8 }],
  catSpots: [[4, 12], [20, 12], [28, 12]],
  params(rng) {
    const m = pick(rng, [2, 4, 5, 10]);
    const h = pick(rng, [5, 20, 45]);
    return { m, h, Ep: m * G * h, v: Math.sqrt(2 * G * h) };
  },
  objects: (p) => [
    { id: 'door', kind: 'door', x: 22, y: 12, w: 6, door: 'core',
      given: [`m = ${p.m} кг`, `h = ${p.h} м`, 'g = 10 Н/кг'],
      questions: [
        { kind: 'num', unit: 'Дж', answer: p.Ep, found: 'E<sub>п</sub>',
          text: `Паливна капсула масою <b>${p.m} кг</b> висить над дном реактора на висоті <b>${p.h} м</b>. Яка її потенціальна енергія?`,
          hint: `${F('Eп = m·g·h')} = ${p.m} · 10 · ${p.h}` },
        { kind: 'num', unit: 'Дж', answer: p.Ep, found: 'E<sub>к</sub>',
          text: 'Капсулу відпускають. Яку кінетичну енергію вона матиме біля самого дна? Опором знехтуй.',
          hint: 'Закон збереження: уся потенціальна енергія перейшла в кінетичну, Eк = Eп.' },
        { kind: 'num', unit: 'м/с', answer: p.v, found: 'v',
          text: 'З якою швидкістю капсула торкнеться дна?',
          hint: `${F('v = √(2·Eк / m)')} = √(2 · ${p.Ep} / ${p.m}), або ${F('v = √(2·g·h)')}` },
      ] },
    { id: 'law', kind: 'hint', sprite: 'holo', x: 3, y: 12, light: 'cyan',
      title: 'Голограма: закон збереження',
      text: `<b>Закон збереження механічної енергії:</b> якщо немає тертя й опору,<div class="formula">Eп + Eк = const</div>Тіло падає: Eп зменшується, Eк зростає на стільки ж. Біля дна <b>Eк = Eп</b> з висоти.` },
    { id: 'caps', kind: 'hint', sprite: 'terminal', x: 7, y: 9, light: 'amber',
      title: 'Пульт капсули',
      text: `«Паливна капсула. Маса <b>${p.m} кг</b>. Висота над дном реактора <b>${p.h} м</b>.»` },
    { id: 'speed', kind: 'hint', sprite: 'battery_big', x: 12, y: 6, light: 'green',
      title: 'Реакторний журнал',
      text: `Як знайти швидкість біля дна:<div class="formula">m·g·h = m·v²/2</div>Маса скорочується, тож <div class="formula">v = √(2·g·h)</div>Наприклад, з 5 м: v = √100 = 10 м/с.` },
    { id: 'bot', kind: 'decor', sprite: 'robot', x: 19, y: 12, light: 'red', title: 'ШІ-асистент «Дельта»', text: '«Вітаю, паладине. Я проаналізував 10⁹ варіантів і в усіх енергія зберігається. Окрім того, де хтось забув про тертя.»' },
    { id: 'tank', kind: 'decor', sprite: 'tank', x: 28, y: 12, title: 'Резервний бак', text: 'Резерв реактора. Не відкривати без фізика.' },
    { id: 'pl', kind: 'decor', sprite: 'plant_s', x: 1, y: 12, title: 'Оранжерея', text: 'Рослинка під куполом. Вона перетворює енергію світла на хімічну. Найтихіший реактор станції.' },
    { id: 'p1', kind: 'decor', sprite: 'porthole', x: 4, y: 4, wall: true },
    { id: 'p2', kind: 'decor', sprite: 'porthole', x: 16, y: 3, wall: true },
    { id: 'p3', kind: 'decor', sprite: 'porthole', x: 25, y: 4, wall: true },
    { id: 'l1', kind: 'decor', sprite: 'lamp', x: 9, y: 6, wall: true, light: 'cyan' },
    { id: 'l2', kind: 'decor', sprite: 'lamp', x: 21, y: 8, wall: true, light: 'amber' },
    { id: 'sc', kind: 'decor', sprite: 'screen', x: 17, y: 9, wall: true, light: 'green' },
    { id: 'fresco', kind: 'fresco', x: 2, y: 8, wall: true,
      text: `Голо-плакат: капсула падає, стовпчик Eп тане, а стовпчик Eк росте. Підпис: «<b>Скільки втратила висота, стільки отримала швидкість</b>».` },
    { id: 'crack', kind: 'crack', x: 27, y: 9, wall: true },
  ],
  cat: 'Ньютон сидить на реакторній печаті й гріється. Він вірить у тебе. Мабуть.',
};

export const LEVEL3 = {
  id: 3,
  title: 'Енергія',
  subtitle: 'Робота · Потужність · Енергія',
  desc: 'Космічна станція «Дельта-3». Цього разу справжній платформер: бігай, стрибай, катайся на платформах. Десь угорі ховається міфічний портал.',
  tag: 'Платформер у космосі',
  engine: 'platform',
  isNew: true,
  theme: 'space',
  rooms: [dock, power, shaft, tunnel, reactor],
  bonus: {
    rare: ['card', 'barrier', 'chip', 'battery'],
    legendary: ['jetpack', 'thrusters', 'warp'],
    weights: { card: 0.6 },
    legendaryChance: 0.25,
  },
  mythicReward: ['card', 'singularity'],
  mythicBadge: 'joule',
  winIcon: 'rocket',
  inv: { key: ['card', 'Картка доступу'], shield: ['barrier', 'Енергощит'], scroll: ['chip', 'Чип ШІ'], boots: ['thrusters', 'Прискорювачі'], jet: ['jetpack', 'Джетпак'] },
  words: {
    hall: 'Відсік',
    key: 'Відчинити карткою доступу',
    scroll: 'Вставити чип ШІ-підказки',
    scrollHint: 'Чип ШІ',
    shieldAbsorb: 'Неправильно, але <b>енергощит</b> поглинув штраф.',
    keyDone: 'Картка пискнула, люк відчинився.',
    giveUp: 'Шлюз терпіння зглянувся.',
    patienceNow: ' Шлюз терпіння тепер пропустить зі штрафом.',
    sage: 'ШІ задоволений: з першої спроби! Друге питання пропущено.',
    doorK: 'Двері · відсік',
    leave: 'Відійти й пошукати підказки',
    opened: 'Прохід відкрито!',
    invHint: 'Бонуси з’являться після перших дверей',
    chestTitle: 'Схованка за панеллю',
    chestK: 'Запаси станції',
    catKicker: 'Мешканець станції',
    catTitle: 'Кіт Ньютон у скафандрі',
    catOk: 'Погладити шолом і бігти далі',
    catGift: 'Ньютон муркнув у шоломі й підсунув тобі <b>енергощит</b>. Схоже, ти йому сподобався. Наступна помилка без штрафу.',
    frescoTitle: 'Згаслий голо-плакат',
    frescoFixK: 'Маляр-Штукатур',
    frescoFix: 'Голограма ледь мерехтить, проектор вкрився пилом. Але ти знаєш, як повернути їй кольори.',
    frescoBtn: 'Відновити голограму',
    frescoOnK: 'Відновлений плакат',
    frescoOnT: 'Таємний напис',
    frescoNo: 'Колись тут світився плакат з написом, але проектор згас. Розібрати нічого не вдається.<br><span class="dim">Маляр-Штукатур зміг би його відновити.</span>',
    crackTitle: 'Тріснута панель',
    crackFix: 'Шви панелі розійшлися, а крізь щілину щось блимає жовтим. Для зварювальника це п’ять секунд роботи.',
    crackBtn: 'Розварити панель',
    crackNo: 'Крізь щілину щось блимає, але панель міцно приварена.<br><span class="dim">Без Зварювальника-Муляра її не відкрити.</span>',
    crackEmpty: 'Порожня ніша',
    hurt: 'Обпікся! +5 с',
    mythicLost: 'Портал згас',
  },
  win: { title: 'Реактор запущено!', text: 'Станція «Дельта-3» сяє. Орден визнає тебе магістром енергії.' },
};
