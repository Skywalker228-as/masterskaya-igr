// Данные конструктора: кубики, предметы, герои, правила, готовые игры.
const W = 24, D = 24, H = 14;
const cellIndex = (x, y, z) => x + z * W + y * W * D;
const inWorld = (x, y, z) => x >= 0 && z >= 0 && y >= 0 && x < W && z < D && y < H;

// kind: solid (по умолчанию), clear (прозрачный), liquid (жидкость)
const BLOCKS = [null,
  { id: 1, name: 'Трава', top: '#74cc55', side: '#a9713f', pat: 'grass' },
  { id: 2, name: 'Земля', top: '#a9713f', side: '#a9713f', pat: 'dots' },
  { id: 3, name: 'Песок', top: '#ffdf8e', side: '#f7cf74', pat: 'dots' },
  { id: 4, name: 'Камень', top: '#a7b0bf', side: '#98a2b3', pat: 'stone' },
  { id: 5, name: 'Бревно', top: '#e0b070', side: '#8d5a34', pat: 'log' },
  { id: 6, name: 'Доски', top: '#e6a95c', side: '#dc9c4e', pat: 'plank' },
  { id: 7, name: 'Листва', top: '#3fae55', side: '#38a04d', pat: 'leaf' },
  { id: 8, name: 'Кирпич', top: '#e2714f', side: '#d9633f', pat: 'brick' },
  { id: 9, name: 'Снег', top: '#ffffff', side: '#eaf4ff', pat: 'plain' },
  { id: 10, name: 'Лёд', top: '#a8e6ff', side: '#93dcfb', pat: 'shine', kind: 'clear', alpha: .8 },
  { id: 11, name: 'Стекло', top: '#d8f6ff', side: '#d8f6ff', pat: 'shine', kind: 'clear', alpha: .45 },
  { id: 12, name: 'Вода', top: '#3aa7f0', side: '#3aa7f0', pat: 'wave', kind: 'liquid', alpha: .75 },
  { id: 13, name: 'Лава', top: '#ff6a1f', side: '#ff5a12', pat: 'lava', kind: 'liquid', glow: 1 },
  { id: 14, name: 'Красный', top: '#ff5b5b', side: '#f44a4a', pat: 'plain' },
  { id: 15, name: 'Жёлтый', top: '#ffd23e', side: '#fbc62a', pat: 'plain' },
  { id: 16, name: 'Синий', top: '#4a8bff', side: '#3b7cf2', pat: 'plain' },
  { id: 17, name: 'Розовый', top: '#ff8fc7', side: '#f97fbb', pat: 'plain' },
  { id: 18, name: 'Лампа', top: '#fff3a8', side: '#ffeb8a', pat: 'lamp', glow: 1 },
];
const isLiquid = b => b === 12 || b === 13;
const isClear = b => b === 10 || b === 11 || b === 12;

// Предметы и жители. group: thing | life | genre. hp — сколько попаданий выдерживает
const THINGS = {
  start: { name: 'Старт', group: 'thing', one: 1, tip: 'Здесь появится герой' },
  coin: { name: 'Монета', group: 'thing', tip: 'Герой собирает монеты' },
  flag: { name: 'Финиш', group: 'thing', tip: 'Сюда нужно дойти' },
  heart: { name: 'Сердечко', group: 'thing', tip: 'Добавляет одну жизнь' },
  key: { name: 'Ключ', group: 'thing', tip: 'Открывает дверь' },
  door: { name: 'Дверь', group: 'thing', tip: 'Откроется, если есть ключ' },
  spring: { name: 'Батут', group: 'thing', tip: 'Подбрасывает высоко вверх' },
  portal: { name: 'Телепорт', group: 'thing', tip: 'Поставь два: войдёшь в один, выйдешь из другого' },
  spikes: { name: 'Колючки', group: 'thing', tip: 'Осторожно, колется' },
  target: { name: 'Мишень', group: 'genre', hp: 1, tip: 'В неё нужно попасть' },
  crystal: { name: 'Кристалл', group: 'genre', one: 1, tip: 'Его нужно защищать от монстров' },
  nest: { name: 'Гнездо', group: 'genre', hp: 6, tip: 'Из него выбегают монстры' },
  gate: { name: 'Ворота гонки', group: 'genre', tip: 'Проезжай их по порядку' },
  rival: { name: 'Соперник', group: 'genre', one: 1, tip: 'Едет через ворота наперегонки с тобой' },
  ball: { name: 'Мяч', group: 'genre', tip: 'Толкай его героем' },
  goal: { name: 'Футбольные ворота', group: 'genre', tip: 'Закати сюда мяч' },
  walker: { name: 'Бродяга', group: 'life', hp: 2, tip: 'Ходит туда и обратно' },
  chaser: { name: 'Догоняла', group: 'life', hp: 2, tip: 'Бежит за героем' },
  bot: { name: 'Робот-кидала', group: 'life', hp: 3, tip: 'Стоит на месте и кидает шарики' },
  boss: { name: 'Босс', group: 'life', hp: 10, tip: 'Большой и сильный. Нужно много попаданий' },
  chick: { name: 'Цыплёнок', group: 'life', friend: 1, tip: 'Друг. Нажми на него, чтобы научить говорить' },
  cat: { name: 'Котёнок', group: 'life', friend: 1, tip: 'Друг. Нажми на него, чтобы научить говорить' },
  owl: { name: 'Сова', group: 'life', friend: 1, tip: 'Друг. Нажми на неё, чтобы научить говорить' },
};
const PHRASES = ['Привет! Давай дружить!', 'Собери все монеты!', 'Ищи ключ на горе.', 'Осторожно, там лава!', 'Финиш уже близко!', 'Прыгай на батут!', 'Ты молодец!', 'Не упади в море!', 'Построй мне домик!', 'Береги кристалл!'];

const HEROES = {
  fox: { name: 'Лисёнок', c: '#ff8a3c' }, cat: { name: 'Кот', c: '#8f9bb3' }, bunny: { name: 'Зайка', c: '#f3e9ff' },
  bear: { name: 'Мишка', c: '#a86b3c' }, robot: { name: 'Робот', c: '#46c7c7' }, dino: { name: 'Динозаврик', c: '#58c464' },
  kid: { name: 'Ребёнок', c: '#ffd3ad' }, knight: { name: 'Рыцарь', c: '#b8c4d6' },
};
const HERO_COLORS = ['#ff8a3c', '#ff5b6e', '#ff8fc7', '#a86bff', '#4a8bff', '#46c7c7', '#58c464', '#ffd23e', '#a86b3c', '#8f9bb3', '#f3e9ff', '#39415a'];
const WEARS = { none: 'Без наряда', crown: 'Корона', cap: 'Кепка', cape: 'Плащ', bag: 'Рюкзак' };
const SPEEDS = [{ v: 3.3, name: 'Медленно' }, { v: 5, name: 'Обычно' }, { v: 7.5, name: 'Быстро' }];
const JUMPS = [{ v: 1.35, name: 'Низко' }, { v: 2.35, name: 'Обычно' }, { v: 4.3, name: 'Высоко' }];

// Игрушечные метатели, транспорт и камера
const SHOTS = { none: { name: 'Ничем' }, paint: { name: 'Краскомёт', c: '#ff4fa3', tip: 'Краскомёт. Красит кубики' }, water: { name: 'Водомёт', c: '#2f9df4', tip: 'Водомёт. Отталкивает монстров и тушит лаву' }, snow: { name: 'Снежкомёт', c: '#ffffff', tip: 'Снежкомёт. Замораживает монстров' } };
const RIDES = { none: { name: 'Пешком' }, car: { name: 'Машинка', tip: 'Машинка. Едет очень быстро' }, jet: { name: 'Ранец', tip: 'Ракетный ранец. Держи кнопку прыжка и лети' } };
const VIEWS = { back: { name: 'Сзади' }, top: { name: 'Сверху' }, eyes: { name: 'Глазами героя' } };
const MOODS = {
  day: { name: 'День', top: '#2f9df4', bot: '#c9efff', sea: '#28a8dc', hemi: .66, sun: .42, sunC: '#fff6de', ground: '#cfe3c0' },
  sunset: { name: 'Закат', top: '#6a4fc0', bot: '#ffb27a', sea: '#5a6fc4', hemi: .62, sun: .6, sunC: '#ffb980', ground: '#d8a3a3' },
  night: { name: 'Ночь', top: '#0f1c4d', bot: '#3c5599', sea: '#1c3a7c', hemi: .5, sun: .3, sunC: '#b9ccff', ground: '#5f73b0' },
  candy: { name: 'Сказка', top: '#ff9ad0', bot: '#fff0c9', sea: '#8fdcd2', hemi: .7, sun: .36, sunC: '#fff', ground: '#ffd3ee' },
};
const WEATHER = { none: 'Ясно', rain: 'Дождь', snow: 'Снег' };
const TUNES = { none: 'Тишина', happy: 'Весёлая', calm: 'Спокойная', brave: 'Приключение', secret: 'Тайна' };

// Правила: «когда» и «то»
const WHENS = {
  coin: { t: 'взял монету', i: 'e:coin' }, allCoins: { t: 'собрал все монеты', i: 'v:allcoins' }, flag: { t: 'дошёл до финиша', i: 'e:flag' },
  monster: { t: 'задел монстра или его шарик', i: 'e:walker' }, stomp: { t: 'прыгнул на монстра', i: 'v:stomp' }, danger: { t: 'задел лаву или колючки', i: 'b:13' },
  sea: { t: 'упал в море', i: 'v:sea' }, key: { t: 'взял ключ', i: 'e:key' }, friend: { t: 'подошёл к другу', i: 'e:chick' },
  hit: { t: 'сбил цель или монстра', i: 'e:target' }, allHits: { t: 'сбил все цели и монстров', i: 'v:allhits' }, crystal: { t: 'потерял кристалл', i: 'e:crystal' },
  allGates: { t: 'проехал все ворота', i: 'e:gate' }, rival: { t: 'отстал от соперника', i: 'e:rival' }, goal: { t: 'забил гол', i: 'e:goal' }, points: { t: 'набрал нужные очки', i: 'v:points' },
  spring: { t: 'прыгнул на батут', i: 'e:spring' }, timeUp: { t: 'время вышло', i: 'v:clock' }, start: { t: 'игра началась', i: 'v:play' },
};
const THENS = {
  point: { t: 'плюс одно очко', i: 'v:point' },
  win: { t: 'победа', i: 'v:win' }, hurt: { t: 'минус сердечко', i: 'v:hurt' }, heal: { t: 'плюс сердечко', i: 'e:heart' },
  lose: { t: 'проигрыш', i: 'v:lose' }, home: { t: 'вернуться на старт', i: 'e:start' }, fireworks: { t: 'салют', i: 'v:fire' },
  superjump: { t: 'суперпрыжок на 8 секунд', i: 'v:jump' }, fast: { t: 'бежать быстрее 8 секунд', i: 'v:fast' }, giant: { t: 'стать великаном', i: 'v:giant' },
  openDoors: { t: 'двери открываются', i: 'e:door' }, noMonsters: { t: 'монстры исчезают', i: 'v:nomonster' }, night: { t: 'наступает ночь', i: 'v:night' },
};
const DEFAULT_RULES = [['flag', 'win'], ['monster', 'hurt'], ['danger', 'hurt'], ['sea', 'hurt']];

const NAME_A = ['Весёлый', 'Тайный', 'Прыгучий', 'Храбрый', 'Волшебный', 'Сонный', 'Быстрый', 'Радужный', 'Ледяной', 'Золотой'];
const NAME_B = ['остров', 'поход', 'замок', 'лес', 'город', 'мир', 'лабиринт', 'клад', 'берег', 'день'];
const pick = a => a[Math.floor(Math.random() * a.length)];
const randomName = () => pick(NAME_A) + ' ' + pick(NAME_B);
const newId = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function emptyGame(name) {
  return {
    id: newId(), name: name || randomName(), blocks: new Uint8Array(W * D * H), ents: [],
    hero: { kind: 'fox', color: HEROES.fox.c, wear: 'none', speed: 1, jump: 1, shot: 'none', ride: 'none', view: 'back' },
    mood: 'day', weather: 'none', music: 'happy', hearts: 3, time: 0, need: 5, build: false,
    rules: DEFAULT_RULES.map(r => r.slice()), at: Date.now(),
  };
}
// Кубики хранятся короткой строкой: «сколько раз, какой кубик»
function packGame(g) {
  const out = []; let i = 0; const b = g.blocks;
  while (i < b.length) { let n = 1; while (i + n < b.length && b[i + n] === b[i]) n++; out.push(n.toString(36) + '.' + b[i].toString(36)); i += n; }
  return { ...g, blocks: out.join(' ') };
}
function unpackGame(p) {
  const g = emptyGame('Игра'), num = (v, a, b, d) => Number.isFinite(+v) ? Math.min(b, Math.max(a, Math.round(+v))) : d;
  if (!p || typeof p.blocks !== 'string') throw new Error('bad game');
  let i = 0;
  for (const s of p.blocks.split(' ')) { const [n, v] = s.split('.').map(x => parseInt(x, 36)); if (!(n > 0) || !BLOCKS[v] && v !== 0) throw new Error('bad blocks'); g.blocks.fill(v, i, i + n); i += n; }
  if (typeof p.id === 'string' && /^g[a-z0-9]{4,24}$/.test(p.id)) g.id = p.id;
  g.name = String(p.name || 'Игра').slice(0, 30);
  g.ents = (Array.isArray(p.ents) ? p.ents : []).filter(e => e && Object.hasOwn(THINGS, e.t) && inWorld(e.x, e.y, e.z)).slice(0, 400)
    .map(e => { const o = { t: e.t, x: e.x | 0, y: e.y | 0, z: e.z | 0 }; if (e.say) o.say = String(e.say).slice(0, 80); return o; });
  const h = p.hero || {}, has = (o, k, d) => Object.hasOwn(o, k) ? k : d;
  g.hero = { kind: has(HEROES, h.kind, 'fox'), color: /^#[0-9a-f]{6}$/i.test(h.color) ? h.color : HEROES.fox.c, wear: has(WEARS, h.wear, 'none'), speed: num(h.speed, 0, 2, 1), jump: num(h.jump, 0, 2, 1), shot: has(SHOTS, h.shot, 'none'), ride: has(RIDES, h.ride, 'none'), view: has(VIEWS, h.view, 'back') };
  g.mood = has(MOODS, p.mood, 'day'); g.weather = has(WEATHER, p.weather, 'none'); g.music = has(TUNES, p.music, 'happy');
  g.hearts = num(p.hearts, 1, 5, 3); g.time = num(p.time, 0, 600, 0); g.need = num(p.need, 1, 50, 5); g.build = !!p.build; g.at = +p.at || Date.now();
  g.rules = (Array.isArray(p.rules) ? p.rules : []).filter(r => r && Object.hasOwn(WHENS, r[0]) && Object.hasOwn(THENS, r[1])).slice(0, 20).map(r => [r[0], r[1]]);
  return g;
}

// ---- Помощники для сборки миров ----
function builder(g) {
  const set = (x, y, z, b) => { if (inWorld(x, y, z)) g.blocks[cellIndex(x, y, z)] = b; };
  const api = {
    set,
    fill(x0, y0, z0, x1, y1, z1, b) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, y, z, b); return api; },
    put(t, x, y, z, say) { const e = { t, x, y, z }; if (say) e.say = say; g.ents.push(e); return api; },
    island(m = 1) {
      for (let z = m; z < D - m; z++) for (let x = m; x < W - m; x++) {
        const dx = Math.abs(x - 11.5) / (11.5 - m + .5), dz = Math.abs(z - 11.5) / (11.5 - m + .5), r = Math.pow(dx, 4) + Math.pow(dz, 4);
        if (r > 1.02) continue;
        set(x, 0, z, r > .62 ? 3 : 2); if (r <= .62) set(x, 1, z, 1);
      } return api;
    },
    stamp(name, x, y, z) { for (const [dx, dy, dz, b] of STAMPS[name].cells) set(x + dx, y + dy, z + dz, b); return api; },
  };
  return api;
}
function cellsOf(fn) { const m = new Map(); fn((x, y, z, b) => m.set(x + ',' + y + ',' + z, [x, y, z, b])); return [...m.values()]; }
const STAMPS = {
  tree: { name: 'Дерево', cells: cellsOf(s => { for (let y = 2; y < 5; y++) for (let x = -1; x < 2; x++) for (let z = -1; z < 2; z++) if (y < 4 || !(x && z)) s(x, y, z, 7); for (let y = 0; y < 3; y++) s(0, y, 0, 5); }) },
  house: { name: 'Домик', cells: cellsOf(s => {
    for (let y = 0; y < 3; y++) for (let x = -2; x < 3; x++) for (let z = -2; z < 3; z++) s(x, y, z, Math.abs(x) === 2 || Math.abs(z) === 2 ? (Math.abs(x) === 2 && Math.abs(z) === 2 ? 5 : 6) : 0);
    s(0, 0, 2, 0); s(0, 1, 2, 0); s(-2, 1, 0, 11); s(2, 1, 0, 11);
    for (let i = 0; i < 3; i++) for (let x = -2 + i; x < 3 - i; x++) for (let z = -2 + i; z < 3 - i; z++) s(x, 3 + i, z, 8);
  }) },
  tower: { name: 'Башня', cells: cellsOf(s => { for (let y = 0; y < 5; y++) for (let x = -1; x < 2; x++) for (let z = -1; z < 2; z++) s(x, y, z, 4); for (const x of [-1, 1]) for (const z of [-1, 1]) s(x, 5, z, 4); }) },
  stairs: { name: 'Лестница', cells: cellsOf(s => { for (let i = 0; i < 4; i++) for (let y = 0; y <= i; y++) for (let z = 0; z < 2; z++) s(i, y, z, 6); }) },
  bridge: { name: 'Мостик', cells: cellsOf(s => { for (let x = 0; x < 6; x++) for (let z = 0; z < 2; z++) s(x, 0, z, 6); }) },
  pond: { name: 'Пруд', cells: cellsOf(s => { for (let x = -2; x < 3; x++) for (let z = -1; z < 2; z++) s(x, -1, z, 12); }), sink: 1 },
  hill: { name: 'Горка', cells: cellsOf(s => { for (let y = 0; y < 3; y++) for (let x = -3 + y; x < 4 - y; x++) for (let z = -3 + y; z < 4 - y; z++) s(x, y, z, 1); }) },
  castle: { name: 'Ворота', cells: cellsOf(s => { for (const a of [-3, 2]) for (let y = 0; y < 5; y++) for (let x = a; x < a + 2; x++) for (let z = 0; z < 2; z++) s(x, y, z, 4); for (let x = -1; x < 2; x++) for (let z = 0; z < 2; z++) s(x, 3, z, 4); s(-3, 5, 0, 14); s(3, 5, 0, 14); }) },
};

const TEMPLATES = {
  shooter: { name: 'Шутер', genre: 1, text: 'Сбей все цели краской', make() {
    const g = emptyGame('Битва красок'), b = builder(g); Object.assign(g.hero, { kind: 'cat', color: '#8f9bb3', wear: 'cap', shot: 'paint' }); g.music = 'brave'; g.hearts = 5;
    g.rules = [['allHits', 'win'], ['monster', 'hurt'], ['sea', 'hurt']];
    b.island().put('start', 11, 2, 20).fill(6, 2, 14, 9, 3, 14, 9).fill(14, 2, 14, 17, 3, 14, 9).fill(10, 2, 9, 13, 3, 9, 9).fill(4, 2, 8, 4, 3, 11, 9).fill(19, 2, 8, 19, 3, 11, 9).fill(10, 2, 4, 13, 2, 5, 9);
    for (const [x, y, z] of [[7, 4, 14], [16, 4, 14], [11, 4, 9], [5, 2, 6], [18, 2, 6]]) b.put('target', x, y, z);
    return b.put('bot', 11, 3, 4).put('walker', 8, 2, 11).put('walker', 15, 2, 11).put('heart', 12, 2, 7), g; } },
  defense: { name: 'Защита', genre: 1, text: 'Спаси кристалл от монстров', make() {
    const g = emptyGame('Снежная крепость'), b = builder(g); b.island(); g.blocks.forEach((v, i) => { if (v === 1) g.blocks[i] = 9; }); Object.assign(g.hero, { kind: 'bear', color: '#a86b3c', wear: 'cape', shot: 'snow' }); g.weather = 'snow'; g.music = 'brave'; g.time = 60; g.hearts = 5;
    g.rules = [['timeUp', 'win'], ['crystal', 'lose'], ['monster', 'hurt'], ['sea', 'hurt']];
    b.put('crystal', 11, 2, 14).put('start', 11, 2, 17).put('nest', 5, 2, 5).put('nest', 18, 2, 5).fill(7, 2, 16, 8, 2, 16, 10).fill(14, 2, 16, 15, 2, 16, 10).stamp('tree', 4, 2, 17).stamp('tree', 19, 2, 17).put('heart', 8, 2, 18).put('owl', 14, 2, 18, 'Береги кристалл!'); return g; } },
  race: { name: 'Гонка', genre: 1, text: 'Обгони соперника', make() {
    const g = emptyGame('Большая гонка'), b = builder(g); Object.assign(g.hero, { kind: 'dino', color: '#58c464', wear: 'none', ride: 'car' }); g.music = 'happy';
    g.rules = [['allGates', 'win'], ['rival', 'lose']];
    b.fill(1, 0, 1, 22, 1, 22, 4).fill(6, 1, 6, 17, 1, 17, 1).fill(6, 2, 6, 17, 2, 17, 7).fill(7, 2, 7, 16, 2, 16, 0).stamp('house', 11, 2, 10).stamp('tree', 9, 2, 14).stamp('tree', 15, 2, 14);
    b.fill(0, 0, 0, 23, 2, 0, 14).fill(0, 0, 23, 23, 2, 23, 14).fill(0, 0, 0, 0, 2, 23, 14).fill(23, 0, 0, 23, 2, 23, 14);
    b.put('start', 2, 2, 20).put('rival', 4, 2, 20); for (const [x, z] of [[3, 12], [3, 3], [12, 3], [20, 3], [20, 12], [20, 20], [12, 20]]) b.put('gate', x, 2, z); return g; } },
  football: { name: 'Футбол', genre: 1, text: 'Забей три гола', make() {
    const g = emptyGame('Дворовый футбол'), b = builder(g); Object.assign(g.hero, { kind: 'kid', color: '#ffd3ad', wear: 'cap' }); g.need = 3; g.time = 180;
    g.rules = [['goal', 'point'], ['goal', 'fireworks'], ['points', 'win'], ['timeUp', 'lose']];
    b.fill(3, 0, 2, 20, 1, 21, 1).fill(3, 2, 2, 20, 3, 2, 7).fill(3, 2, 21, 20, 3, 21, 7).fill(3, 2, 2, 3, 3, 21, 7).fill(20, 2, 2, 20, 3, 21, 7);
    return b.put('goal', 11, 2, 4).put('ball', 11, 2, 13).put('start', 11, 2, 17).put('walker', 8, 2, 7).put('chick', 5, 2, 19, 'Ты молодец!'), g; } },
  empty: { name: 'Пустой остров', text: 'Придумай всё сам', make() { const g = emptyGame(); builder(g).island().put('start', 11, 2, 15); return g; } },
  jumps: { name: 'Прыжки', text: 'Прыгай и не упади', make() {
    const g = emptyGame('Прыжки над морем'), b = builder(g); g.hero = { kind: 'bunny', color: '#f3e9ff', wear: 'cape', speed: 1, jump: 1 }; g.music = 'brave';
    b.fill(1, 0, 18, 5, 1, 22, 1).put('start', 3, 2, 20).stamp('tree', 2, 2, 18);
    const p = [[8, 19, 2, 14], [12, 19, 2, 15], [16, 18, 3, 16], [20, 18, 3, 17]];
    for (const [x, z, y, c] of p) b.fill(x, y - 1, z - 1, x + 2, y - 1, z + 1, c).put('coin', x + 1, y, z);
    b.fill(20, 3, 13, 22, 3, 15, 14).put('spring', 21, 4, 13).fill(18, 7, 10, 21, 7, 11, 9).put('coin', 19, 8, 10).put('coin', 21, 8, 11);
    b.fill(14, 6, 10, 15, 6, 11, 17).fill(9, 5, 9, 11, 5, 11, 4).put('walker', 10, 6, 10).put('heart', 9, 6, 9);
    b.fill(5, 5, 9, 6, 5, 10, 15).put('coin', 5, 6, 9).fill(1, 0, 2, 6, 5, 6, 4).fill(1, 5, 2, 6, 5, 6, 1).put('flag', 3, 6, 3).put('owl', 5, 6, 5, 'Финиш уже близко!');
    return g; } },
  treasure: { name: 'Клад', text: 'Найди ключ и сокровище', make() {
    const g = emptyGame('Тайный клад'), b = builder(g); g.hero = { kind: 'fox', color: '#ff8a3c', wear: 'bag', speed: 1, jump: 1 };
    b.island().put('start', 11, 2, 19).stamp('house', 6, 2, 8).put('door', 6, 2, 10).put('flag', 6, 2, 7);
    b.stamp('hill', 17, 2, 8).put('key', 17, 5, 8).stamp('tree', 4, 2, 16).stamp('tree', 19, 2, 16).stamp('tree', 12, 2, 4);
    b.fill(10, 1, 11, 14, 1, 12, 12).put('chick', 13, 2, 17, 'Ищи ключ на горе.').put('walker', 11, 2, 8).put('walker', 17, 2, 14);
    for (const [x, z] of [[4, 13], [8, 15], [15, 17], [19, 12], [13, 9], [9, 5]]) b.put('coin', x, 2, z);
    return g; } },
  maze: { name: 'Лабиринт', text: 'Собери все монеты', make() {
    const g = emptyGame('Хитрый лабиринт'), b = builder(g); g.hero = { kind: 'robot', color: '#46c7c7', wear: 'none', speed: 1, jump: 0 }; g.music = 'secret'; g.time = 180;
    g.rules = [['allCoins', 'win'], ['monster', 'hurt'], ['timeUp', 'lose'], ['sea', 'hurt']];
    const m = ['###########', '#S..#....C#', '#.#.#.###.#', '#.#...#...#', '#.#####.#.#', '#C..#C..#.#', '###.#.###.#', '#.....#..M#', '#.###.#.#.#', '#C#...C.#C#', '###########'];
    m.forEach((r, j) => [...r].forEach((c, i) => { const x = 1 + i * 2, z = 1 + j * 2; b.fill(x, 0, z, x + 1, 1, z + 1, 1); if (c === '#') b.fill(x, 2, z, x + 1, 3, z + 1, 7); else if (c !== '.') b.put({ S: 'start', C: 'coin', M: 'chaser' }[c], x, 2, z); }));
    return g; } },
  city: { name: 'Строй и ломай', text: 'Строить можно прямо в игре', make() {
    const g = emptyGame('Город мастеров'), b = builder(g); g.build = true; g.music = 'calm'; g.hero = { kind: 'kid', color: '#ffd3ad', wear: 'cap', speed: 1, jump: 1 };
    g.rules = [['friend', 'fireworks']];
    b.island().put('start', 11, 2, 17).stamp('house', 6, 2, 7).stamp('tower', 17, 2, 7).stamp('tree', 4, 2, 16).stamp('tree', 18, 2, 17).stamp('pond', 11, 2, 12).put('cat', 9, 2, 16, 'Построй мне домик!').put('chick', 14, 2, 10, 'Ты молодец!');
    return g; } },
};
