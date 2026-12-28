(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  const TILE = 16;
  const VIEW_W = 480;
  const VIEW_H = 270;
  const ZOOM = 2; // камера ближе к героям: целый коэффициент, чтобы пиксели остались чёткими
  const WORLD_W = VIEW_W / ZOOM;
  const WORLD_H = VIEW_H / ZOOM;
  const SPEED = 72;
  const FOLLOWER_GAP = 22;
  // Сглаживание движения пары. Раньше скорость лидера переключалась
  // мгновенно (0 ↔ 72 px/с), а ведомая телепортировалась в точку следа,
  // из-за чего на экране были рывки. Теперь скорость подтягивается к цели
  // экспоненциально, след пишется почти каждый кадр, а ведомая плавно
  // догоняет свою точку.
  const ACCEL = 16;        // 1/с: плавность разгона/торможения лидера
  // Лёд: скорость меняется медленно, поэтому после отпускания клавиш герой
  // ещё немного проскальзывает (≈15 px при 72 px/с), а на развороте его
  // слегка сносит по дуге.
  const ICE_ACCEL = 4.0;   // 1/с: сглаживание скорости на льду (в ~4 раза мягче)
  const ICE_SPEED = SPEED * 1.05; // на льду чуть легче разогнаться
  const ICE_STOP = 1.5;    // px/с: ниже этой скорости проскальзывание затухает
  const FOLLOW_RATE = 26;  // 1/с: насколько шустро ведомая догоняет след
  const TRAIL_STEP = 0.05; // px: минимальный шаг записи следа
  const TRAIL_MAX = 160;   // точек следа: хватает на 22 px даже при 240 Гц
  // Взаимодействия пары: «за ручки» ведёт ведомую рядом, а объятия/поцелуй
  // на время останавливают пару и разворачивают героев друг к другу.
  // Расстояние между героями «за ручки» (в обычном и зимнем наряде): при 14 px
  // фигуры стоят вплотную, их собственные пиксель-арт кисти на боках
  // соприкасаются, поэтому руки выглядят естественно и ничего не нужно
  // дорисовывать поверх спрайтов: никаких вытянутых рукавов и «палок».
  const HOLD_GAP = 14;     // px: расстояние между героями, когда они за ручки
  // В профиль пара стоит в один ряд по глубине (одинаковый x): смотрят
  // вправо — впереди (виден) юноша, влево — впереди (видна) девушка.
  const HOLD_DEPTH = 12;      // px: сдвиг партнёра по глубине в профиль
  const HOLD_SPEED = 0.92; // чуть медленнее идти вдвоём за ручки
  const POSE_HUG = 2.6;    // сек: длительность объятий
  const POSE_KISS = 2.0;   // сек: длительность поцелуя
  const HEART_LIFE = 1.4;  // сек: жизнь сердечка

  const TILE_DEFS = {
    grass: { solid: false },
    path: { solid: false },
    sand: { solid: false },
    water: { solid: true },
    tree: { solid: true },
    flower: { solid: false },
    rock: { solid: true },
    snow: { solid: false },
    snowroad: { solid: false },
    wood: { solid: false },
    wall: { solid: true }
  };

  const cache = {};

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function seeded(seed) {
    let t = seed + 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function speckle(ctx, colors, count, seed) {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = colors[i % colors.length];
      const x = Math.floor(seeded(seed + i * 31) * TILE);
      const y = Math.floor(seeded(seed + i * 17 + 5) * TILE);
      ctx.fillRect(x, y, 1, 1);
    }
  }

  function grassBase(ctx, variant) {
    ctx.fillStyle = '#57a04a';
    ctx.fillRect(0, 0, TILE, TILE);
    speckle(ctx, ['#4d9343', '#63b054', '#6bb85c'], 14, variant * 811 + 3);
  }

  function buildGrass(variant) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    grassBase(ctx, variant);

    ctx.fillStyle = '#3f7f36';
    const bx = 3 + variant * 6;
    ctx.fillRect(bx, 10, 1, 3);
    ctx.fillRect(bx + 1, 11, 1, 2);

    ctx.fillStyle = '#6dbb5c';
    ctx.fillRect(bx + 6, 4 + variant * 3, 1, 2);
    return c;
  }

  function buildPath(variant) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c9aa70';
    ctx.fillRect(0, 0, TILE, TILE);
    speckle(ctx, ['#bd9d61', '#d8bb85', '#b3935a'], 16, 7 + variant * 503);
    ctx.fillStyle = '#a98c57';
    ctx.fillRect(4 + variant * 5, 11, 2, 1);
    ctx.fillRect(10 - variant * 3, 4, 1, 1);
    return c;
  }

  function buildSand(variant) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e6d49c';
    ctx.fillRect(0, 0, TILE, TILE);
    speckle(ctx, ['#dbc787', '#eddcab', '#d3bf80'], 16, 23 + variant * 401);
    return c;
  }

  function buildWater(variant) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3f7fd1';
    ctx.fillRect(0, 0, TILE, TILE);

    ctx.fillStyle = '#5795e2';
    ctx.fillRect(0, variant ? 3 : 9, TILE, 1);
    ctx.fillRect(3, variant ? 8 : 13, 10, 1);

    ctx.fillStyle = '#2f6bb8';
    ctx.fillRect(0, variant ? 12 : 5, TILE, 1);

    ctx.fillStyle = '#8fbcf0';
    ctx.fillRect(variant ? 11 : 4, variant ? 6 : 11, 2, 1);
    return c;
  }

  function buildTree(variant) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    // фон совпадает с травой, иначе вокруг дерева виден шов 16×16
    ctx.fillStyle = '#57a04a';
    ctx.fillRect(0, 0, TILE, TILE);
    speckle(ctx, ['#4d9343', '#63b054'], 8, variant * 97 + 11);

    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(7, 10, 2, 5);
    ctx.fillStyle = '#543a22';
    ctx.fillRect(7, 13, 2, 2);

    ctx.fillStyle = '#2f7a3a';
    ctx.fillRect(3, 3, 10, 7);
    ctx.fillRect(2, 5, 12, 3);

    ctx.fillStyle = '#3f8f45';
    ctx.fillRect(4, 4, 7, 5);
    ctx.fillRect(10, 3, 3, 4);

    ctx.fillStyle = '#57a856';
    ctx.fillRect(5, 5, 3, 2);
    ctx.fillRect(10, 4, 2, 2);

    ctx.fillStyle = '#276631';
    ctx.fillRect(3, 9, 10, 1);
    return c;
  }

  function buildFlower(variant) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#57a04a';
    ctx.fillRect(0, 0, TILE, TILE);
    speckle(ctx, ['#4d9343', '#63b054'], 8, variant * 211 + 7);

    const px = 5 + variant * 5;
    const py = 8;

    ctx.fillStyle = '#3f7f36';
    ctx.fillRect(px, py + 1, 1, 3);
    ctx.fillStyle = '#6dbb5c';
    ctx.fillRect(px - 1, py + 2, 1, 1);

    ctx.fillStyle = variant ? '#f2d95c' : '#f5f0e6';
    ctx.fillRect(px - 1, py, 3, 1);
    ctx.fillRect(px, py - 1, 1, 3);

    ctx.fillStyle = '#e8a03c';
    ctx.fillRect(px, py, 1, 1);
    return c;
  }

  function buildRock(variant) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    grassBase(ctx, variant);

    ctx.fillStyle = '#5f6470';
    ctx.fillRect(4, 8, 8, 5);
    ctx.fillRect(5, 7, 6, 1);

    ctx.fillStyle = '#7c8290';
    ctx.fillRect(5, 8, 4, 3);
    ctx.fillRect(9, 9, 2, 2);

    ctx.fillStyle = '#9aa0b0';
    ctx.fillRect(6, 8, 2, 1);
    return c;
  }

  function snowBase(ctx, variant) {
    ctx.fillStyle = '#eef4fb';
    ctx.fillRect(0, 0, TILE, TILE);
    speckle(ctx, ['#e3edf8', '#f8fbff', '#dce8f4'], 15, 101 + variant * 307);
  }

  function buildSnow(variant) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    snowBase(ctx, variant);

    // мягкая голубая тень и искорка — снег не выглядит плоской заливкой
    ctx.fillStyle = '#d9e6f3';
    ctx.fillRect(2 + variant * 5, 11, 5, 1);
    ctx.fillRect(9 - variant * 3, 4, 4, 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(6 + variant * 4, 7, 1, 1);
    return c;
  }

  function buildSnowRoad(variant) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d6dfe9';
    ctx.fillRect(0, 0, TILE, TILE);
    speckle(ctx, ['#c9d3df', '#e4ebf3', '#bcc8d6'], 17, 41 + variant * 601);

    // утоптанные следы и комки снега
    ctx.fillStyle = '#b9c5d3';
    ctx.fillRect(3 + variant * 4, 5, 2, 1);
    ctx.fillRect(8 - variant * 2, 11, 2, 1);
    ctx.fillStyle = '#eef4fb';
    ctx.fillRect(6 + variant * 3, 8, 3, 1);
    ctx.fillRect(12 - variant * 5, 13, 2, 1);
    return c;
  }

  function buildWoodFloor(variant) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    // тёплые широкие половицы: две доски на тайл, без «кирпичной» кладки
    ctx.fillStyle = '#a87748';
    ctx.fillRect(0, 0, TILE, TILE);
    for (let row = 0; row < 2; row++) {
      const y = row * 8;
      ctx.fillStyle = row ? '#b07c4a' : '#bc8955';
      ctx.fillRect(0, y, TILE, 7);
      ctx.fillStyle = '#8f633c';
      ctx.fillRect(0, y + 7, TILE, 1);
      ctx.fillStyle = 'rgba(110, 70, 38, 0.35)';
      ctx.fillRect(2 + ((variant + row * 5) % 6), y + 2, 5, 1);
      ctx.fillRect(8 - ((variant + row * 3) % 4), y + 5, 4, 1);
      const joint = row ? (11 - variant * 3) : (4 + variant * 5);
      ctx.fillStyle = '#8f633c';
      ctx.fillRect(joint, y, 1, 7);
    }
    speckle(ctx, ['#c99864', '#a67446'], 4, 71 + variant * 313);
    return c;
  }

  function buildWall(variant) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    // деревянная стена павильона с филёнками
    ctx.fillStyle = '#714a30';
    ctx.fillRect(0, 0, TILE, TILE);
    ctx.fillStyle = '#84573a';
    ctx.fillRect(1, 1, TILE - 2, TILE - 2);
    ctx.fillStyle = '#966746';
    ctx.fillRect(2, 2, 2, TILE - 4);
    ctx.fillStyle = '#613d27';
    ctx.fillRect(TILE - 3, 1, 2, TILE - 2);
    ctx.fillRect(variant ? 8 : 4, 3, 1, TILE - 6);
    ctx.fillStyle = '#a97955';
    ctx.fillRect(2 + (variant ? 4 : 0), 3, 2, 1);
    ctx.fillStyle = '#5a3824';
    ctx.fillRect(0, TILE - 2, TILE, 2);
    return c;
  }

  const BUILDERS = {
    grass: buildGrass,
    path: buildPath,
    sand: buildSand,
    water: buildWater,
    tree: buildTree,
    flower: buildFlower,
    rock: buildRock,
    snow: buildSnow,
    snowroad: buildSnowRoad,
    wood: buildWoodFloor,
    wall: buildWall
  };

  function buildCache() {
    Object.keys(BUILDERS).forEach(function (name) {
      cache[name] = [BUILDERS[name](0), BUILDERS[name](1)];
    });
  }

  // ---------------------------------------------------------------------------
  // Объекты карты: крупные уникальные штуки (каток, дома, палатки, ёлки...)
  // рисуются в отдельные canvas-спрайты один раз при загрузке главы.
  // ---------------------------------------------------------------------------

  const objectCache = {};

  function ellipseFill(ctx, cx, cy, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Крошечный растровый шрифт 5×7: системный Courier на 8 px даёт сглаженные
  // края и «мыло» при зуме, а вывески должны читаться как пиксель-арт.
  const PIXEL_FONT = {
    '1': ['.##..', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
    '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
    ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
    'В': ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
    'П': ['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#...#'],
    'Р': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
    'х': ['.....', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '.....'],
    'о': ['.....', '.###.', '#...#', '#...#', '#...#', '.###.', '.....'],
    'д': ['.....', '..##.', '.#.#.', '.#.#.', '.###.', '...#.', '...#.'],
    'р': ['.....', '####.', '#...#', '#...#', '####.', '#....', '#....'],
    'к': ['.....', '#...#', '#..#.', '###..', '#..#.', '#...#', '.....'],
    'а': ['.....', '.###.', '....#', '.####', '#...#', '.####', '.....'],
    'т': ['.....', '#####', '..#..', '..#..', '..#..', '..#..', '.....'],
    'и': ['.....', '#...#', '#...#', '#..##', '#.#.#', '##..#', '.....'],
    'ц': ['.....', '#...#', '#...#', '#...#', '#...#', '#####', '....#'],
    'з': ['.....', '.###.', '....#', '..##.', '....#', '.###.', '.....'],
    'ы': ['.....', '#...#', '#...#', '##..#', '#.#.#', '##..#', '.....'],
    'г': ['.....', '#####', '#....', '#....', '#....', '#....', '.....'],
    'ш': ['.....', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#####', '.....']
  };

  function drawPixelText(ctx, text, x, y, size, color) {
    const scale = Math.max(1, Math.floor((size || 7) / 7));
    const charW = 5 * scale;
    const gap = scale;
    const totalW = text.length * charW + Math.max(0, text.length - 1) * gap;
    let px = Math.round(x - totalW / 2);
    const py = Math.round(y - (7 * scale) / 2);

    ctx.save();
    ctx.fillStyle = color;
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < text.length; i++) {
      const glyph = PIXEL_FONT[text[i]] || PIXEL_FONT['?'] || PIXEL_FONT[' '];
      for (let row = 0; row < 7; row++) {
        const line = glyph[row];
        for (let col = 0; col < 5; col++) {
          if (line[col] === '#') {
            ctx.fillRect(px + col * scale, py + row * scale, scale, scale);
          }
        }
      }
      px += charW + gap;
    }
    ctx.restore();
  }

  function buildFenceH(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    ctx.fillStyle = 'rgba(80, 110, 140, 0.16)';
    ctx.fillRect(0, h - 3, w, 3);

    // столбы
    for (let x = 4; x < w - 2; x += 28) {
      ctx.fillStyle = '#6b4024';
      ctx.fillRect(x, 1, 6, h - 3);
      ctx.fillStyle = '#8a5a34';
      ctx.fillRect(x + 1, 2, 4, h - 5);
      ctx.fillStyle = '#eef5fd';
      ctx.fillRect(x, 1, 6, 2);
    }

    // две жерди
    ctx.fillStyle = '#7a4a2a';
    ctx.fillRect(0, 5, w, 3);
    ctx.fillRect(0, 10, w, 3);
    ctx.fillStyle = '#9b6238';
    ctx.fillRect(0, 5, w, 1);
    ctx.fillRect(0, 10, w, 1);

    // снежные шапки на жердях
    ctx.fillStyle = '#f4f9ff';
    ctx.fillRect(0, 4, w, 2);
    ctx.fillRect(0, 9, w, 2);
    for (let x = 7; x < w - 4; x += 17) {
      ctx.fillRect(x, 3, 3, 1);
      ctx.fillRect(x + 5, 8, 3, 1);
    }
    return c;
  }

  function buildFenceV(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    ctx.fillStyle = 'rgba(80, 110, 140, 0.16)';
    ctx.fillRect(w - 3, 0, 3, h);

    for (let y = 4; y < h - 2; y += 28) {
      ctx.fillStyle = '#6b4024';
      ctx.fillRect(2, y, w - 4, 6);
      ctx.fillStyle = '#8a5a34';
      ctx.fillRect(3, y + 1, w - 6, 4);
      ctx.fillStyle = '#eef5fd';
      ctx.fillRect(2, y, w - 4, 2);
    }

    ctx.fillStyle = '#7a4a2a';
    ctx.fillRect(4, 0, 3, h);
    ctx.fillRect(9, 0, 3, h);
    ctx.fillStyle = '#9b6238';
    ctx.fillRect(4, 0, 1, h);
    ctx.fillRect(9, 0, 1, h);
    ctx.fillStyle = '#f4f9ff';
    ctx.fillRect(3, 0, 2, h);
    ctx.fillRect(8, 0, 2, h);
    return c;
  }

  function buildFir(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const cx = w / 2;

    ellipseFill(ctx, cx, h - 3, w * 0.36, 5, 'rgba(80, 110, 140, 0.20)');

    ctx.fillStyle = '#5b3a22';
    ctx.fillRect(cx - 3, h - 14, 6, 12);
    ctx.fillStyle = '#4a2c18';
    ctx.fillRect(cx + 1, h - 12, 2, 10);

    const tiers = [
      { top: h * 0.30, half: w * 0.48, base: h * 0.88 },
      { top: h * 0.16, half: w * 0.38, base: h * 0.64 },
      { top: h * 0.04, half: w * 0.28, base: h * 0.40 }
    ];

    tiers.forEach(function (t, i) {
      ctx.fillStyle = i === 1 ? '#2b6241' : '#24543a';
      ctx.beginPath();
      ctx.moveTo(cx, t.top);
      ctx.lineTo(cx - t.half, t.base);
      ctx.lineTo(cx + t.half, t.base);
      ctx.closePath();
      ctx.fill();

      // освещённая сторона
      ctx.fillStyle = i === 1 ? '#377a50' : '#2f6b45';
      ctx.beginPath();
      ctx.moveTo(cx + 1, t.top + 2);
      ctx.lineTo(cx + t.half - 2, t.base - 2);
      ctx.lineTo(cx + 1, t.base - 2);
      ctx.closePath();
      ctx.fill();

      // снег на ветках
      ctx.fillStyle = '#eef6ff';
      ctx.beginPath();
      ctx.moveTo(cx - t.half * 0.95, t.base - 2);
      ctx.lineTo(cx - t.half * 0.55, t.base - 5);
      ctx.lineTo(cx - t.half * 0.15, t.base - 2);
      ctx.lineTo(cx + t.half * 0.25, t.base - 4);
      ctx.lineTo(cx + t.half * 0.6, t.base - 2);
      ctx.closePath();
      ctx.fill();

      ellipseFill(ctx, cx - t.half * 0.45, t.base - 5, t.half * 0.22, 3, '#f7fbff');
      ellipseFill(ctx, cx + t.half * 0.35, t.base - 6, t.half * 0.18, 2.5, '#f7fbff');
    });

    ellipseFill(ctx, cx, h * 0.06, 4, 3, '#ffffff');
    return c;
  }

  function buildBuilding(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const wallTop = Math.round(h * 0.52);
    const m = 4;

    ellipseFill(ctx, w / 2, h - 4, w * 0.46, 7, 'rgba(80, 105, 140, 0.22)');

    // крыша
    ctx.fillStyle = '#5b2c2c';
    ctx.fillRect(m, 8, w - m * 2, wallTop - 4);
    ctx.fillStyle = '#7a3a36';
    ctx.fillRect(m + 2, 10, w - m * 2 - 4, wallTop - 8);
    ctx.fillStyle = '#8f4640';
    ctx.beginPath();
    ctx.moveTo(m + 2, wallTop - 4);
    ctx.lineTo(w / 2, 6);
    ctx.lineTo(w - m - 2, wallTop - 4);
    ctx.closePath();
    ctx.fill();

    // снежная шапка на крыше
    ctx.fillStyle = '#eef6ff';
    ctx.beginPath();
    ctx.moveTo(m + 1, wallTop - 8);
    ctx.lineTo(w / 2, 3);
    ctx.lineTo(w - m - 1, wallTop - 8);
    ctx.lineTo(w - m - 1, wallTop - 13);
    ctx.lineTo(w / 2, 10);
    ctx.lineTo(m + 1, wallTop - 13);
    ctx.closePath();
    ctx.fill();
    for (let x = m + 5; x < w - m - 2; x += 9) {
      ellipseFill(ctx, x, wallTop - 8 + ((x / 9) % 2) * 2, 5, 3, '#f7fbff');
    }

    // труба
    ctx.fillStyle = '#6b4024';
    ctx.fillRect(w - 24, 10, 8, 14);
    ctx.fillStyle = '#eef6ff';
    ctx.fillRect(w - 25, 9, 10, 3);

    // бревенчатая стена
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(6, wallTop, w - 12, h - wallTop - 4);
    for (let y = wallTop + 3; y < h - 6; y += 5) {
      ctx.fillStyle = '#744a2b';
      ctx.fillRect(6, y, w - 12, 1);
      ctx.fillStyle = '#9b6a40';
      ctx.fillRect(6, y + 1, w - 12, 1);
    }
    ctx.fillStyle = '#6b4024';
    ctx.fillRect(6, wallTop, 4, h - wallTop - 4);
    ctx.fillRect(w - 10, wallTop, 4, h - wallTop - 4);

    // две комнаты: две двери на южной стороне
    const doorW = Math.round(w * 0.17);
    const doorH = Math.round((h - wallTop) * 0.55);
    const doorY = h - 5 - doorH;
    const doorXs = [Math.round(w * 0.22), Math.round(w * 0.64)];
    doorXs.forEach(function (dx) {
      ctx.fillStyle = '#c9a26b';
      ctx.fillRect(dx - 1, wallTop + 6, doorW + 2, 12);
      ctx.fillStyle = '#7fc4ea';
      ctx.fillRect(dx + 1, wallTop + 8, doorW - 2, 8);
      ctx.fillStyle = '#d9f3ff';
      ctx.fillRect(dx + 2, wallTop + 9, 3, 2);

      ctx.fillStyle = '#4a2c18';
      ctx.fillRect(dx, doorY, doorW, doorH);
      ctx.fillStyle = '#5f3a21';
      ctx.fillRect(dx + 2, doorY + 2, doorW - 4, doorH - 3);
      ctx.fillStyle = '#d9b06a';
      ctx.fillRect(dx + doorW - 4, doorY + Math.round(doorH * 0.5), 2, 2);

      ctx.fillStyle = '#c9a26b';
      ctx.fillRect(dx - 2, h - 6, doorW + 4, 3);
    });
    ctx.fillStyle = '#6b4024';
    ctx.fillRect(Math.round(w / 2) - 1, wallTop + 2, 2, h - wallTop - 8);

    // сугробы у стен
    ellipseFill(ctx, 12, h - 5, 12, 5, '#f4f9ff');
    ellipseFill(ctx, w - 14, h - 5, 13, 5, '#f4f9ff');
    ellipseFill(ctx, w / 2, h - 4, 18, 4, '#eef6ff');
    return c;
  }

  function buildRental(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const wallTop = Math.round(h * 0.54);
    const m = 3;

    ellipseFill(ctx, w / 2, h - 4, w * 0.46, 6, 'rgba(80, 105, 140, 0.22)');

    ctx.fillStyle = '#5b2c2c';
    ctx.fillRect(m, 7, w - m * 2, wallTop - 3);
    ctx.fillStyle = '#7a3a36';
    ctx.fillRect(m + 2, 9, w - m * 2 - 4, wallTop - 7);
    ctx.fillStyle = '#8f4640';
    ctx.beginPath();
    ctx.moveTo(m + 2, wallTop - 3);
    ctx.lineTo(w / 2, 5);
    ctx.lineTo(w - m - 2, wallTop - 3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#eef6ff';
    ctx.beginPath();
    ctx.moveTo(m + 1, wallTop - 7);
    ctx.lineTo(w / 2, 2);
    ctx.lineTo(w - m - 1, wallTop - 7);
    ctx.lineTo(w - m - 1, wallTop - 12);
    ctx.lineTo(w / 2, 8);
    ctx.lineTo(m + 1, wallTop - 12);
    ctx.closePath();
    ctx.fill();
    for (let x = m + 5; x < w - m - 2; x += 8) {
      ellipseFill(ctx, x, wallTop - 7, 4, 3, '#f7fbff');
    }

    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(5, wallTop, w - 10, h - wallTop - 4);
    for (let y = wallTop + 3; y < h - 6; y += 5) {
      ctx.fillStyle = '#744a2b';
      ctx.fillRect(5, y, w - 10, 1);
      ctx.fillStyle = '#9b6a40';
      ctx.fillRect(5, y + 1, w - 10, 1);
    }
    ctx.fillStyle = '#6b4024';
    ctx.fillRect(5, wallTop, 3, h - wallTop - 4);
    ctx.fillRect(w - 8, wallTop, 3, h - wallTop - 4);

    // одна дверь и вывеска над ней
    const doorW = Math.round(w * 0.24);
    const doorH = Math.round((h - wallTop) * 0.40);
    const dx = Math.round((w - doorW) / 2);
    const dy = h - 5 - doorH;
    ctx.fillStyle = '#6b4024';
    ctx.fillRect(Math.round(w / 2) - 22, wallTop, 44, 12);
    ctx.fillStyle = '#c9a26b';
    ctx.fillRect(Math.round(w / 2) - 21, wallTop + 1, 42, 10);
    drawPixelText(ctx, 'Прокат', w / 2, wallTop + 6, 8, '#4a2c18');

    ctx.fillStyle = '#4a2c18';
    ctx.fillRect(dx, dy, doorW, doorH);
    ctx.fillStyle = '#5f3a21';
    ctx.fillRect(dx + 2, dy + 2, doorW - 4, doorH - 3);
    ctx.fillStyle = '#d9b06a';
    ctx.fillRect(dx + doorW - 4, dy + Math.round(doorH * 0.5), 2, 2);
    ctx.fillStyle = '#c9a26b';
    ctx.fillRect(dx - 2, h - 6, doorW + 4, 3);

    ellipseFill(ctx, 10, h - 5, 10, 4, '#f4f9ff');
    ellipseFill(ctx, w - 10, h - 5, 11, 4, '#f4f9ff');
    return c;
  }

  function buildTent(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    const isPrize = o.variant === 'prize';
    const pal = isPrize
      ? { main: '#6b3fa0', alt: '#f2d27a', dark: '#3f2363', text: '#ffe9a8', board: '#2e1a4a', item: '#ffd75e' }
      : { main: '#c8332f', alt: '#f6f1e8', dark: '#7a1f1c', text: '#7a1f1c', board: '#f6f1e8', item: '#e8b45a' };

    ellipseFill(ctx, w / 2, h - 3, w * 0.46, 5, 'rgba(80, 105, 140, 0.22)');

    // навес
    const topY = 2;
    const botY = Math.round(h * 0.47);
    const topInset = Math.round(w * 0.13);
    const botInset = 2;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(topInset, topY);
    ctx.lineTo(w - topInset, topY);
    ctx.lineTo(w - botInset, botY);
    ctx.lineTo(botInset, botY);
    ctx.closePath();
    ctx.clip();
    const stripeW = Math.max(6, Math.round(w / 8));
    for (let x = 0, i = 0; x < w; x += stripeW, i++) {
      ctx.fillStyle = i % 2 === 0 ? pal.main : pal.alt;
      ctx.fillRect(x, 0, stripeW, h);
    }
    ctx.restore();

    ctx.strokeStyle = pal.dark;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(topInset, topY);
    ctx.lineTo(w - topInset, topY);
    ctx.lineTo(w - botInset, botY);
    ctx.lineTo(botInset, botY);
    ctx.closePath();
    ctx.stroke();

    // снег на крыше: белая шапка с голубой тенью, чтобы читалась на снегу
    ctx.fillStyle = '#c7d9ec';
    ctx.fillRect(topInset - 3, 0, w - topInset * 2 + 6, 10);
    ctx.fillStyle = '#eef6ff';
    ctx.fillRect(topInset - 3, 0, w - topInset * 2 + 6, 8);
    for (let x = topInset - 1; x < w - topInset + 2; x += 8) {
      ellipseFill(ctx, x, 9, 5, 3, '#c7d9ec');
      ellipseFill(ctx, x, 8.5, 4.5, 2.5, '#f7fbff');
    }
    ellipseFill(ctx, topInset, 6, 7, 5, '#ffffff');
    ellipseFill(ctx, w - topInset, 6, 7, 5, '#ffffff');

    // вывеска
    const signW = Math.round(w * 0.86);
    const signH = 15;
    const sx = Math.round((w - signW) / 2);
    const sy = 10;
    ctx.fillStyle = pal.dark;
    ctx.fillRect(sx, sy, signW, signH);
    ctx.fillStyle = pal.board;
    ctx.fillRect(sx + 1, sy + 1, signW - 2, signH - 2);
    drawPixelText(ctx, o.label, w / 2, sy + signH / 2, 8, pal.text);

    // гирлянда по краю навеса
    const lightY = botY + 1;
    for (let x = botInset + 4; x < w - botInset - 2; x += 7) {
      ctx.fillStyle = 'rgba(255, 220, 120, 0.22)';
      ctx.beginPath();
      ctx.arc(x, lightY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd75e';
      ctx.fillRect(x - 1, lightY - 1, 2, 2);
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(x, lightY - 1, 1, 1);
    }

    // стойки прилавка
    ctx.fillStyle = '#6b4024';
    ctx.fillRect(3, botY, 3, h - botY - 2);
    ctx.fillRect(w - 6, botY, 3, h - botY - 2);

    // прилавок
    const counterY = Math.round(h * 0.62);
    const counterH = Math.max(10, h - counterY - 4);
    ctx.fillStyle = '#7a4a2a';
    ctx.fillRect(5, counterY, w - 10, counterH);
    ctx.fillStyle = '#9b6238';
    ctx.fillRect(5, counterY, w - 10, 4);
    ctx.fillStyle = '#6b4024';
    ctx.fillRect(5, counterY + 4, w - 10, 2);
    for (let x = 8; x < w - 8; x += 9) {
      ctx.fillStyle = '#6b4024';
      ctx.fillRect(x, counterY + 7, 1, counterH - 8);
    }

    // товар на прилавке
    if (isPrize) {
      // коробка целиком ниже баннера: лента и бант не заходят на надпись
      const gx = Math.round(w * 0.7);
      const gy = counterY;
      ctx.fillStyle = '#7a2f4a';
      ctx.fillRect(gx - 7, gy - 10, 14, 10);
      ctx.fillStyle = pal.item;
      ctx.fillRect(gx - 1, gy - 10, 3, 10);
      ctx.fillRect(gx - 7, gy - 5, 14, 3);
      ctx.fillStyle = '#fff3b0';
      ctx.fillRect(gx - 5, gy - 10, 4, 3);
      ctx.fillRect(gx + 2, gy - 10, 4, 3);
    } else {
      const px = Math.round(w * 0.29);
      const py = counterY - 2;
      ellipseFill(ctx, px, py, 8, 6, '#d9a04a');
      ellipseFill(ctx, px, py - 1, 7, 5, '#f2cf6b');
      ctx.fillStyle = '#c8332f';
      ctx.fillRect(px - 4, py - 2, 2, 2);
      ctx.fillRect(px + 2, py - 3, 2, 2);
      ctx.fillRect(px, py + 1, 2, 2);
      ctx.fillStyle = '#e8b45a';
      ctx.fillRect(px - 5, py + 3, 3, 1);
    }

    ellipseFill(ctx, w / 2, h - 3, w * 0.42, 4, '#eef6ff');
    return c;
  }

  function buildBench(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    ellipseFill(ctx, w / 2, h - 2, w * 0.42, 3, 'rgba(80, 105, 140, 0.22)');

    // ножки
    ctx.fillStyle = '#3b3f4a';
    ctx.fillRect(3, Math.round(h * 0.55), 3, Math.round(h * 0.38));
    ctx.fillRect(w - 6, Math.round(h * 0.55), 3, Math.round(h * 0.38));

    // сиденье
    ctx.fillStyle = '#7a4a2a';
    ctx.fillRect(1, Math.round(h * 0.48), w - 2, 5);
    ctx.fillStyle = '#9b6238';
    ctx.fillRect(1, Math.round(h * 0.48), w - 2, 2);

    // спинка
    ctx.fillStyle = '#6b4024';
    ctx.fillRect(1, Math.round(h * 0.13), w - 2, 5);
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(1, Math.round(h * 0.13), w - 2, 2);

    // снег
    ctx.fillStyle = '#f4f9ff';
    ctx.fillRect(1, Math.round(h * 0.06), w - 2, 3);
    ctx.fillRect(1, Math.round(h * 0.46), w - 2, 1);
    return c;
  }

  function buildSign(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    ctx.fillStyle = 'rgba(80, 105, 140, 0.20)';
    ctx.fillRect(Math.round(w / 2) - 1, h - 3, 4, 3);

    // столб
    ctx.fillStyle = '#5b341c';
    ctx.fillRect(Math.round(w / 2) - 2, Math.round(h * 0.46), 4, Math.round(h * 0.52));
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(Math.round(w / 2) - 1, Math.round(h * 0.46), 2, Math.round(h * 0.48));

    // табличка
    ctx.fillStyle = '#5b341c';
    ctx.fillRect(0, 3, w, 16);
    ctx.fillStyle = '#c9a26b';
    ctx.fillRect(1, 4, w - 2, 14);
    ctx.fillStyle = '#b08a55';
    ctx.fillRect(1, 17, w - 2, 1);
    drawPixelText(ctx, 'Вход', w / 2, 11.5, 8, '#4a2c18');

    // снег на козырьке
    ctx.fillStyle = '#f4f9ff';
    ctx.fillRect(0, 1, w, 4);
    ellipseFill(ctx, w / 2, 2, w * 0.45, 2, '#f7fbff');
    return c;
  }

  function buildLantern(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    const glow = ctx.createRadialGradient(w / 2, 10, 1, w / 2, 10, 12);
    glow.addColorStop(0, 'rgba(255, 225, 140, 0.42)');
    glow.addColorStop(1, 'rgba(255, 225, 140, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#3b3f4a';
    ctx.fillRect(Math.round(w / 2) - 1, 12, 2, h - 16);
    ctx.fillStyle = '#2b2e36';
    ctx.fillRect(Math.round(w / 2) - 3, h - 4, 6, 3);

    ctx.fillStyle = '#4a3a28';
    ctx.fillRect(Math.round(w / 2) - 4, 4, 8, 10);
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(Math.round(w / 2) - 3, 5, 6, 8);
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(Math.round(w / 2) - 2, 6, 2, 5);

    ctx.fillStyle = '#4a3a28';
    ctx.fillRect(Math.round(w / 2) - 5, 12, 10, 1);
    ctx.fillStyle = '#eef6ff';
    ctx.fillRect(Math.round(w / 2) - 5, 2, 10, 3);
    ellipseFill(ctx, w / 2, 2, 6, 2, '#f7fbff');
    return c;
  }

  function buildDrift(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    ellipseFill(ctx, w / 2, h - 2, w * 0.44, Math.max(2, h * 0.22), 'rgba(80, 110, 140, 0.18)');
    ellipseFill(ctx, w / 2, h * 0.64, w * 0.47, h * 0.30, '#dbe7f4');
    ellipseFill(ctx, w / 2, h * 0.54, w * 0.43, h * 0.34, '#eef6ff');
    ellipseFill(ctx, w * 0.42, h * 0.42, w * 0.26, h * 0.18, '#ffffff');

    ctx.fillStyle = '#cfe0f0';
    ctx.fillRect(Math.round(w * 0.18), Math.round(h * 0.58), 2, 1);
    ctx.fillRect(Math.round(w * 0.66), Math.round(h * 0.48), 2, 1);
    return c;
  }

  function buildRink(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    const cx = w / 2;
    const cy = h / 2;
    const rx = w / 2 - 1;
    const ry = h / 2 - 1;
    const rimRx = rx * 0.80;
    const rimRy = ry * 0.80;
    const iceRx = rx * 0.68;
    const iceRy = ry * 0.68;
    const gateW = (o.gateW || 2.6) * TILE;
    const gateX = cx - gateW / 2;

    ellipseFill(ctx, cx, cy + 3, rx + 1, ry + 1, 'rgba(80, 110, 140, 0.18)');

    // широкий волнистый пояс сугробов
    ellipseFill(ctx, cx, cy, rx, ry, '#d5e3f1');
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2;
      const wob = 1 + 0.055 * Math.sin(i * 2.1);
      const px = cx + Math.cos(a) * rx * 0.88 * wob;
      const py = cy + Math.sin(a) * ry * 0.88 * wob;
      const r = 8 + ((i * 7) % 4) * 2;
      ellipseFill(ctx, px, py, r, r * 0.72, '#eaf2fb');
      ellipseFill(ctx, px - 1, py - 2, r * 0.72, r * 0.44, '#f8fbff');
    }

    // деревянный борт
    ellipseFill(ctx, cx, cy, rimRx, rimRy, '#5b341c');
    ellipseFill(ctx, cx, cy, rimRx - 2, rimRy - 2, '#8a5a34');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rimRx - 1, rimRy - 1, 0, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      ctx.strokeStyle = '#6b4024';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (iceRx + 1), cy + Math.sin(a) * (iceRy + 1));
      ctx.lineTo(cx + Math.cos(a) * (rimRx - 1), cy + Math.sin(a) * (rimRy - 1));
      ctx.stroke();
    }
    ctx.restore();

    // снежные шапки на борту (юг оставляем для входа)
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      if (Math.sin(a) > 0.72) continue;
      const px = cx + Math.cos(a) * rimRx * 0.94;
      const py = cy + Math.sin(a) * rimRy * 0.94;
      ellipseFill(ctx, px, py, 5, 3, '#f4f9ff');
    }

    // лёд
    ellipseFill(ctx, cx, cy, iceRx, iceRy, '#7fc4ea');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, iceRx, iceRy, 0, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(cx - 30, cy - 18, 10, cx, cy, iceRx);
    grad.addColorStop(0, '#d8f3ff');
    grad.addColorStop(0.55, '#a5dcf5');
    grad.addColorStop(1, '#74bde6');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - iceRx, cy - iceRy, iceRx * 2, iceRy * 2);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(cx - iceRx * 0.7, cy - iceRy * 0.3, iceRx * 1.3, 1);
    ctx.fillRect(cx - iceRx * 0.4, cy + iceRy * 0.1, iceRx * 0.8, 1);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.30)';
    ctx.fillRect(cx - iceRx * 0.55, cy - iceRy * 0.55, iceRx * 0.6, 1);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(cx - 20 + i * 14, cy + 8, 10 + i * 3, 0.2, 2.4);
      ctx.stroke();
    }

    // снежинка в центре
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 7);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = '#5b341c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, iceRx + 1, iceRy + 1, 0, 0, Math.PI * 2);
    ctx.stroke();

    // вход с южной стороны: проём в борту и сугробах
    const southY = cy + iceRy;
    ctx.clearRect(gateX, southY - 3, gateW, h - southY + 3);
    ctx.fillStyle = '#8ccdf0';
    ctx.fillRect(gateX, southY - 3, gateW, h - southY + 3);
    ctx.fillStyle = '#b8e6fa';
    ctx.fillRect(gateX + 2, southY - 2, gateW - 4, h - southY);

    ellipseFill(ctx, gateX - 2, southY + 2, 5, 7, '#eef6ff');
    ellipseFill(ctx, gateX + gateW + 2, southY + 2, 5, 7, '#eef6ff');

    ctx.fillStyle = '#5b341c';
    ctx.fillRect(gateX - 7, h - 14, 4, 13);
    ctx.fillRect(gateX + gateW + 3, h - 14, 4, 13);
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(gateX - 6, h - 13, 2, 11);
    ctx.fillRect(gateX + gateW + 4, h - 13, 2, 11);
    ctx.fillStyle = '#f4f9ff';
    ctx.fillRect(gateX - 8, h - 15, 6, 3);
    ctx.fillRect(gateX + gateW + 2, h - 15, 6, 3);

    ctx.fillStyle = '#6b4024';
    ctx.fillRect(gateX - 2, h - 5, gateW + 4, 4);
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(gateX - 1, h - 5, gateW + 2, 2);
    return c;
  }

  // --- объекты интерьера проката --------------------------------------------

  function buildRug(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    ellipseFill(ctx, w / 2, h / 2 + 2, w * 0.46, h * 0.44, 'rgba(50, 30, 18, 0.22)');
    ctx.fillStyle = '#6f252c';
    ctx.fillRect(3, 4, w - 6, h - 8);
    ctx.fillStyle = '#963a3c';
    ctx.fillRect(5, 6, w - 10, h - 12);
    ctx.fillStyle = '#b95850';
    ctx.fillRect(8, 9, w - 16, h - 18);
    ctx.fillStyle = '#7c2c31';
    ctx.fillRect(12, 13, w - 24, h - 26);

    // орнамент: ромбы и полосы
    ctx.fillStyle = '#f0d49a';
    const cy = Math.round(h / 2);
    for (let x = 22; x < w - 18; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, cy - 6);
      ctx.lineTo(x + 6, cy);
      ctx.lineTo(x, cy + 6);
      ctx.lineTo(x - 6, cy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#963a3c';
      ctx.fillRect(x - 2, cy - 2, 4, 4);
      ctx.fillStyle = '#f0d49a';
    }
    ctx.fillStyle = '#e6c280';
    ctx.fillRect(5, 7, w - 10, 1);
    ctx.fillRect(5, h - 9, w - 10, 1);

    // бахрома сверху и снизу
    ctx.fillStyle = '#e6c280';
    for (let x = 6; x < w - 6; x += 4) {
      ctx.fillRect(x, 0, 1, 4);
      ctx.fillRect(x, h - 4, 1, 4);
    }
    return c;
  }

  function buildWindow(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    // рама
    ctx.fillStyle = '#4c2d1a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#7a4c2c';
    ctx.fillRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#4c2d1a';
    ctx.fillRect(4, 4, w - 8, h - 8);

    // зимний вид за окном
    const gx = 5;
    const gy = 5;
    const gw = w - 10;
    const gh = h - 11;
    const grad = ctx.createLinearGradient(0, gy, 0, gy + gh);
    if (o.variant) {
      grad.addColorStop(0, '#192b4a');
      grad.addColorStop(1, '#4d7cae');
    } else {
      grad.addColorStop(0, '#27466f');
      grad.addColorStop(1, '#7db2dd');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(gx, gy, gw, gh);

    // сугроб и звёзды/снег
    ctx.fillStyle = '#eef5fc';
    ellipseFill(ctx, gx + gw * 0.32, gy + gh + 1, gw * 0.42, 5, '#eef5fc');
    ellipseFill(ctx, gx + gw * 0.78, gy + gh + 2, gw * 0.38, 4, '#dfeaf6');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx + 4, gy + 3, 1, 1);
    ctx.fillRect(gx + gw - 8, gy + 5, 1, 1);
    ctx.fillRect(gx + 11, gy + 7, 1, 1);
    ctx.fillRect(gx + gw - 14, gy + 2, 1, 1);

    // переплёт
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(Math.round(w / 2) - 1, 4, 2, h - 8);
    ctx.fillRect(4, Math.round((h - 3) / 2) - 1, w - 8, 2);

    // шторки по краям
    ctx.fillStyle = '#b7453f';
    ctx.beginPath();
    ctx.moveTo(3, 3);
    ctx.lineTo(14, 3);
    ctx.lineTo(8, h * 0.55);
    ctx.lineTo(3, h * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w - 3, 3);
    ctx.lineTo(w - 14, 3);
    ctx.lineTo(w - 8, h * 0.55);
    ctx.lineTo(w - 3, h * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d8867c';
    ctx.fillRect(5, 4, 1, h * 0.45);
    ctx.fillRect(w - 8, 4, 1, h * 0.45);

    // подоконник
    ctx.fillStyle = '#c9a26b';
    ctx.fillRect(0, h - 5, w, 3);
    ctx.fillStyle = '#a57d4e';
    ctx.fillRect(0, h - 2, w, 2);
    return c;
  }

  function buildShopSign(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#3d2415';
    ctx.fillRect(1, 2, w - 2, h - 5);
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(3, 4, w - 6, h - 9);
    ctx.fillStyle = '#c9a26b';
    ctx.fillRect(5, 6, w - 10, h - 13);
    ctx.fillStyle = '#e2c08a';
    ctx.fillRect(5, 6, w - 10, 1);
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(5, h - 8, w - 10, 1);
    drawPixelText(ctx, 'Прокат', w / 2, h / 2 - 1, 14, '#4a2c18');

    // гвоздики по углам
    ctx.fillStyle = '#4a2c18';
    ctx.fillRect(6, 7, 1, 1);
    ctx.fillRect(w - 7, 7, 1, 1);
    ctx.fillRect(6, h - 9, 1, 1);
    ctx.fillRect(w - 7, h - 9, 1, 1);
    return c;
  }

  function drawRackSkate(ctx, x, shelfY, cuff, flip) {
    // лезвие и крепления
    ctx.fillStyle = '#dfe7f2';
    ctx.fillRect(x, shelfY - 1, 6, 1);
    ctx.fillStyle = '#8d97a8';
    ctx.fillRect(x + 1, shelfY - 3, 1, 2);
    ctx.fillRect(x + 4, shelfY - 3, 1, 2);
    // ботинок
    ctx.fillStyle = '#f7f3ec';
    ctx.fillRect(x, shelfY - 8, 5, 5);
    ctx.fillRect(flip ? x + 2 : x, shelfY - 10, 3, 3);
    ctx.fillStyle = cuff;
    ctx.fillRect(flip ? x + 2 : x, shelfY - 10, 3, 1);
    ctx.fillRect(x, shelfY - 8, 1, 1);
    ctx.fillStyle = 'rgba(120, 130, 145, 0.45)';
    ctx.fillRect(x + (flip ? 0 : 4), shelfY - 4, 1, 1);
  }

  function buildSkateRack(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    // корпус стеллажа
    ctx.fillStyle = '#4c2d1a';
    ctx.fillRect(0, 0, w, h - 1);
    ctx.fillStyle = '#6b4529';
    ctx.fillRect(2, 2, w - 4, h - 4);
    ctx.fillStyle = '#5a3821';
    ctx.fillRect(2, 2, w - 4, 2);

    // полки
    const shelves = [12, 23];
    shelves.forEach(function (sy) {
      ctx.fillStyle = '#c9a26b';
      ctx.fillRect(2, sy, w - 4, 2);
      ctx.fillStyle = '#8a5d36';
      ctx.fillRect(2, sy + 2, w - 4, 1);
    });

    const accents = o.variant
      ? ['#d98f95', '#9db3d6', '#e8c26b', '#d98f95', '#b7c4dc', '#e8c26b']
      : ['#b7c4dc', '#e8c26b', '#d98f95', '#9db3d6', '#d98f95', '#b7c4dc'];
    shelves.forEach(function (sy, si) {
      [6, 16, 27, 38, 49].forEach(function (x, i) {
        if (x + 7 > w - 3) return;
        drawRackSkate(ctx, x, sy, accents[(si * 5 + i) % accents.length], i % 2 === 0);
      });
    });

    // нижний бортик
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(2, h - 5, w - 4, 3);
    ctx.fillStyle = '#3d2415';
    ctx.fillRect(2, h - 2, w - 4, 2);
    return c;
  }

  function buildCounter(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    ellipseFill(ctx, w / 2, h - 3, w * 0.49, 5, 'rgba(50, 30, 18, 0.28)');

    // столешница
    ctx.fillStyle = '#d9b07a';
    ctx.fillRect(1, 1, w - 2, 8);
    ctx.fillStyle = '#ecc994';
    ctx.fillRect(2, 1, w - 4, 3);
    ctx.fillStyle = '#a47a4c';
    ctx.fillRect(1, 8, w - 2, 2);
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(1, 10, w - 2, 2);

    // передняя панель
    ctx.fillStyle = '#8f5a33';
    ctx.fillRect(1, 12, w - 2, h - 15);
    ctx.fillStyle = '#7a4a2a';
    ctx.fillRect(1, h - 4, w - 2, 3);
    ctx.fillStyle = '#a56a3d';
    ctx.fillRect(6, 15, 44, h - 21);
    ctx.fillRect(w - 50, 15, 44, h - 21);
    ctx.fillStyle = '#b97a49';
    ctx.fillRect(7, 16, 42, 2);
    ctx.fillRect(w - 49, 16, 42, 2);
    ctx.fillStyle = '#7a4a2a';
    for (let x = 16; x < 46; x += 10) ctx.fillRect(x, 19, 1, h - 27);
    for (let x = w - 43; x < w - 12; x += 10) ctx.fillRect(x, 19, 1, h - 27);

    // центральная филёнка с эмблемой-коньком (текст «Прокат» уже на вывеске,
    // а эта зона частично закрывается героями, когда они стоят у стойки)
    ctx.fillStyle = '#7a4a2a';
    ctx.fillRect(w / 2 - 22, 14, 44, h - 24);
    ctx.fillStyle = '#9a6338';
    ctx.fillRect(w / 2 - 20, 15, 40, 2);
    ctx.fillStyle = '#6b3f23';
    ctx.fillRect(w / 2 - 19, 18, 2, h - 30);
    ctx.fillRect(w / 2 + 17, 18, 2, h - 30);
    const ex = w / 2;
    const ey = 22;
    ctx.fillStyle = '#e8cf95';
    ctx.fillRect(ex - 8, ey + 4, 16, 1);
    ctx.fillRect(ex - 6, ey + 2, 10, 2);
    ctx.fillRect(ex - 4, ey, 5, 2);
    ctx.fillRect(ex - 1, ey - 1, 3, 1);
    ctx.fillStyle = '#c9a26b';
    ctx.fillRect(ex - 9, ey + 4, 2, 1);
    ctx.fillRect(ex + 7, ey + 4, 2, 1);

    // коньки на столешнице слева
    for (let i = 0; i < 3; i++) {
      const sx = 12 + i * 12;
      const cuff = i === 1 ? '#d98f95' : '#9db3d6';
      drawRackSkate(ctx, sx, 8, cuff, i % 2 === 1);
    }

    // колокольчик и стопка бланков справа
    ctx.fillStyle = '#e8c262';
    ellipseFill(ctx, w - 56, 4, 5, 4, '#e8c262');
    ctx.fillStyle = '#f5dd93';
    ellipseFill(ctx, w - 57, 3, 2, 1.5, '#f5dd93');
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(w - 61, 7, 11, 2);
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(w - 57, 1, 2, 2);

    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(w - 34, 3, 14, 2);
    ctx.fillRect(w - 32, 1, 12, 2);
    ctx.fillStyle = '#b7453f';
    ctx.fillRect(w - 20, 2, 2, 5);
    return c;
  }

  function buildClerk(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const cx = w / 2;

    ellipseFill(ctx, cx, h - 2, 10, 2.5, 'rgba(40, 25, 15, 0.25)');

    // сапожки (нижняя часть скрыта стойкой)
    ctx.fillStyle = '#3b2a20';
    ctx.fillRect(cx - 8, h - 6, 6, 4);
    ctx.fillRect(cx + 2, h - 6, 6, 4);

    // рубаха в клетку и жилет
    ctx.fillStyle = '#8d3f37';
    ctx.fillRect(cx - 14, 19, 6, 12);
    ctx.fillRect(cx + 8, 19, 6, 12);
    ctx.fillStyle = '#b95f52';
    for (let y = 21; y < 30; y += 4) {
      ctx.fillRect(cx - 14, y, 6, 1);
      ctx.fillRect(cx + 8, y, 6, 1);
    }
    ctx.fillStyle = '#b95f52';
    ctx.fillRect(cx - 12, 19, 1, 12);
    ctx.fillRect(cx + 11, 19, 1, 12);

    ctx.fillStyle = '#3c5743';
    ctx.fillRect(cx - 10, 17, 20, 17);
    ctx.fillStyle = '#2c4132';
    ctx.fillRect(cx - 10, 17, 20, 2);
    ctx.fillRect(cx - 10, 31, 20, 3);
    ctx.fillStyle = '#a95046';
    ctx.fillRect(cx - 2, 18, 4, 12);
    ctx.fillStyle = '#e9cf8f';
    ctx.fillRect(cx - 1, 21, 2, 2);
    ctx.fillRect(cx - 1, 26, 2, 2);

    // руки на стойке
    ellipseFill(ctx, cx - 12.5, 31.5, 3.2, 2.7, '#eec39b');
    ellipseFill(ctx, cx + 12.5, 31.5, 3.2, 2.7, '#eec39b');
    ctx.fillStyle = '#c98f6a';
    ctx.fillRect(cx - 14, 34, 3, 1);
    ctx.fillRect(cx + 11, 34, 3, 1);

    // голова
    ellipseFill(ctx, cx - 6.6, 12.3, 1.5, 1.8, '#e6b68c');
    ellipseFill(ctx, cx + 6.6, 12.3, 1.5, 1.8, '#e6b68c');
    ellipseFill(ctx, cx, 11.4, 6.5, 5.9, '#eec39b');
    ctx.strokeStyle = '#8a5a3c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, 11.4, 6.5, 5.9, 0, 0, Math.PI * 2);
    ctx.stroke();

    // борода-щетина по нижней челюсти
    ctx.fillStyle = 'rgba(90, 60, 40, 0.28)';
    ctx.fillRect(cx - 4, 15, 8, 2);
    ctx.fillRect(cx - 5, 14, 1, 2);
    ctx.fillRect(cx + 4, 14, 1, 2);

    // глаза, брови, нос, румянец
    ctx.fillStyle = '#2f2018';
    ctx.fillRect(cx - 3.5, 11, 2, 2);
    ctx.fillRect(cx + 1.5, 11, 2, 2);
    ctx.fillStyle = '#fff6e6';
    ctx.fillRect(cx - 3.5, 11, 1, 1);
    ctx.fillRect(cx + 1.5, 11, 1, 1);
    ctx.fillStyle = '#5a3d2b';
    ctx.fillRect(cx - 5, 9, 3, 1);
    ctx.fillRect(cx + 2, 9, 3, 1);
    ellipseFill(ctx, cx - 4.4, 13.7, 1.4, 0.8, 'rgba(215, 120, 105, 0.55)');
    ellipseFill(ctx, cx + 4.4, 13.7, 1.4, 0.8, 'rgba(215, 120, 105, 0.55)');
    ellipseFill(ctx, cx, 12.5, 1.5, 1.2, '#d98f78');
    ellipseFill(ctx, cx - 0.5, 12.2, 0.5, 0.4, '#f4c9b4');

    // усы
    ellipseFill(ctx, cx - 2.2, 14.6, 2.3, 1.0, '#5a3b27');
    ellipseFill(ctx, cx + 2.2, 14.6, 2.3, 1.0, '#5a3b27');
    ctx.fillStyle = '#4a2f1f';
    ctx.fillRect(cx - 1, 14.4, 2, 1);

    // шапка-ушанка
    ctx.fillStyle = '#5f4530';
    ellipseFill(ctx, cx, 5.8, 7.4, 4.6, '#5f4530');
    ctx.fillRect(cx - 8.4, 8, 3, 9);
    ctx.fillRect(cx + 5.4, 8, 3, 9);
    ctx.fillStyle = '#9b7a57';
    ctx.fillRect(cx - 8, 7, 16, 3);
    ctx.fillStyle = '#b8946b';
    ctx.fillRect(cx - 8, 7, 16, 1);
    for (let x = cx - 6; x < cx + 7; x += 3) {
      ctx.fillStyle = '#7d6246';
      ctx.fillRect(x, 8, 1, 2);
    }
    ctx.fillStyle = '#6f523a';
    ctx.fillRect(cx - 6.3, 11, 2, 5);
    ctx.fillRect(cx + 4.3, 11, 2, 5);
    ctx.fillStyle = '#d2aa55';
    ctx.fillRect(cx - 1, 6, 2, 2);
    return c;
  }

  function buildInBench(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    ellipseFill(ctx, w / 2, h - 2, w * 0.45, 3, 'rgba(50, 30, 18, 0.22)');

    // ножки
    ctx.fillStyle = '#4a2c18';
    ctx.fillRect(5, 11, 3, h - 13);
    ctx.fillRect(w - 8, 11, 3, h - 13);

    // спинка
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(2, 1, w - 4, 7);
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(3, 2, w - 6, 2);
    ctx.fillRect(3, 6, w - 6, 1);

    // сиденье
    ctx.fillStyle = '#b17c4a';
    ctx.fillRect(1, 9, w - 2, 5);
    ctx.fillStyle = '#cf9a63';
    ctx.fillRect(1, 9, w - 2, 1);
    ctx.fillStyle = '#7a4c2c';
    ctx.fillRect(1, 14, w - 2, 2);

    // коробка с коньками на скамейке
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(9, 4, 14, 7);
    ctx.fillStyle = '#c9a26b';
    ctx.fillRect(9, 4, 14, 2);
    ctx.fillStyle = '#b7453f';
    ctx.fillRect(15, 4, 2, 7);
    // сложенный шарф
    ctx.fillStyle = '#f0e2c8';
    ctx.fillRect(w - 24, 5, 12, 4);
    ctx.fillStyle = '#b7453f';
    ctx.fillRect(w - 24, 7, 12, 1);
    return c;
  }

  function buildCoatRack(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const cx = w / 2;

    ellipseFill(ctx, cx, h - 2, w * 0.38, 3, 'rgba(50, 30, 18, 0.22)');

    // основание и стойка
    ctx.fillStyle = '#3f2616';
    ctx.fillRect(cx - 7, h - 4, 14, 3);
    ctx.fillRect(cx - 1, 5, 2, h - 8);
    ctx.fillStyle = '#7a4c2c';
    ctx.fillRect(cx - 1, 5, 1, h - 8);
    ctx.fillRect(cx - 8, 8, 16, 2);
    ctx.fillStyle = '#4c2d1a';
    ctx.fillRect(cx - 8, 8, 3, 2);
    ctx.fillRect(cx + 5, 8, 3, 2);

    // пальто слева
    ctx.fillStyle = '#2f3f5c';
    ctx.fillRect(2, 10, 10, 21);
    ctx.fillStyle = '#3d5074';
    ctx.fillRect(3, 11, 3, 16);
    ctx.fillStyle = '#22304a';
    ctx.fillRect(2, 29, 10, 2);
    ctx.fillRect(8, 12, 1, 16);
    ctx.fillStyle = '#e0b35e';
    ctx.fillRect(8, 18, 1, 1);
    ctx.fillRect(8, 23, 1, 1);
    ctx.fillStyle = '#d9c7ab';
    ctx.fillRect(4, 10, 6, 2);

    // шарф и шапка на крючках
    ctx.fillStyle = '#b7453f';
    ctx.fillRect(cx + 3, 10, 2, 15);
    ctx.fillStyle = '#8f2f30';
    ctx.fillRect(cx + 3, 14, 2, 1);
    ctx.fillRect(cx + 3, 19, 2, 1);
    ellipseFill(ctx, cx + 4.5, 9.5, 3.2, 3.2, '#f0e2c8');
    ellipseFill(ctx, cx + 4.5, 9.5, 1.7, 1.7, '#d9c7ab');

    // коньки висят на стойке
    ctx.fillStyle = '#f7f3ec';
    ctx.fillRect(cx - 4, 25, 5, 5);
    ctx.fillRect(cx - 3, 23, 2, 3);
    ctx.fillStyle = '#9db3d6';
    ctx.fillRect(cx - 3, 23, 2, 1);
    ctx.fillStyle = '#dfe7f2';
    ctx.fillRect(cx - 4, 31, 6, 1);
    return c;
  }

  function buildExitDoor(o) {
    const w = Math.ceil(o.w * TILE);
    const h = Math.ceil(o.h * TILE);
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    // табличка «Выход» над дверью
    ctx.fillStyle = '#3d2415';
    ctx.fillRect(2, 0, w - 4, 10);
    ctx.fillStyle = '#5c3d26';
    ctx.fillRect(3, 1, w - 6, 8);
    drawPixelText(ctx, 'Выход', w / 2, 5, 8, '#ffe4ad');

    // дверная коробка
    ctx.fillStyle = '#3d2415';
    ctx.fillRect(3, 10, w - 6, h - 10);
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(5, 12, w - 10, h - 12);
    // полотно
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(8, 14, w - 16, h - 14);
    ctx.fillStyle = '#9c6a40';
    ctx.fillRect(10, 16, w - 20, 5);
    ctx.fillRect(10, 24, w - 20, h - 26);
    ctx.fillStyle = '#70452a';
    ctx.fillRect(10, 22, w - 20, 1);
    // окошко
    ctx.fillStyle = '#b9dcf2';
    ctx.fillRect(12, 17, 8, 3);
    ctx.fillStyle = '#7fa8c4';
    ctx.fillRect(15, 17, 1, 3);
    // ручка
    ctx.fillStyle = '#e0b35e';
    ctx.fillRect(w - 13, Math.round(h * 0.62), 3, 3);
    ctx.fillStyle = '#f5dd93';
    ctx.fillRect(w - 13, Math.round(h * 0.62), 1, 1);
    // порожек
    ctx.fillStyle = '#4c2d1a';
    ctx.fillRect(4, h - 2, w - 8, 2);
    return c;
  }

  const OBJECT_BUILDERS = {
    fenceH: buildFenceH,
    fenceV: buildFenceV,
    fir: buildFir,
    building: buildBuilding,
    rental: buildRental,
    tent: buildTent,
    bench: buildBench,
    sign: buildSign,
    lantern: buildLantern,
    drift: buildDrift,
    rink: buildRink,
    rug: buildRug,
    window: buildWindow,
    shopSign: buildShopSign,
    skateRack: buildSkateRack,
    counter: buildCounter,
    clerk: buildClerk,
    inBench: buildInBench,
    coatRack: buildCoatRack,
    exitDoor: buildExitDoor
  };

  function getObjectSprite(o) {
    const key = [o.type, o.w, o.h, o.variant || '', o.label || '', o.gateW || ''].join('|');
    if (!Object.prototype.hasOwnProperty.call(objectCache, key)) {
      const builder = OBJECT_BUILDERS[o.type];
      objectCache[key] = builder ? builder(o) : null;
    }
    return objectCache[key];
  }

  function setDir(ent, dir) {
    if (ent.dir !== dir) ent.dir = dir;
  }

  // ===== Люди на катке и площади (фоновые NPC) =====
  // Рисуются процедурными пиксель-спрайтами 32×40 в том же масштабе, что и
  // герои: зимние куртки-пуховики, шапки с помпонами, шарфы, коньки у катающихся.
  const NPC_PALETTES = [
    { coat: '#c84b4b', coatDark: '#9a3639', hat: '#f3eee2', hatDark: '#d8cfba', scarf: '#f2c14e', scarfDark: '#d19f32', skin: '#f7d2b4', hair: '#5c3a24', pants: '#2b2b3a', boot: '#1c1c26', blade: '#d5ebf7', mitten: '#f2c14e' },
    { coat: '#3f86a8', coatDark: '#2f6785', hat: '#ffd166', hatDark: '#e0ad3f', scarf: '#f5f1e8', scarfDark: '#d9d2c2', skin: '#f2c9a0', hair: '#7b4a2a', pants: '#262633', boot: '#181822', blade: '#cfe6f5', mitten: '#ffd166' },
    { coat: '#d98b2b', coatDark: '#ad6a1c', hat: '#3d4a7a', hatDark: '#2c365c', scarf: '#86c7e8', scarfDark: '#5fa4c8', skin: '#f7d2b4', hair: '#3c2a1e', pants: '#2d2d3e', boot: '#1d1d28', blade: '#d5ebf7', mitten: '#3d4a7a' },
    { coat: '#7a5bb5', coatDark: '#5d4390', hat: '#f7a1b5', hatDark: '#d97e93', scarf: '#ffe08a', scarfDark: '#ddba62', skin: '#f5cdaa', hair: '#b3713f', pants: '#2a2a3a', boot: '#1b1b25', blade: '#cfe6f5', mitten: '#f7a1b5' },
    { coat: '#4f9a6a', coatDark: '#3a7750', hat: '#c94f4f', hatDark: '#9c3a3d', scarf: '#f3eee2', scarfDark: '#d6cfbf', skin: '#f2c9a0', hair: '#4a3222', pants: '#2b303a', boot: '#1b2028', blade: '#d5ebf7', mitten: '#c94f4f' },
    { coat: '#5a5f8c', coatDark: '#43476c', hat: '#86c7e8', hatDark: '#5fa4c8', scarf: '#f7a1b5', scarfDark: '#d97e93', skin: '#f7d2b4', hair: '#2f2620', pants: '#252532', boot: '#17171f', blade: '#cfe6f5', mitten: '#f7a1b5' },
    { coat: '#e0b34a', coatDark: '#b78c30', hat: '#8a4f7d', hatDark: '#683a5e', scarf: '#8a4f7d', scarfDark: '#683a5e', skin: '#f5cdaa', hair: '#6b4326', pants: '#2c2c3b', boot: '#1c1c26', blade: '#d5ebf7', mitten: '#8a4f7d' },
    { coat: '#8c5a3c', coatDark: '#6c4229', hat: '#4f9a6a', hatDark: '#3a7750', scarf: '#f2c14e', scarfDark: '#d19f32', skin: '#f2c9a0', hair: '#3c2a1e', pants: '#2a2a36', boot: '#1a1a22', blade: '#d5ebf7', mitten: '#4f9a6a' },
    { coat: '#c76a8e', coatDark: '#9d4d6e', hat: '#f3eee2', hatDark: '#d8cfba', scarf: '#7a5bb5', scarfDark: '#5d4390', skin: '#f7d2b4', hair: '#8c5730', pants: '#2b2b3a', boot: '#1c1c26', blade: '#d5ebf7', mitten: '#7a5bb5' },
    { coat: '#3d6fb0', coatDark: '#2c5488', hat: '#f2c14e', hatDark: '#d19f32', scarf: '#f3eee2', scarfDark: '#d6cfbf', skin: '#f2c9a0', hair: '#4a3222', pants: '#262633', boot: '#181822', blade: '#cfe6f5', mitten: '#f2c14e' }
  ];

  function drawNpcSprite(ctx, npc, frame, footX, footY) {
    const p = NPC_PALETTES[npc.palette % NPC_PALETTES.length];
    if (!p) return;
    const ox = Math.round(footX) - 16;
    const oy = Math.round(footY) - 40;
    const bob = (frame === 1 || frame === 2) ? 1 : 0;
    const liftL = frame === 1 ? 1 : 0;
    const liftR = frame === 2 ? 1 : 0;
    const swingL = frame === 1 ? 1 : 0;
    const swingR = frame === 2 ? 1 : 0;
    const dir = npc.dir || 'down';

    // верх корпуса (с покачиванием), низ — ноги/коньки (с шагом)
    const up = function (x, y, w, h, c) {
      ctx.fillStyle = c;
      ctx.fillRect(ox + x, oy + y - bob, w, h);
    };
    const lo = function (x, y, w, h, c) {
      ctx.fillStyle = c;
      ctx.fillRect(ox + x, oy + y, w, h);
    };

    // ноги, обувь / коньки
    if (npc.skates) {
      lo(10, 33, 5, 4 - liftL, p.pants);
      lo(10, 37 - liftL, 5, 2, p.boot);
      lo(9, 39 - liftL, 7, 1, p.blade);
      lo(19, 33, 5, 4 - liftR, p.pants);
      lo(19, 37 - liftR, 5, 2, p.boot);
      lo(18, 39 - liftR, 7, 1, p.blade);
    } else {
      lo(10, 33, 5, 4 - liftL, p.pants);
      lo(10, 37 - liftL, 5, 3 - liftL, p.boot);
      lo(19, 33, 5, 4 - liftR, p.pants);
      lo(19, 37 - liftR, 5, 3 - liftR, p.boot);
    }

    // длинные волосы за спиной
    if (npc.longHair) {
      up(7, 12, 4, 13, p.hair);
      up(21, 12, 4, 13, p.hair);
    }

    // рукава и варежки
    up(5, 22 + swingL, 4, 8, p.coat);
    up(5, 29 + swingL, 4, 1, p.coatDark);
    up(5, 30 + swingL, 4, 4, p.mitten);
    up(23, 22 + swingR, 4, 8, p.coat);
    up(23, 29 + swingR, 4, 1, p.coatDark);
    up(23, 30 + swingR, 4, 4, p.mitten);

    // пуховик
    up(8, 20, 16, 14, p.coat);
    up(8, 24, 16, 1, p.coatDark);
    up(8, 28, 16, 1, p.coatDark);
    up(8, 32, 16, 2, p.coatDark);
    if (dir !== 'up') {
      // молния и карманы
      up(15, 21, 2, 11, p.coatDark);
      up(10, 29, 3, 2, p.coatDark);
      up(19, 29, 3, 2, p.coatDark);
    }

    // шарф
    up(9, 18, 14, 3, p.scarf);
    up(9, 20, 14, 1, p.scarfDark);
    if (dir !== 'up') {
      up(9, 20, 3, 6, p.scarf);
      up(9, 23, 3, 1, p.scarfDark);
    }

    // голова
    if (dir === 'up') {
      up(10, 10, 12, 9, p.hair);
    } else {
      up(9, 10, 14, 8, p.hair);
      if (dir === 'left') up(10, 11, 10, 7, p.skin);
      else if (dir === 'right') up(12, 11, 10, 7, p.skin);
      else up(11, 11, 10, 7, p.skin);

      // пряди у лица
      if (dir === 'down') {
        up(9, 12, 2, 6, p.hair);
        up(21, 12, 2, 6, p.hair);
      } else if (dir === 'left') {
        up(20, 12, 3, 8, p.hair);
        up(11, 11, 9, 1, p.hair);
      } else {
        up(9, 12, 3, 8, p.hair);
        up(12, 11, 9, 1, p.hair);
      }

      // лицо: глаза, румянец, улыбка
      if (dir === 'down') {
        up(12, 14, 2, 2, '#24242c');
        up(18, 14, 2, 2, '#24242c');
        up(11, 16, 2, 1, '#f0a79a');
        up(19, 16, 2, 1, '#f0a79a');
        up(15, 17, 2, 1, '#b9605a');
      } else if (dir === 'left') {
        up(12, 14, 2, 2, '#24242c');
        up(11, 16, 2, 1, '#f0a79a');
        up(11, 17, 2, 1, '#b9605a');
      } else {
        up(18, 14, 2, 2, '#24242c');
        up(19, 16, 2, 1, '#f0a79a');
        up(19, 17, 2, 1, '#b9605a');
      }
    }

    // шапка с помпоном
    up(14, 1, 4, 1, p.scarf);
    up(13, 2, 6, 3, p.scarf);
    up(9, 4, 14, 6, p.hat);
    up(9, 6, 14, 1, p.hatDark);
    up(8, 8, 16, 3, p.hat);
    up(8, 10, 16, 1, p.hatDark);
  }

  const world = {
    chapter: null,
    location: 'rink', // 'rink' — зимняя площадь, 'rental' — павильон проката
    rented: false,    // коньки арендованы: пара ходит в зимней одежде и коньках
    lock: 0,          // короткая блокировка ввода на время перехода/вспышки
    refreshFx: 0,     // остаток «магической» вспышки обновления, сек
    refreshMax: 1,
    triggered: false,
    tiles: [],
    mapW: 0,
    mapH: 0,
    leader: null,
    follower: null,
    trail: [],
    vel: { x: 0, y: 0 },
    time: 0,
    cam: { x: 0, y: 0, ready: false },
    objects: [],
    objectSprites: [],
    colliders: [],
    iceZones: [],
    interactions: [],
    nearInteraction: null,
    snow: [],
    snowEnabled: false,
    holdingHands: false, // пара идёт за ручки (сохраняется при входе в помещения)
    holdSide: 1,         // с какой стороны от лидера идёт партнёр
    pose: null,          // 'hug' | 'kiss' | null
    poseTime: 0,
    poseMax: 0,
    poseHeartTimer: 0,
    hearts: [],          // сердечки и искры над парой
    npcs: [],            // фоновые люди: катающиеся на катке и прохожие
    storyCooldown: 0,    // пауза после сюжетной сцены, чтобы триггер не сработал повторно
    focus: null,         // {x, y} в пикселях мира: камера смотрит на локацию сцены
    gateBlocked: false,  // в этом кадре путь упёрся в закрытый проём катка (без коньков)
    gateHintCd: 0,       // пауза перед повтором подсказки «возьмите коньки»

    init: function (chapter) {
      this.chapter = chapter;
      this.location = 'rink';
      this.rented = false;
      this.lock = 0;
      this.refreshFx = 0;
      this.refreshMax = 1;
      this.triggered = false;
      this.time = 0;
      this.holdingHands = false;
      this.holdSide = 1;
      this.pose = null;
      this.poseTime = 0;
      this.poseMax = 0;
      this.poseHeartTimer = 0;
      this.hearts = [];
      this.npcs = [];
      this.storyCooldown = 0;
      this.focus = null;
      this.gateBlocked = false;
      this.gateHintCd = 0;
      this.loadScene(chapter, {
        snow: chapter.weather === 'snow' || chapter.biome === 'winter'
      });

      const spawn = chapter.spawn || { x: 2, y: 2 };
      const sx = (spawn.x + 0.5) * TILE;
      const sy = (spawn.y + 1) * TILE - 2;

      // Ведомая стоит позади лидера: он смотрит вниз, значит, «позади» — сверху.
      this.placePair(sx, sy, 'down', sx, sy - FOLLOWER_GAP);
      this.cam.ready = false;
      this.snapCamera();
    },

    // Загружает тайлмап и объекты сцены (площадь или интерьер проката).
    loadScene: function (data, opts) {
      opts = opts || {};
      buildCache();

      const legend = data.legend || {};
      const rows = data.map || [];

      this.mapH = rows.length;
      this.mapW = 0;
      rows.forEach((row) => {
        this.mapW = Math.max(this.mapW, row.length);
      });

      const mapW = this.mapW;
      this.tiles = rows.map(function (row) {
        const line = [];
        for (let x = 0; x < mapW; x++) {
          const ch = row[x] || '.';
          line.push(legend[ch] || 'grass');
        }
        return line;
      });

      // объекты карты: спрайты строятся один раз и кэшируются по типу/размеру
      this.objects = (data.objects || []).slice();
      this.objectSprites = this.objects.map(function (o) { return getObjectSprite(o); });
      this.colliders = [];
      this.iceZones = [];
      const self = this;
      this.objects.forEach(function (o) {
        if (o.type === 'rink') {
          const cx = (o.x + o.w / 2) * TILE;
          const cy = (o.y + o.h / 2) * TILE;
          const rx = (o.w * TILE) / 2;
          const ry = (o.h * TILE) / 2;
          const gate = (o.gateW || 2.6) * TILE;
          self.colliders.push({
            kind: 'rink',
            cx: cx,
            cy: cy,
            rx: rx,
            ry: ry,
            gateLeft: cx - gate / 2,
            gateRight: cx + gate / 2
          });
          // зона скольжения совпадает с чашей льда из buildRink (0.68 радиуса)
          self.iceZones.push({ cx: cx, cy: cy, rx: rx * 0.68, ry: ry * 0.68 });
        } else if (o.solid) {
          o.solid.forEach(function (r) {
            self.colliders.push({
              kind: 'rect',
              x: (o.x + r[0]) * TILE,
              y: (o.y + r[1]) * TILE,
              w: r[2] * TILE,
              h: r[3] * TILE
            });
          });
        }
      });

      // интерактивные точки: объект с полем interact даёт кнопку действия
      this.interactions = [];
      this.nearInteraction = null;
      this.objects.forEach(function (o) {
        if (!o.interact) return;
        // interact.point — необязательная точка в тайлах карты (для стоек,
        // продавца за прилавком и дверей); по умолчанию — центр у подошвы.
        const custom = Array.isArray(o.interact.point);
        const ix = custom ? o.interact.point[0] * TILE : (o.x + o.w / 2) * TILE;
        const iy = custom ? o.interact.point[1] * TILE : (o.y + o.h) * TILE + 4;
        self.interactions.push({
          id: o.interact.id || o.type,
          label: o.interact.label || '',
          x: ix,
          y: iy,
          radius: o.interact.radius || 28
        });
      });

      // снегопад только на улице (в павильоне проката его нет)
      this.snowEnabled = !!opts.snow;
      this.snow = [];
      if (this.snowEnabled) {
        for (let i = 0; i < 120; i++) {
          this.snow.push({
            x: seeded(i * 97 + 11) * VIEW_W,
            y: seeded(i * 53 + 7) * VIEW_H,
            spd: 14 + seeded(i * 31 + 3) * 22,
            drift: (seeded(i * 17 + 5) - 0.5) * 14,
            size: seeded(i * 13 + 9) > 0.82 ? 2 : 1,
            alpha: 0.35 + seeded(i * 23 + 1) * 0.55
          });
        }
      }

      // фоновые люди: только на зимней улице (на катке и у палаток)
      this.buildNpcs();
    },

    // Собирает фоновых людей для текущей сцены: катающихся на льду катка
    // и прохожих/зевак на дороге и у палаток. В помещениях (прокат) людей нет.
    buildNpcs: function () {
      this.npcs = [];
      if (this.location !== 'rink') return;

      let rink = null;
      for (let i = 0; i < this.objects.length; i++) {
        if (this.objects[i].type === 'rink') { rink = this.objects[i]; break; }
      }
      if (!rink) return;

      const cx = (rink.x + rink.w / 2) * TILE;
      const cy = (rink.y + rink.h / 2) * TILE;
      // чаша льда — 0.68 от радиуса катка (как в iceZones и buildRink)
      const rx = (rink.w * TILE * 0.5) * 0.68;
      const ry = (rink.h * TILE * 0.5) * 0.68;

      // Катающиеся: концентрические эллипсы внутри чаши, кто-то по часовой,
      // кто-то против; скорости и радиусы разные, чтобы не шли строем.
      const skaters = [
        { s: 0.84, ox: -4, oy: -2, spd: 0.34, dir: 1, a0: 0.2, pal: 0, long: false },
        { s: 0.78, ox: 5, oy: 3, spd: 0.44, dir: -1, a0: 2.1, pal: 1, long: true },
        { s: 0.70, ox: -6, oy: 3, spd: 0.50, dir: 1, a0: 4.0, pal: 2, long: false },
        { s: 0.62, ox: 3, oy: -4, spd: 0.58, dir: -1, a0: 1.1, pal: 3, long: true },
        { s: 0.55, ox: -2, oy: 1, spd: 0.66, dir: 1, a0: 5.2, pal: 4, long: false },
        { s: 0.48, ox: 6, oy: 0, spd: 0.74, dir: -1, a0: 3.2, pal: 5, long: false },
        { s: 0.88, ox: 0, oy: 0, spd: 0.30, dir: -1, a0: 0.9, pal: 6, long: true }
      ];
      for (let i = 0; i < skaters.length; i++) {
        const d = skaters[i];
        const npc = {
          kind: 'skate',
          cx: cx + d.ox,
          cy: cy + d.oy,
          rx: rx * d.s,
          ry: ry * d.s,
          angle: d.a0,
          omega: d.spd * d.dir,
          x: cx, y: cy, dir: 'down',
          palette: d.pal,
          longHair: !!d.long,
          skates: true,
          animT: seeded(i * 41 + 7),
          moving: true
        };
        this.placeNpcOnOrbit(npc);
        this.npcs.push(npc);
      }

      // Прохожие на дороге: неспешно идут вдоль и разворачиваются у краёв.
      const walkers = [
        { x1: 8.5 * TILE, x2: 31 * TILE, y: 19.35 * TILE, spd: 22, pal: 7, long: false, t: 0.35 },
        { x1: 12 * TILE, x2: 27.5 * TILE, y: 19.75 * TILE, spd: 18, pal: 8, long: true, t: 0.8 }
      ];
      for (let i = 0; i < walkers.length; i++) {
        const w = walkers[i];
        const npc = {
          kind: 'walk',
          x1: w.x1, x2: w.x2, y: w.y,
          dirSign: i === 0 ? 1 : -1,
          spd: w.spd,
          x: w.x1 + (w.x2 - w.x1) * w.t,
          dir: i === 0 ? 'right' : 'left',
          palette: w.pal,
          longHair: !!w.long,
          skates: false,
          animT: seeded(i * 19 + 3),
          moving: true
        };
        this.npcs.push(npc);
      }

      // Зеваки и покупатели у катка, палаток и проката.
      const idlers = [
        { x: 15.4 * TILE, y: 17.75 * TILE, dir: 'right', pal: 9, long: false },
        { x: 16.7 * TILE, y: 24.35 * TILE, dir: 'up', pal: 3, long: true },
        { x: 24.6 * TILE, y: 24.15 * TILE, dir: 'up', pal: 5, long: true },
        { x: 8.5 * TILE, y: 13.35 * TILE, dir: 'up', pal: 4, long: false },
        { x: 17.35 * TILE, y: 17.15 * TILE, dir: 'right', pal: 0, long: false }
      ];
      for (let i = 0; i < idlers.length; i++) {
        const d = idlers[i];
        this.npcs.push({
          kind: 'idle',
          x: d.x, y: d.y, dir: d.dir,
          palette: d.pal,
          longHair: !!d.long,
          skates: false,
          animT: 0,
          moving: false
        });
      }
    },

    // Пересчитывает позицию и направление катающегося по его эллипсу.
    placeNpcOnOrbit: function (n) {
      const c = Math.cos(n.angle);
      const s = Math.sin(n.angle);
      n.x = n.cx + c * n.rx;
      n.y = n.cy + s * n.ry;
      const vx = -s * n.rx * n.omega;
      const vy = c * n.ry * n.omega;
      if (Math.abs(vx) > Math.abs(vy) * 1.05) {
        n.dir = vx > 0 ? 'right' : 'left';
      } else {
        n.dir = vy > 0 ? 'down' : 'up';
      }
    },

    updateNpcs: function (dt) {
      for (let i = 0; i < this.npcs.length; i++) {
        const n = this.npcs[i];
        if (n.kind === 'skate') {
          n.angle += n.omega * dt;
          this.placeNpcOnOrbit(n);
          n.animT += dt * (0.55 + Math.abs(n.omega) * 1.8);
        } else if (n.kind === 'walk') {
          n.x += n.spd * n.dirSign * dt;
          if (n.x >= n.x2) { n.x = n.x2; n.dirSign = -1; }
          else if (n.x <= n.x1) { n.x = n.x1; n.dirSign = 1; }
          n.dir = n.dirSign > 0 ? 'right' : 'left';
          n.animT += dt * 3.4;
        }
      }
    },

    // Камера на время сюжетной сцены смотрит на её локацию (тайлы карты).
    setFocus: function (tx, ty) {
      this.focus = { x: tx * TILE, y: ty * TILE };
      this.cam.ready = false;
      this.snapCamera();
    },

    clearFocus: function () {
      this.focus = null;
      this.cam.ready = false;
      this.snapCamera();
    },

    // Останавливает пару на время диалога: скорость сброшена, а след
    // перестроен так, чтобы ведомая не «подтягивалась» и не уезжала.
    freezePair: function () {
      const lead = this.leader;
      const fol = this.follower;
      if (!lead || !fol) return;
      this.vel.x = 0;
      this.vel.y = 0;
      lead.moving = false;
      fol.moving = false;
      lead.anim = 0;
      fol.anim = 0;

      const dx = fol.x - lead.x;
      const dy = fol.y - lead.y;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;
      const gap = Math.max(dist, FOLLOWER_GAP);
      this.trail = [];
      for (let i = 0; i < 8; i++) {
        const step = i === 0 ? 0 : (gap + (i - 1) * 8);
        this.trail.push({ x: lead.x + ux * step, y: lead.y + uy * step });
      }
    },

    // Ставит пару в заданные точки и строит след так, чтобы ведомая
    // осталась на своём месте, пока лидер не пошёл.
    placePair: function (lx, ly, dir, fx, fy) {
      const outfit = this.rented ? 'winter' : null;
      const d = dir || 'down';
      this.leader = { hero: 'him', x: lx, y: ly, dir: d, anim: 0, moving: false, outfit: outfit };
      this.follower = { hero: 'her', x: fx, y: fy, dir: d, anim: 0, moving: false, outfit: outfit };
      this.vel.x = 0;
      this.vel.y = 0;

      const dx = fx - lx;
      const dy = fy - ly;
      const dist = Math.hypot(dx, dy);
      const ux = dist > 0.001 ? dx / dist : 0;
      const uy = dist > 0.001 ? dy / dist : 1;
      this.trail = [];
      for (let i = 0; i < 8; i++) {
        const step = i === 0 ? 0 : (FOLLOWER_GAP + (i - 1) * 8);
        this.trail.push({ x: lx + ux * step, y: ly + uy * step });
      }

      // Если пара держится за руки, она входит в помещение и выходит из него
      // тоже рядом, а не гуськом.
      if (this.holdingHands) {
        this.snapHoldPose();
        this.rebuildTrailBehind();
      }
    },

    // Расстояние между героями «за ручки» анфас/со спины: 14 px в любом
    // наряде — фигуры вплотную, их собственные кисти на боках смыкаются без
    // дорисовки поверх спрайтов (зимний оверлей с рукавами-«палками» убран).
    holdGap: function () {
      return HOLD_GAP;
    },

    // Смещение партнёра относительно лидера. Анфас/со спины — сбоку (side
    // задаёт сторону). В профиль пара стоит на одной вертикали по глубине:
    // смотрят вправо — партнёрша позади (выше на HOLD_DEPTH, виден юноша),
    // смотрят влево — партнёрша впереди (ниже, видна девушка); side в профиль
    // не влияет, порядок задан направлением.
    holdOffset: function (dir, side) {
      const s = side || 1;
      if (dir === 'up') return { x: -this.holdGap(dir) * s, y: 0 };
      if (dir === 'down') return { x: this.holdGap(dir) * s, y: 0 };
      return { x: 0, y: dir === 'right' ? -HOLD_DEPTH : HOLD_DEPTH };
    },

    // Свободна ли узкая колонка хитбокса в точке (x, y) (центр ног):
    // тайлы и коллайдеры на высоте тела y−5…y−1. Точку на самой линии ног
    // (y) брать нельзя: препятствие может начинаться на пиксель ниже подошв,
    // и персонаж стоит перед ним свободно, а проверка ложно считала бы путь
    // перекрытым.
    pointBlocked: function (x, y) {
      const tx = Math.floor(x / TILE);
      for (let dy = -5; dy <= -1; dy += 2) {
        const py = y + dy;
        const name = this.tileAt(tx, Math.floor(py / TILE));
        if (!name) return true;
        const def = TILE_DEFS[name];
        if (!def || def.solid) return true;
        if (this.colliderAt(x, py)) return true;
      }
      return false;
    },

    // Между лидером и местом партнёра не должно быть стены/забора/объекта:
    // иначе пара «за руки» окажется по разные стороны препятствия (тонкий
    // забор/борт проходит ровно в просвет между хитбоксами).
    holdPathClear: function (lx, ly, tx, ty) {
      for (let i = 1; i <= 4; i++) {
        const t = i / 5;
        if (this.pointBlocked(lx + (tx - lx) * t, ly + (ty - ly) * t)) return false;
      }
      return true;
    },

    // Свободная позиция для партнёра «за ручки» относительно точки (x, y)
    // лидера. Если выбранная сторона занята стеной/объектом или между
    // героями препятствие, анфас/со спины пробуем другую сторону; в профиль
    // альтернативы нет (порядок по глубине задан направлением) — null.
    holdSpot: function (x, y, dir, side) {
      const s = side || 1;
      const off = this.holdOffset(dir, s);
      if (!this.blocked(x + off.x, y + off.y) &&
          this.holdPathClear(x, y, x + off.x, y + off.y)) {
        return { x: x + off.x, y: y + off.y, dx: off.x, dy: off.y, side: s };
      }
      if (dir === 'up' || dir === 'down') {
        const alt = this.holdOffset(dir, -s);
        if (!this.blocked(x + alt.x, y + alt.y) &&
            this.holdPathClear(x, y, x + alt.x, y + alt.y)) {
          return { x: x + alt.x, y: y + alt.y, dx: alt.x, dy: alt.y, side: -s };
        }
      }
      return null;
    },

    // Мгновенно ставит партнёра рядом (для входа в помещение/аренды коньков).
    snapHoldPose: function () {
      const lead = this.leader;
      const fol = this.follower;
      if (!lead || !fol) return;
      let spot = this.holdSpot(lead.x, lead.y, lead.dir, this.holdSide);
      // Если рядом с лидером для партнёра нет места (лидер прижался к стене
      // или углу), сдвигаем пару на ближайшую свободную позицию: партнёр не
      // должен оказаться внутри препятствия.
      if (!spot) {
        const shifts = [
          [0, -4], [0, 4], [-4, 0], [4, 0],
          [0, -8], [0, 8], [-8, 0], [8, 0],
          [0, -12], [0, 12], [-12, 0], [12, 0],
          [0, -16], [0, 16], [-16, 0], [16, 0]
        ];
        for (let i = 0; i < shifts.length; i++) {
          const nx = lead.x + shifts[i][0];
          const ny = lead.y + shifts[i][1];
          if (this.blocked(nx, ny)) continue;
          spot = this.holdSpot(nx, ny, lead.dir, this.holdSide);
          if (spot) {
            lead.x = nx;
            lead.y = ny;
            break;
          }
        }
      }
      if (spot) {
        this.holdSide = spot.side;
        fol.x = spot.x;
        fol.y = spot.y;
      } else {
        // Совсем нет места (например, лидер зажат в угол): партнёр остаётся
        // в точке лидера, но не внутрь стены.
        fol.x = lead.x;
        fol.y = lead.y;
      }
      fol.dir = lead.dir;
      fol.moving = false;
      fol.anim = 0;
    },

    // След для обычного режима «гуськом»: точки уходят назад от лидера.
    rebuildTrailBehind: function () {
      const lead = this.leader;
      if (!lead) return;
      let bx = 0;
      let by = 0;
      if (lead.dir === 'down') by = -1;
      else if (lead.dir === 'up') by = 1;
      else if (lead.dir === 'left') bx = 1;
      else bx = -1;

      this.trail = [];
      for (let i = 0; i < 8; i++) {
        const step = i === 0 ? 0 : (FOLLOWER_GAP + (i - 1) * 8);
        this.trail.push({ x: lead.x + bx * step, y: lead.y + by * step });
      }
    },

    // Взяться за ручки: партнёр встаёт рядом и идёт бок о бок до отмены.
    holdHands: function () {
      if (this.holdingHands) return false;
      this.pose = null;
      this.poseTime = 0;
      this.holdingHands = true;
      this.holdSide = 1;
      this.snapHoldPose();
      this.rebuildTrailBehind();
      return true;
    },

    releasePartner: function () {
      if (!this.holdingHands) return false;
      this.holdingHands = false;
      this.rebuildTrailBehind();
      return true;
    },

    // Обняться / поцеловаться: пара останавливается, герои разворачиваются
    // друг к другу, над ними летят сердечки. Через пару секунд всё возвращается.
    startPose: function (kind) {
      if (kind !== 'hug' && kind !== 'kiss') return false;
      if (this.pose) return false;

      const lead = this.leader;
      const fol = this.follower;
      if (!lead || !fol) return false;

      this.holdingHands = false;
      this.pose = kind;
      this.poseMax = kind === 'kiss' ? POSE_KISS : POSE_HUG;
      this.poseTime = 0;
      this.poseHeartTimer = 0;
      this.vel.x = 0;
      this.vel.y = 0;

      const dist = kind === 'kiss' ? 8 : 11;
      // Предпочитаем сторону, где партнёрша уже стоит; если там стена —
      // пробуем другую. Если места нет с обеих сторон (узкий проход/угол),
      // остаёмся на месте и просто поворачиваемся друг к другу, не вталкивая
      // партнёршу в стену.
      const prefer = fol.x < lead.x ? -1 : 1;
      let side = 0;
      if (!this.blocked(lead.x + dist * prefer, lead.y)) side = prefer;
      else if (!this.blocked(lead.x - dist * prefer, lead.y)) side = -prefer;
      if (side !== 0) {
        fol.x = lead.x + dist * side;
        fol.y = lead.y;
        lead.dir = side > 0 ? 'right' : 'left';
        fol.dir = side > 0 ? 'left' : 'right';
      } else {
        const toward = Math.sign(fol.x - lead.x) || 1;
        lead.dir = toward > 0 ? 'right' : 'left';
        fol.dir = toward > 0 ? 'left' : 'right';
      }
      lead.moving = false;
      fol.moving = false;
      lead.anim = 0;
      fol.anim = 0;
      this.spawnHearts(kind === 'kiss' ? 9 : 6);
      return true;
    },

    spawnHearts: function (count) {
      const lead = this.leader;
      const fol = this.follower;
      if (!lead || !fol) return;
      const cx = (lead.x + fol.x) / 2;
      // Сердечки стартуют над головами (а не поверх лиц) и разлетаются веером.
      const cy = Math.min(lead.y, fol.y) - 48;
      for (let i = 0; i < count; i++) {
        const life = HEART_LIFE * (0.7 + Math.random() * 0.55);
        this.hearts.push({
          x: cx + (Math.random() - 0.5) * 40,
          y: cy + (Math.random() - 0.5) * 7,
          vx: (Math.random() - 0.5) * 16,
          vy: -8 - Math.random() * 12,
          life: life,
          maxLife: life,
          size: Math.random() > 0.82 ? 2 : 1,
          color: Math.random() > 0.5 ? '#ff8fb0' : '#ff5f8a'
        });
      }
    },

    updateHearts: function (dt) {
      for (let i = this.hearts.length - 1; i >= 0; i--) {
        const h = this.hearts[i];
        h.life -= dt;
        if (h.life <= 0) {
          this.hearts.splice(i, 1);
          continue;
        }
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.vy += 6 * dt;
        h.vx *= 0.985;
      }
    },

    startRefresh: function (duration) {
      this.refreshMax = duration || 0.8;
      this.refreshFx = this.refreshMax;
    },

    enterRental: function () {
      if (this.location !== 'rink' || !this.chapter || !this.chapter.interior) return false;
      this.location = 'rental';
      this.loadScene(this.chapter.interior, { snow: false });

      // Если коньки уже арендованы, продавец так и говорит — повторно не выдаёт.
      if (this.rented) {
        this.interactions.forEach(function (z) {
          if (z.id === 'rent-skates') z.label = 'Коньки уже арендованы';
        });
      }

      // Пара входит в павильон через нижнюю дверь и оказывается лицом к стойке.
      const lx = 12 * TILE;
      const ly = 8.6 * TILE;
      this.placePair(lx, ly, 'up', lx, ly + FOLLOWER_GAP);
      this.lock = 0.45;
      this.startRefresh(0.8);
      this.cam.ready = false;
      this.snapCamera();

      // В павильоне проката квест-трекер пересчитывается по состоянию:
      // до аренды — «Прокат: подойдите к стойке», после — «Выходите на каток».
      if (N.game && typeof N.game.syncQuest === 'function') N.game.syncQuest();
      return true;
    },

    rentSkates: function () {
      if (this.location !== 'rental') return false;
      if (this.rented) {
        if (N.game && typeof N.game.showToast === 'function') {
          N.game.showToast('Коньки уже арендованы — можно кататься!');
        }
        return false;
      }

      this.rented = true;
      this.interactions.forEach(function (z) {
        if (z.id === 'rent-skates') z.label = 'Коньки уже арендованы';
      });

      // Магическое обновление: пара уже стоит у стойки в зимней одежде и коньках.
      const lx = 12 * TILE;
      const ly = 7.4 * TILE;
      this.placePair(lx, ly, 'down', lx + FOLLOWER_GAP, ly);
      this.leader.outfit = 'winter';
      this.follower.outfit = 'winter';
      this.lock = 0.55;
      this.startRefresh(0.95);
      this.cam.ready = false;
      this.snapCamera();

      if (N.game && typeof N.game.showToast === 'function') {
        N.game.showToast('Коньки арендованы!');
      }
      // Субквест «Возьмите коньки в прокате» закрыт — трекер сам покажет
      // «Прокат · Выходите на каток» и отметит шаг галочкой.
      if (N.game && typeof N.game.syncQuest === 'function') N.game.syncQuest();
      return true;
    },

    exitRental: function () {
      if (this.location !== 'rental') return false;
      this.location = 'rink';
      this.loadScene(this.chapter, {
        snow: this.chapter.weather === 'snow' || this.chapter.biome === 'winter'
      });

      // Возвращаемся на площадь прямо к дверям проката (чуть ниже вывески,
      // чтобы пара не закрывала табличку «Прокат»).
      const lx = 6.5 * TILE;
      const ly = 13.6 * TILE;
      this.placePair(lx, ly, 'down', lx + FOLLOWER_GAP, ly);
      this.lock = 0.45;
      this.startRefresh(0.7);
      this.cam.ready = false;
      this.snapCamera();

      if (N.game && typeof N.game.showToast === 'function') {
        N.game.showToast('Снова на катке');
      }
      // Возвращаем постоянный квест по текущему прогрессу сюжета.
      if (N.game && typeof N.game.syncQuest === 'function') {
        N.game.syncQuest();
      }
      return true;
    },

    checkTrigger: function () {
      if (!this.leader) return;
      if (this.location !== 'rink') return;
      const tr = this.chapter.trigger;
      if (!tr) return;

      const lx = Math.floor(this.leader.x / TILE);
      const ly = Math.floor(this.leader.y / TILE);
      const fx = Math.floor(this.follower.x / TILE);
      const fy = Math.floor(this.follower.y / TILE);

      // проверяем лидера и ведомого — если кто-то в триггерной зоне
      const inTrigger = (lx >= tr.x && lx < tr.x + tr.w && ly >= tr.y && ly < tr.y + tr.h) ||
                        (fx >= tr.x && fx < tr.x + tr.w && fy >= tr.y && fy < tr.y + tr.h);
      if (inTrigger && !N.engine.cutscene.active && !this.triggered) {
        this.triggered = true;
        N.engine.enterCutscene(this.chapter);
      }
    },

    findInteraction: function () {
      if (!this.leader || !this.interactions.length) return null;

      const lead = this.leader;
      let best = null;
      let bestDist = Infinity;

      for (let i = 0; i < this.interactions.length; i++) {
        const zone = this.interactions[i];
        const dist = Math.hypot(lead.x - zone.x, lead.y - zone.y);
        if (dist <= zone.radius && dist < bestDist) {
          best = zone;
          bestDist = dist;
        }
      }

      return best;
    },

    interact: function (zone) {
      if (!zone || N.engine.cutscene.active || this.lock > 0 || this.pose) return false;
      if (N.vn && (N.vn.active || N.vn.transitioning)) return false;
      if (N.game && typeof N.game.onInteract === 'function') {
        N.game.onInteract(zone);
        return true;
      }
      return false;
    },

    update: function (dt) {
      if (!this.leader) return;

      // Заставка/локации эпизода 2 (js/episode2.js): мир заморожен, ввод и
      // триггеры мира не работают; эпизод 2 получает кадр для ходьбы по залу.
      if (N.episode2 && N.episode2.active) {
        this.vel.x = 0;
        this.vel.y = 0;
        this.leader.moving = false;
        if (this.follower) this.follower.moving = false;
        if (typeof N.episode2.update === 'function') N.episode2.update(dt);
        return;
      }

      this.time += dt;
      if (this.lock > 0) this.lock = Math.max(0, this.lock - dt);
      if (this.refreshFx > 0) this.refreshFx = Math.max(0, this.refreshFx - dt);
      if (this.storyCooldown > 0) this.storyCooldown = Math.max(0, this.storyCooldown - dt);
      if (this.gateHintCd > 0) this.gateHintCd = Math.max(0, this.gateHintCd - dt);
      this.gateBlocked = false;
      this.updateHearts(dt);
      this.updateNpcs(dt);

      // На время перехода/магического обновления и во время объятий/поцелуя
      // пара замирает, ввод не копится.
      const locked = this.lock > 0;
      const posing = !!this.pose;
      // Пока открыт сюжетный диалог, герои стоят и не реагируют на ввод,
      // даже если клавиша/стик были зажаты до его открытия.
      const vnOpen = !!(N.vn && (N.vn.active || N.vn.transitioning));
      const rawInput = N.input.getVector();
      const input = (locked || posing || vnOpen) ? { x: 0, y: 0, active: false } : rawInput;
      const lead = this.leader;
      const fol = this.follower;

      if (posing) {
        this.vel.x = 0;
        this.vel.y = 0;
        lead.moving = false;
        fol.moving = false;
        lead.anim = 0;
        fol.anim = 0;

        this.poseTime += dt;
        this.poseHeartTimer += dt;
        if (this.poseHeartTimer >= 0.5) {
          this.poseHeartTimer = 0;
          this.spawnHearts(1);
        }
        if (this.poseTime >= this.poseMax) {
          this.pose = null;
          this.poseTime = 0;
          this.poseMax = 0;
          this.poseHeartTimer = 0;
          this.rebuildTrailBehind();
        }
      } else {
        // Скорость лидера плавно подтягивается к вводу: клавиша задаёт цель,
        // а персонаж выходит на неё за доли секунды. Так на границе кадра
        // скорость не скачет 0 ↔ SPEED и пара не дёргается.
        // На льду подтягивание в разы мягче: герой дольше разгоняется и,
        // отпустив клавиши, ещё какое-то время скользит по инерции.
        const onIce = this.onIce(lead.x, lead.y);
        const accel = onIce ? ICE_ACCEL : ACCEL;
        const topSpeed = (onIce ? ICE_SPEED : SPEED) * (this.holdingHands ? HOLD_SPEED : 1);

        // Направление по-прежнему берём от ввода: разворот мгновенный,
        // сглаживается только набранная скорость. Но «за ручки» пара
        // разворачивается только туда, где для партнёра есть свободное место:
        // если с нужной стороны стена/объект, лидер пробует вторую ось
        // (скольжение вдоль стены), а если свободного места нет совсем —
        // останавливается, чтобы не отрываться от партнёра и не вминать его
        // в стену.
        const dirsByInput = [];
        if (input.active) {
          const horiz = Math.abs(input.x) > 0.001;
          const vert = Math.abs(input.y) > 0.001;
          const hDir = input.x > 0 ? 'right' : 'left';
          const vDir = input.y > 0 ? 'down' : 'up';
          if (Math.abs(input.x) >= Math.abs(input.y)) {
            if (horiz) dirsByInput.push(hDir);
            if (vert) dirsByInput.push(vDir);
          } else {
            if (vert) dirsByInput.push(vDir);
            if (horiz) dirsByInput.push(hDir);
          }
        }
        let wantDir = null;
        let moveInput = input;
        if (dirsByInput.length) {
          if (!this.holdingHands) {
            wantDir = dirsByInput[0];
          } else {
            for (let di = 0; di < dirsByInput.length; di++) {
              const cand = dirsByInput[di];
              // При развороте на 180° (вниз ↔ вверх) партнёр остаётся с той
              // же стороны экрана, а не перебегает через лидера.
              const side = ((lead.dir === 'down' && cand === 'up') ||
                            (lead.dir === 'up' && cand === 'down'))
                ? -this.holdSide : this.holdSide;
              const spot = this.holdSpot(lead.x, lead.y, cand, side);
              if (spot) {
                wantDir = cand;
                this.holdSide = spot.side;
                break;
              }
            }
            if (!wantDir) {
              moveInput = { x: 0, y: 0, active: false };
            } else if (wantDir !== dirsByInput[0]) {
              // Основная ось перекрыта — идём только по свободной второй,
              // чтобы не пытаться протолкнуться в стену боком.
              if (wantDir === 'up' || wantDir === 'down') {
                moveInput = { x: 0, y: input.y, active: true };
              } else {
                moveInput = { x: input.x, y: 0, active: true };
              }
            }
          }
        }

        const k = 1 - Math.exp(-accel * dt);
        this.vel.x += (moveInput.x * topSpeed - this.vel.x) * k;
        this.vel.y += (moveInput.y * topSpeed - this.vel.y) * k;
        if (!moveInput.active && Math.hypot(this.vel.x, this.vel.y) < (onIce ? ICE_STOP : 2)) {
          this.vel.x = 0;
          this.vel.y = 0;
        }
        if (locked) {
          this.vel.x = 0;
          this.vel.y = 0;
        }

        if (wantDir) setDir(lead, wantDir);

        const prevX = lead.x;
        const prevY = lead.y;

        if (this.vel.x) {
          const nx = lead.x + this.vel.x * dt;
          if (this.canLeadMove(nx, lead.y, lead.dir)) {
            lead.x = nx;
          } else {
            this.vel.x = 0;
          }
        }
        if (this.vel.y) {
          const ny = lead.y + this.vel.y * dt;
          if (this.canLeadMove(lead.x, ny, lead.dir)) {
            lead.y = ny;
          } else {
            this.vel.y = 0;
          }
        }

        // Шаг считаем по реально пройденному пути, а не по факту нажатия:
        // упёршись в стену, персонаж больше не «шагает» на месте, а анимация
        // замедляется вместе со скоростью (полезно для аналогового стика).
        const moved = Math.hypot(lead.x - prevX, lead.y - prevY);
        lead.moving = moved > 0.0001;
        if (lead.moving) {
          const speed = moved / Math.max(dt, 0.0001);
          lead.anim += dt * clamp(speed / SPEED, 0.4, 1.2);
        }

        this.recordTrail();

        if (this.holdingHands) {
          this.updateHoldFollower(dt, lead, fol);
        } else {
          this.updateTrailFollower(dt, lead, fol);
        }
      }

      // Во время объятий/поцелуя и сюжетного диалога триггер не должен
      // прерывать сцену.
      if (!posing && !vnOpen) this.checkTrigger();

      // Проход через ворота забора в эпизоде 1 (chapter.exit) открывает
      // заставку эпизода 2: дальше мир замирает под чёрным экраном.
      if (!posing && !vnOpen && N.episode2 && typeof N.episode2.checkExit === 'function' &&
          N.episode2.checkExit(this)) {
        this.vel.x = 0;
        this.vel.y = 0;
        lead.moving = false;
        fol.moving = false;
        return;
      }

      // кнопка действия: появляется, когда герой рядом с интерактивным объектом;
      // во время короткой блокировки перехода, сцен пары и диалога она скрыта
      const pressedAction = N.input.consumePress ? N.input.consumePress('action') : false;
      this.nearInteraction = (locked || posing || vnOpen || N.engine.cutscene.active) ? null : this.findInteraction();
      if (pressedAction && !locked && !posing && !vnOpen && this.nearInteraction) this.interact(this.nearInteraction);
      // Без коньков проём катка закрыт: один раз в пару секунд подсказываем,
      // где их взять, чтобы игрок не гадал, почему не пускают на лёд.
      if (this.gateBlocked && !this.hasSkates() && this.gateHintCd <= 0 &&
          !locked && !posing && !vnOpen && !N.engine.cutscene.active &&
          N.game && typeof N.game.showToast === 'function') {
        N.game.showToast('Без коньков на лёд нельзя — возьмите их в прокате');
        this.gateHintCd = 2.5;
      }
      // обновляем кнопку сразу после пересчёта зоны, не ждём следующего кадра
      if (N.game && typeof N.game.syncActionButton === 'function') N.game.syncActionButton();
      if (N.game && typeof N.game.syncPairMenu === 'function') N.game.syncPairMenu();

      this.updateCamera(dt);
    },

    // Может ли лидер шагнуть в точку (x, y): обычная коллизия, а «за ручки» —
    // ещё и свободное место для партнёра рядом, чтобы пара не разрывалась
    // и партнёр не вдавливался в стену.
    canLeadMove: function (x, y, dir) {
      if (this.blocked(x, y)) return false;
      if (!this.holdingHands) return true;
      return !!this.holdSpot(x, y, dir, this.holdSide);
    },

    // Шаг вдоль следа лидера к более свежей точке: обход препятствия, когда
    // прямое движение ведомой упёрлось в угол/стену. Точки следа всегда
    // лежат на пройденном лидером пути, поэтому по ним можно провести
    // ведомую вокруг препятствия, не разрезая угол.
    stepAlongTrail: function (ent, maxStep) {
      const trail = this.trail;
      if (!trail || trail.length < 2) return 0;
      // У самой головы следа обходить нечего: прямое движение разберётся само,
      // а «доводка» по следу только налепила бы ведомую на лидера.
      const head = trail[0];
      if (Math.hypot(head.x - ent.x, head.y - ent.y) < 8) return 0;
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < trail.length; i++) {
        const d = Math.hypot(trail[i].x - ent.x, trail[i].y - ent.y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      if (best <= 0) return 0;

      // Целимся заметно дальше по следу (а не в соседнюю точку в 0.05 px),
      // чтобы шаг был плавным и не превращался в «переползание» по пикселю.
      const aim = Math.max(maxStep, 6);
      let j = best;
      let acc = 0;
      while (j > 0 && acc < aim) {
        const a = trail[j];
        const b = trail[j - 1];
        acc += Math.hypot(a.x - b.x, a.y - b.y);
        j--;
      }
      const next = trail[j];
      const dx = next.x - ent.x;
      const dy = next.y - ent.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.001) return 0;
      const s = Math.min(d, maxStep);
      const sx = (dx / d) * s;
      const sy = (dy / d) * s;
      const oldX = ent.x;
      const oldY = ent.y;
      if (sx && !this.blocked(ent.x + sx, ent.y)) ent.x += sx;
      if (sy && !this.blocked(ent.x, ent.y + sy)) ent.y += sy;
      return Math.hypot(ent.x - oldX, ent.y - oldY);
    },

    // Ведомая идёт по следу лидера (обычный режим «гуськом»).
    updateTrailFollower: function (dt, lead, fol) {
      const target = this.followPoint(FOLLOWER_GAP);
      if (!target) return;

      const dx = target.x - fol.x;
      const dy = target.y - fol.y;
      const dist = Math.hypot(dx, dy);

      // Направление берём у самого следа: ведомая почти всегда стоит точно
      // в целевой точке, и разница до неё нулевая — по ней она бы не
      // поворачивала и «пялилась» в одну сторону во время ходьбы.
      const tx = target.dx;
      const ty = target.dy;
      if (dist > 0.2 && Math.hypot(tx, ty) > 0.05) {
        if (Math.abs(tx) >= Math.abs(ty)) {
          setDir(fol, tx > 0 ? 'right' : 'left');
        } else {
          setDir(fol, ty > 0 ? 'down' : 'up');
        }
      } else {
        // Стоя рядом, ведомая смотрит туда же, куда и лидер: иначе после
        // поворота она замирает лицом в другую сторону.
        setDir(fol, lead.dir);
      }

      const oldX = fol.x;
      const oldY = fol.y;
      if (dist <= 0.01) {
        fol.moving = false;
        return;
      }

      // Ведомая не телепортируется в точку следа, а плавно её догоняет.
      // Это убирает рывки в момент старта, остановки и поворота лидера.
      if (dist < 0.15 && !this.blocked(target.x, target.y)) {
        fol.x = target.x;
        fol.y = target.y;
      } else {
        const fk = 1 - Math.exp(-FOLLOW_RATE * dt);
        const maxStep = SPEED * 1.6 * dt;
        let stepX = dx * fk;
        let stepY = dy * fk;
        const want = Math.hypot(stepX, stepY);
        if (want > maxStep && want > 0.0001) {
          stepX *= maxStep / want;
          stepY *= maxStep / want;
        }

        // Ведомая тоже подчиняется коллизиям: не проходит сквозь стены,
        // заборы, борт катка и объекты — скользит по осям, как лидер.
        if (stepX && !this.blocked(fol.x + stepX, fol.y)) fol.x += stepX;
        if (stepY && !this.blocked(fol.x, fol.y + stepY)) fol.y += stepY;

        // Если прямой путь к цели перекрыт углом, обходим по следу лидера.
        const desired = Math.min(want, maxStep);
        const walkedDirect = Math.hypot(fol.x - oldX, fol.y - oldY);
        if (dist > 0.5 && desired > 0.0001 && walkedDirect < desired * 0.25) {
          this.stepAlongTrail(fol, maxStep);
        }
      }

      const walked = Math.hypot(fol.x - oldX, fol.y - oldY);
      fol.moving = walked > 0.002;
      if (fol.moving) {
        const speed = walked / Math.max(dt, 0.0001);
        fol.anim += dt * clamp(speed / SPEED, 0.4, 1.2);
      }
    },

    // Ведомая идёт рядом с лидером, когда пара держится за руки.
    updateHoldFollower: function (dt, lead, fol) {
      setDir(fol, lead.dir);

      const spot = this.holdSpot(lead.x, lead.y, lead.dir, this.holdSide);
      if (!spot) {
        // Рядом с лидером для партнёра нет свободного места — остаёмся на
        // месте и не входим в препятствие.
        fol.moving = false;
        fol.anim = 0;
        return;
      }
      if (spot.side !== this.holdSide) this.holdSide = spot.side;

      const dx = spot.x - fol.x;
      const dy = spot.y - fol.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 0.05) {
        fol.moving = false;
        return;
      }

      const fk = 1 - Math.exp(-FOLLOW_RATE * 1.35 * dt);
      // Ограничиваем шаг: даже при отставании партнёр догоняет плавно и не
      // проскакивает сквозь тонкие препятствия за один кадр. На развороте
      // партнёр успевает перейти на новую сторону за считанные кадры.
      const maxStep = SPEED * 2.6 * dt;
      let stepX = dx * fk;
      let stepY = dy * fk;
      const want = Math.hypot(stepX, stepY);
      if (want > maxStep && want > 0.0001) {
        stepX *= maxStep / want;
        stepY *= maxStep / want;
      }

      const oldX = fol.x;
      const oldY = fol.y;
      // Партнёр тоже упирается в стены и борт катка, а не проходит сквозь них.
      if (stepX && !this.blocked(fol.x + stepX, fol.y)) fol.x += stepX;
      if (stepY && !this.blocked(fol.x, fol.y + stepY)) fol.y += stepY;

      // Упёршись в угол, партнёр обходит препятствие по следу лидера.
      const desired = Math.min(want, maxStep);
      const walkedDirect = Math.hypot(fol.x - oldX, fol.y - oldY);
      if (dist > 0.5 && desired > 0.0001 && walkedDirect < desired * 0.25) {
        this.stepAlongTrail(fol, maxStep);
      }

      const walked = Math.hypot(fol.x - oldX, fol.y - oldY);
      fol.moving = walked > 0.002;
      if (fol.moving) {
        const speed = walked / Math.max(dt, 0.0001);
        fol.anim += dt * clamp(speed / SPEED, 0.4, 1.2);
      } else {
        fol.anim = 0;
      }
    },

    recordTrail: function () {
      const lead = this.leader;
      const p = this.trail[0];
      // Почти каждый кадр: если писать след реже, целевая точка ведомой
      // перескакивает на несколько пикселей и возникает подёргивание.
      if (!p || Math.hypot(lead.x - p.x, lead.y - p.y) >= TRAIL_STEP) {
        this.trail.unshift({ x: lead.x, y: lead.y });
        if (this.trail.length > TRAIL_MAX) this.trail.length = TRAIL_MAX;
      }
    },

    followPoint: function (gap) {
      let acc = 0;

      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1];
        const b = this.trail[i];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 0.0001) continue;

        if (acc + d >= gap) {
          const t = (gap - acc) / d;
          return {
            x: a.x + (b.x - a.x) * t,
            y: a.y + (b.y - a.y) * t,
            // направление движения по следу: от старой точки к новой
            dx: a.x - b.x,
            dy: a.y - b.y
          };
        }
        acc += d;
      }

      const last = this.trail[this.trail.length - 1];
      return last ? { x: last.x, y: last.y, dx: 0, dy: 0 } : null;
    },

    cameraTarget: function () {
      const mapPxW = this.mapW * TILE;
      const mapPxH = this.mapH * TILE;

      // На время сюжетной сцены камера наведена на её локацию (каток, палатка,
      // вход), а не на пару: под оверлеем диалога видно именно это место.
      if (this.focus) {
        const fx = this.focus.x - WORLD_W / 2;
        const fy = this.focus.y - WORLD_H / 2;
        return {
          x: mapPxW <= WORLD_W ? (mapPxW - WORLD_W) / 2 : clamp(fx, 0, mapPxW - WORLD_W),
          y: mapPxH <= WORLD_H ? (mapPxH - WORLD_H) / 2 : clamp(fy, 0, mapPxH - WORLD_H)
        };
      }

      const lead = this.leader;
      const fol = this.follower;
      const mx = (lead.x + fol.x) / 2;
      // В павильоне проката камера смотрит выше пары, чтобы в кадр попадали
      // стойка, продавец и вывеска, а не только пол перед героями.
      const lookAhead = this.location === 'rental' ? 54 : 12;
      const my = (lead.y + fol.y) / 2 - lookAhead;

      let tx = mx - WORLD_W / 2;
      let ty = my - WORLD_H / 2;

      // В павильоне не выпускаем нижнего героя за край кадра: у двери
      // камера плавно опускается, показывая выход, а у стойки — вывеску.
      if (this.location === 'rental') {
        const lowest = Math.max(lead.y, fol.y);
        ty = Math.max(ty, lowest + 18 - WORLD_H);
      }

      tx = mapPxW <= WORLD_W ? (mapPxW - WORLD_W) / 2 : clamp(tx, 0, mapPxW - WORLD_W);
      ty = mapPxH <= WORLD_H ? (mapPxH - WORLD_H) / 2 : clamp(ty, 0, mapPxH - WORLD_H);

      return { x: tx, y: ty };
    },

    snapCamera: function () {
      const t = this.cameraTarget();
      this.cam.x = t.x;
      this.cam.y = t.y;
      this.cam.ready = true;
    },

    updateCamera: function (dt) {
      const t = this.cameraTarget();
      const k = 1 - Math.exp(-9 * dt);
      this.cam.x += (t.x - this.cam.x) * k;
      this.cam.y += (t.y - this.cam.y) * k;
    },

    tileAt: function (tx, ty) {
      if (tx < 0 || ty < 0 || tx >= this.mapW || ty >= this.mapH) return null;
      return this.tiles[ty][tx];
    },

    // Точка внутри чаши льда катка: здесь включается скольжение.
    onIce: function (x, y) {
      const list = this.iceZones;
      for (let i = 0; i < list.length; i++) {
        const z = list[i];
        const nx = (x - z.cx) / z.rx;
        const ny = (y - z.cy) / z.ry;
        if (nx * nx + ny * ny <= 1) return true;
      }
      return false;
    },

    // Коньки на руках: арендованы в этой сессии или сцена 2 (выход на лёд)
    // уже пройдена в сохранении. Без коньков проём катка закрыт.
    hasSkates: function () {
      if (this.rented) return true;
      const story = (N.save && N.save.data && N.save.data.story) || [];
      return story.indexOf('scene2') !== -1;
    },

    // Точка внутри запретной зоны катка: вне чаши, в борту или на сугробах
    // (южный проём — свободный проход от дороги прямо на лёд, но только в коньках).
    rinkBlocked: function (c, x, y) {
      const nx = (x - c.cx) / c.rx;
      const ny = (y - c.cy) / c.ry;
      if (nx * nx + ny * ny > 1) return false;

      // проход с южной стороны: от дороги прямо на лёд
      if (y > c.cy && x > c.gateLeft && x < c.gateRight) {
        if (this.hasSkates()) return false;
        // без коньков проём закрыт — запоминаем для подсказки «возьмите коньки»
        this.gateBlocked = true;
        return true;
      }

      const ix = (x - c.cx) / (c.rx * 0.68);
      const iy = (y - c.cy) / (c.ry * 0.68);
      if (ix * ix + iy * iy <= 1) return false;
      return true;
    },

    colliderAt: function (x, y) {
      const list = this.colliders;
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (c.kind === 'rect') {
          if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) return true;
        } else if (c.kind === 'rink') {
          if (this.rinkBlocked(c, x, y)) return true;
        }
      }
      return false;
    },

    blocked: function (x, y) {
      const hw = 6;
      const left = x - hw;
      const right = x + hw;
      const top = y - 6;
      const bottom = y - 1;

      // Тайлы под всем хитбоксом (12×5), а не 5 отдельных точек: иначе можно
      // было проскользнуть углом между точками или задеть тайл только краем.
      const tx0 = Math.floor(left / TILE);
      const tx1 = Math.floor(right / TILE);
      const ty0 = Math.floor(top / TILE);
      const ty1 = Math.floor(bottom / TILE);
      for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
          const name = this.tileAt(tx, ty);
          if (!name) return true;
          const def = TILE_DEFS[name];
          if (!def || def.solid) return true;
        }
      }

      const list = this.colliders;
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (c.kind === 'rect') {
          // точное пересечение хитбокса с прямоугольником — без щелей
          if (left <= c.x + c.w && right >= c.x &&
              top <= c.y + c.h && bottom >= c.y) return true;
        } else if (c.kind === 'rink') {
          // по периметру хитбокса: борт катка толстый, между точками не проскочить
          const midY = (top + bottom) / 2;
          const pts = [
            [left, top], [x, top], [right, top],
            [left, midY], [x, midY], [right, midY],
            [left, bottom], [x, bottom], [right, bottom]
          ];
          for (let j = 0; j < pts.length; j++) {
            if (this.rinkBlocked(c, pts[j][0], pts[j][1])) return true;
          }
        }
      }

      return false;
    },

    render: function (ctx, cam) {
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = this.location === 'rental' ? '#2a1c13' : '#16211a';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      if (!this.tiles.length) return;

      const x0 = Math.max(0, Math.floor(cam.x / TILE));
      const y0 = Math.max(0, Math.floor(cam.y / TILE));
      const x1 = Math.min(this.mapW - 1, Math.floor((cam.x + WORLD_W) / TILE));
      const y1 = Math.min(this.mapH - 1, Math.floor((cam.y + WORLD_H) / TILE));

      ctx.save();
      ctx.scale(ZOOM, ZOOM);
      ctx.translate(-Math.round(cam.x), -Math.round(cam.y));

      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const name = this.tiles[y][x];
          const frames = cache[name];
          if (!frames) continue;

          let v = (x * 7 + y * 13) & 1;
          if (name === 'water') {
            v = Math.floor(this.time * 1.8 + x * 0.4 + y * 0.6) & 1;
          }

          ctx.drawImage(frames[v], x * TILE, y * TILE);
        }
      }

      // объекты «на земле» (лёд катка) рисуются до персонажей
      for (let i = 0; i < this.objects.length; i++) {
        const o = this.objects[i];
        if (o.layer !== 'ground') continue;
        const sprite = this.objectSprites[i];
        if (sprite) ctx.drawImage(sprite, Math.round(o.x * TILE), Math.round(o.y * TILE));
      }

      // всё остальное сортируется по «подошве»: кто ниже, тот поверх
      const list = [];
      for (let i = 0; i < this.objects.length; i++) {
        const o = this.objects[i];
        if (o.layer === 'ground') continue;
        const sprite = this.objectSprites[i];
        if (!sprite) continue;
        list.push({ y: (o.y + o.h) * TILE, kind: 'obj', o: o, sprite: sprite });
      }

      [this.follower, this.leader].forEach(function (ent) {
        if (ent) list.push({ y: ent.y, kind: 'ent', ent: ent });
      });

      // фоновые люди (катающиеся на льду, прохожие, зеваки) — в общий сортировщик по глубине
      for (let i = 0; i < this.npcs.length; i++) {
        const npc = this.npcs[i];
        list.push({ y: npc.y, kind: 'npc', npc: npc });
      }

      list.sort(function (a, b) { return a.y - b.y; });

      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (item.kind === 'obj') {
          ctx.drawImage(item.sprite, Math.round(item.o.x * TILE), Math.round(item.o.y * TILE));
          continue;
        }

        if (item.kind === 'npc') {
          const npc = item.npc;
          const nx = Math.round(npc.x);
          const ny = Math.round(npc.y);
          // мягкая тень под ногами (на льду — чуть холоднее и светлее)
          ctx.fillStyle = npc.skates ? 'rgba(20, 40, 70, 0.20)' : 'rgba(0, 0, 0, 0.20)';
          ctx.fillRect(nx - 6, ny - 1, 13, 1);
          ctx.fillRect(nx - 4, ny, 9, 1);
          const seq = [1, 2, 3, 2];
          const nf = npc.moving ? seq[Math.floor(npc.animT * 6) % seq.length] : 0;
          drawNpcSprite(ctx, npc, nf, nx, ny);
          continue;
        }

        const ent = item.ent;
        const frame = N.sprites.frameIndex(ent.hero, ent.dir, ent.anim, ent.moving);

        // мягкая пиксельная тень под ногами
        const sx = Math.round(ent.x);
        const sy = Math.round(ent.y);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.20)';
        ctx.fillRect(sx - 6, sy - 1, 13, 1);
        ctx.fillRect(sx - 4, sy, 9, 1);

        // В объятиях/поцелуе герои слегка наклоняются друг к другу.
        let drawX = ent.x;
        let drawY = ent.y;
        if (this.pose) {
          const other = ent === this.leader ? this.follower : this.leader;
          const toward = Math.sign(other.x - ent.x) || 1;
          drawX += toward * (this.pose === 'kiss' ? 1.5 : 0.75);
          if (this.pose === 'kiss') drawY -= 1;
        }

        N.sprites.draw(ctx, ent.hero, ent.dir, frame, drawX, drawY, ent.outfit);
      }

      if (this.hearts.length) this.renderHearts(ctx);

      // магические искры вокруг пары во время обновления
      if (this.refreshFx > 0) this.renderMagicWorld(ctx);

      ctx.restore();

      if (this.snowEnabled) this.renderSnow(ctx);
      if (this.refreshFx > 0) this.renderRefreshFx(ctx);
    },

    renderHearts: function (ctx) {
      const shape = [
        '.##.##.',
        '#######',
        '#######',
        '.#####.',
        '..###..',
        '...#...'
      ];
      ctx.save();
      for (let i = 0; i < this.hearts.length; i++) {
        const h = this.hearts[i];
        const alpha = clamp(h.life / h.maxLife, 0, 1);
        if (alpha <= 0) continue;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = h.color;
        const s = h.size;
        const px = Math.round(h.x - 3.5 * s);
        const py = Math.round(h.y - 3 * s);
        for (let r = 0; r < shape.length; r++) {
          const line = shape[r];
          for (let c = 0; c < line.length; c++) {
            if (line[c] === '#') ctx.fillRect(px + c * s, py + r * s, s, s);
          }
        }
      }
      ctx.restore();
    },

    renderMagicWorld: function (ctx) {
      const p = clamp(1 - this.refreshFx / this.refreshMax, 0, 1);
      const lead = this.leader;
      const fol = this.follower;
      if (!lead || !fol) return;
      const cx = (lead.x + fol.x) / 2;
      const cy = (lead.y + fol.y) / 2 - 12;

      ctx.save();
      const ringA = Math.max(0, 1 - p) * 0.85;
      ctx.strokeStyle = 'rgba(214, 242, 255, ' + ringA.toFixed(3) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, 10 + p * 30, (10 + p * 30) * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();

      const colors = ['#ffffff', '#cfefff', '#ffe6a8'];
      for (let i = 0; i < 16; i++) {
        const a = i * 2.39996 + 0.35;
        const dist = 12 + p * 34 + (i % 3) * 5;
        const sx = Math.round(cx + Math.cos(a) * dist);
        const sy = Math.round(cy + Math.sin(a) * dist * 0.75);
        const tw = 0.55 + 0.45 * Math.sin(i * 1.9 + this.time * 26);
        ctx.globalAlpha = Math.max(0, Math.sin(p * Math.PI)) * tw;
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(sx - 1, sy, 3, 1);
        ctx.fillRect(sx, sy - 1, 1, 3);
        if (i % 2 === 0) ctx.fillRect(sx, sy, 1, 1);
      }
      ctx.restore();
    },

    renderRefreshFx: function (ctx) {
      if (!(this.refreshFx > 0)) return;
      const p = clamp(1 - this.refreshFx / this.refreshMax, 0, 1);
      ctx.save();
      // мягкая белая вспышка в начале, затем экран «проявляется» заново
      const flash = Math.pow(1 - p, 2) * 0.78;
      if (flash > 0.004) {
        ctx.fillStyle = 'rgba(226, 245, 255, ' + flash.toFixed(3) + ')';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
      const ring = ctx.createRadialGradient(
        VIEW_W / 2, VIEW_H / 2, 8,
        VIEW_W / 2, VIEW_H / 2, 70 + p * 260
      );
      ring.addColorStop(0, 'rgba(255, 255, 255, 0)');
      ring.addColorStop(0.72, 'rgba(200, 235, 255, ' + (0.32 * (1 - p)).toFixed(3) + ')');
      ring.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = ring;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.restore();
    },

    renderSnow: function (ctx) {
      ctx.save();
      for (let i = 0; i < this.snow.length; i++) {
        const f = this.snow[i];
        const x = ((f.x + this.time * f.drift) % VIEW_W + VIEW_W) % VIEW_W;
        const y = (f.y + this.time * f.spd) % VIEW_H;
        ctx.globalAlpha = f.alpha;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(x), Math.round(y), f.size, f.size);
      }
      ctx.restore();
    }
  };

  N.world = world;
})();
