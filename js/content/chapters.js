(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // Интерьер проката коньков: тёплый деревянный павильон со стойкой,
  // продавцом-«мужичком», полками с коньками и выходом обратно на каток.
  // Координаты интерактивных точек заданы в тайлах карты (interact.point).
  function buildRentalInterior() {
    const W = 24;
    const H = 11;
    const g = [];

    for (let y = 0; y < H; y++) {
      let row = '';
      for (let x = 0; x < W; x++) {
        const wall = y <= 1 || y >= H - 1 || x === 0 || x === W - 1;
        row += wall ? 'W' : '.';
      }
      g.push(row);
    }

    const objects = [
      // ковровая дорожка от входа к стойке (рисуется под героями)
      { type: 'rug', x: 8.4, y: 6.25, w: 7.2, h: 3.3, layer: 'ground' },

      // окна на задней стене и вывеска над стойкой
      { type: 'window', x: 6.0, y: 0.15, w: 2.5, h: 1.65, variant: 0 },
      { type: 'window', x: 15.5, y: 0.15, w: 2.5, h: 1.65, variant: 1 },
      { type: 'shopSign', x: 9.3, y: 0.12, w: 5.4, h: 1.7 },

      // стеллажи с коньками по бокам задней стены
      {
        type: 'skateRack', x: 1.8, y: 1.75, w: 4.0, h: 1.95, variant: 0,
        solid: [[0.1, 0.25, 3.8, 1.55]]
      },
      {
        type: 'skateRack', x: 18.2, y: 1.75, w: 4.0, h: 1.95, variant: 1,
        solid: [[0.1, 0.25, 3.8, 1.55]]
      },

      // продавец за стойкой: с ним взаимодействуем, чтобы арендовать коньки
      {
        type: 'clerk', x: 10.85, y: 2.55, w: 2.3, h: 2.3,
        solid: [[0.2, 0.25, 0.6, 0.7]],
        interact: {
          id: 'rent-skates', label: 'Арендовать коньки', radius: 22,
          point: [12, 6.9]
        }
      },

      // стойка проката (перекрывает нижнюю часть продавца)
      {
        type: 'counter', x: 7.0, y: 4.1, w: 10.0, h: 2.1,
        solid: [[0.05, 0.2, 9.9, 1.8]]
      },

      // скамейка и вешалка в зале
      {
        type: 'inBench', x: 17.4, y: 6.9, w: 3.8, h: 1.25,
        solid: [[0.05, 0.35, 3.7, 0.55]]
      },
      {
        type: 'coatRack', x: 2.2, y: 6.4, w: 1.8, h: 2.5,
        solid: [[0.3, 0.6, 0.4, 0.4]]
      },

      // дверь на каток в нижней стене (слой ground: герой в проёме рисуется поверх двери)
      {
        type: 'exitDoor', x: 10.55, y: 9.1, w: 2.9, h: 1.65, layer: 'ground',
        interact: {
          id: 'rental-exit', label: 'Выйти на каток', radius: 13,
          point: [12, 9.8]
        }
      }
    ];

    return {
      map: g,
      objects: objects,
      legend: { '.': 'wood', 'W': 'wall' },
      spawn: { x: 12, y: 8 }
    };
  }

  const rentalInterior = buildRentalInterior();

  // Зимняя сцена вместо тестового парка: заснеженная площадка за деревянным
  // забором, широкая дорога, овальный каток, палатки и два здания.
  // Карта собирается кодом, чтобы не считать 40×28 символов руками.
  function buildWinterScene() {
    const W = 40;
    const H = 28;
    const g = [];
    const objects = [];

    for (let y = 0; y < H; y++) {
      g.push(new Array(W).fill('.'));
    }

    function set(x, y, ch) {
      if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch;
    }

    function rect(x0, y0, x1, y1, ch) {
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) set(x, y, ch);
      }
    }

    function add(o) { objects.push(o); }

    function fenceH(x, y, w) {
      add({ type: 'fenceH', x: x, y: y, w: w, h: 1, solid: [[0, 0.3, w, 0.4]] });
    }

    function fenceV(x, y, h) {
      // боковой забор рисуем до героев: пара всегда стоит внутри двора
      // и должна перекрывать жерди, а не наоборот
      add({
        type: 'fenceV', x: x, y: y, w: 1, h: h, layer: 'ground',
        solid: [[0.3, 0, 0.4, h]]
      });
    }

    function fir(x, y, w, h, variant) {
      add({
        type: 'fir', x: x, y: y, w: w, h: h, variant: variant || 0,
        solid: [[w * 0.42, h * 0.72, w * 0.16, h * 0.26]]
      });
    }

    function drift(x, y, w, h, variant) {
      add({ type: 'drift', x: x, y: y, w: w, h: h, variant: variant || 0 });
    }

    // широкая утоптанная дорога слева направо
    rect(0, 16, 39, 19, '#');

    // дорожки от зданий к катку и двор большого дома
    rect(7, 12, 11, 12, '#');
    rect(28, 13, 30, 14, '#');
    rect(30, 14, 36, 15, '#');

    // забор по периметру; в боковых стенах оставлены ворота под дорогу
    fenceH(1, 2, 37);
    fenceH(1, 25, 37);
    fenceV(1, 2, 14);
    fenceV(1, 20, 5);
    fenceV(38, 2, 14);
    fenceV(38, 20, 5);

    // большой овальный каток: лёд + деревянный борт + сугробы + вход с юга
    add({
      // Ширина проёма 3.6 тайла: пара «за ручки» (зазор 14 px + хитбокс
      // 12 px = 26 px, с любой стороны партнёра) проходит в ворота прямо по
      // центру и наискось, не задевая столбы и табличку.
      type: 'rink', x: 10, y: 5, w: 20, h: 11, gateW: 3.6, layer: 'ground'
    });

    // большое здание справа от катка, две комнаты и две двери на юге
    add({
      type: 'building', x: 30, y: 7, w: 7, h: 7, variant: 0,
      solid: [[0, 0, 7, 7]]
    });

    // маленькое здание проката слева от катка
    add({
      type: 'rental', x: 4, y: 8, w: 5, h: 4,
      solid: [[0, 0, 5, 4]],
      // точка действия — у двери, чуть южнее стены здания
      interact: { id: 'rental', label: 'Прокат', radius: 28 }
    });

    // палатки ниже дороги, по обе стороны от входа на каток
    add({
      type: 'tent', x: 14, y: 20, w: 5, h: 3.6, variant: 'pizza', label: 'Пицца',
      solid: [[0.04, 0.15, 4.92, 3.3]]
    });
    add({
      type: 'tent', x: 22, y: 20, w: 5, h: 3.6, variant: 'prize', label: 'Розыгрыш',
      solid: [[0.04, 0.15, 4.92, 3.3]]
    });

    // две скамейки на дороге рядом со входом
    add({
      type: 'bench', x: 16.3, y: 17.4, w: 2, h: 1.1,
      solid: [[0.05, 0.35, 1.9, 0.55]]
    });
    add({
      type: 'bench', x: 23.3, y: 17.4, w: 2, h: 1.1,
      solid: [[0.05, 0.35, 1.9, 0.55]]
    });

    // табличка «Вход» у южного проёма катка
    add({
      type: 'sign', x: 21.5, y: 16.1, w: 1.8, h: 1.8,
      solid: [[0.3, 0.45, 0.4, 0.55]]
    });

    // фонари по периметру катка
    [
      [9.8, 8.5], [13.5, 4.8], [19.6, 3.9], [25, 4.8],
      [29, 8.5], [29, 12.6], [9.8, 12.6]
    ].forEach(function (p) {
      add({
        type: 'lantern', x: p[0], y: p[1], w: 1, h: 2,
        solid: [[0.35, 0.5, 0.3, 0.5]]
      });
    });

    // заснеженные ёлки по краям и в нижней части карты
    [
      [1.2, -0.8, 3.2, 3.8], [5.2, -0.6, 3.4, 3.7], [9.2, -0.9, 3.1, 3.6],
      [13.2, -0.5, 3.4, 3.8], [17.2, -0.8, 3.2, 3.7], [21.2, -0.6, 3.4, 3.6],
      [25.2, -0.9, 3.1, 3.8], [29.2, -0.5, 3.4, 3.7], [33.2, -0.8, 3.2, 3.6],
      [36.6, -0.6, 3.2, 3.8],
      [1, 25.02, 3.2, 2.9], [4.8, 25.02, 3.3, 2.9], [8.6, 25.02, 3.1, 2.9],
      [12.4, 25.02, 3.2, 2.9], [16.2, 25.02, 3.1, 2.9], [20, 25.02, 3.3, 2.9],
      [23.8, 25.02, 3.2, 2.9], [27.6, 25.02, 3.3, 2.9], [31.4, 25.02, 3.1, 2.9],
      [35.2, 25.02, 3.2, 2.9], [38.2, 25.02, 3.1, 2.9],
      [-1.2, 4, 3.4, 4.2], [-1.4, 9, 3.2, 4], [-1.2, 14, 3.4, 4.2],
      [-1.3, 20.5, 3.2, 4],
      [38, 4, 3.4, 4.2], [38.2, 9, 3.2, 4], [38, 14, 3.4, 4.2],
      [38.1, 20.5, 3.2, 4],
      [3.2, 3.4, 2.8, 3.5], [34.6, 3.3, 2.9, 3.6],
      [3, 20.8, 3, 3.4], [35.2, 20.8, 3, 3.4]
    ].forEach(function (f) { fir(f[0], f[1], f[2], f[3]); });

    // сугробы вдоль забора, у стен и просто по полю
    [
      [3.4, 3.3, 2, 0.9], [7, 3.2, 1.4, 0.8], [11, 3.3, 2.1, 0.9],
      [24.5, 3.2, 1.8, 0.8], [28, 3.4, 1.5, 0.8], [32, 3.2, 2, 0.9],
      [36, 3.3, 1.4, 0.8],
      [2.2, 6.5, 1.3, 0.9], [2.2, 11, 1.2, 0.8], [2.2, 21.5, 1.4, 0.9],
      [36.8, 5.8, 1.2, 0.8], [36.8, 10.5, 1.2, 0.8], [36.8, 21.5, 1.3, 0.8],
      [4, 12.5, 1.8, 0.8], [8, 12.5, 1.5, 0.8],
      [30.5, 14.2, 2, 0.8], [34.5, 14.2, 1.6, 0.8],
      [13, 23.4, 1.6, 0.9], [18.5, 23.5, 1.2, 0.8],
      [21.5, 23.5, 1.2, 0.8], [27.5, 23.4, 1.6, 0.9],
      [6, 5.8, 1.4, 0.9], [9, 7.2, 1.2, 0.8],
      [29, 5.8, 1.3, 0.8], [33, 7.4, 1.2, 0.8],
      [6, 15.2, 1.4, 0.8], [10, 15.2, 1.2, 0.8],
      [7, 20.5, 1.2, 0.8], [31, 20.5, 1.4, 0.8], [34, 22.5, 1.3, 0.8]
    ].forEach(function (d) { drift(d[0], d[1], d[2], d[3]); });

    return {
      map: g.map(function (row) { return row.join(''); }),
      objects: objects
    };
  }

  const winterScene = buildWinterScene();

  N.chapters = [
    {
      // Эпизод 1 игры — зимний каток. id 'test' остаётся техническим:
      // на него завязаны сейв, QA-проверки и пропуск пустой катсцены.
      id: 'test',
      episode: 1,
      episodeTitle: 'Эпизод 1 — Зимний каток',
      // Саундтрек эпизода: зациклен и играет всё время, пока герои на карте.
      music: 'assets/audio/winter_slumber.mp3',
      month: 'Зима',
      title: 'Зимняя площадь',
      biome: 'winter',
      weather: 'snow',
      map: winterScene.map,
      objects: winterScene.objects,
      legend: { '.': 'snow', '#': 'snowroad' },
      interior: rentalInterior,
      spawn: { x: 3, y: 18 },
      trigger: { x: 18, y: 9, w: 4, h: 3 },
      exit: { x: 38, y: 18 },
      photos: [],
      narration: [],
      dialog: [],
      memory: { title: 'Зимняя площадь', cover: null }
    },

    // M4: глава 1 — Январь (зима)
    {
      id: 'ch01',
      month: 'Январь',
      title: 'Зимняя мочка',
      biome: 'winter',
      map: (function () {
        const W = 40;
        const H = 26;
        const g = [];
        for (let y = 0; y < H; y++) g.push(new Array(W).fill('.'));
        function set(x, y, ch) { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
        function rect(x0, y0, x1, y1, ch) {
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) set(x, y, ch);
        }
        function blob(cx, cy, rx, ry, ch) {
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              const dx = (x - cx) / rx;
              const dy = (y - cy) / ry;
              if (dx * dx + dy * dy <= 1) set(x, y, ch);
            }
          }
        }
        // снеговая поляна
        blob(20, 13, 6, 4, 'S');
        blob(20, 13, 5, 3, '~');
        // тропинки
        rect(5, 20, 30, 21, '#');
        rect(10, 14, 35, 15, '#');
        // деревья
        [[3, 4], [5, 5], [3, 7], [30, 4], [32, 5], [31, 7]].forEach(function (t) { set(t[0], t[1], 'T'); });
        // камни
        [[8, 8], [9, 8], [30, 8], [31, 8]].forEach(function (r) { set(r[0], r[1], 'R'); });
        // рамка
        rect(0, 0, 0, H - 1, 'T');
        rect(W - 1, 0, W - 1, H - 1, 'T');
        rect(0, 0, W - 1, 0, 'T');
        rect(0, H - 1, W - 1, H - 1, 'T');
        return g.map(function (row) { return row.join(''); });
      })(),
      legend: { '.': 'grass', '#': 'path', 'S': 'sand', '~': 'water', 'T': 'tree', 'R': 'rock' },
      spawn: { x: 5, y: 21 },
      trigger: { x: 15, y: 14, w: 4, h: 3 },
      exit: { x: 30, y: 12 },
      photos: [],
      narration: [],
      dialog: [],
      memory: { title: 'Январь. Зимняя мочка', cover: null }
    },

    // M4: глава 2 — Февраль (зима)
    {
      id: 'ch02',
      month: 'Февраль',
      title: 'День-Valentine',
      biome: 'winter',
      map: (function () {
        const W = 40;
        const H = 26;
        const g = [];
        for (let y = 0; y < H; y++) g.push(new Array(W).fill('.'));
        function set(x, y, ch) { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
        function rect(x0, y0, x1, y1, ch) {
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) set(x, y, ch);
        }
        function blob(cx, cy, rx, ry, ch) {
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              const dx = (x - cx) / rx;
              const dy = (y - cy) / ry;
              if (dx * dx + dy * dy <= 1) set(x, y, ch);
            }
          }
        }
        // ледное озеро
        blob(20, 13, 7, 4, '~');
        rect(5, 20, 30, 21, '#');
        rect(10, 14, 35, 15, '#');
        [[4, 4], [6, 5], [35, 5], [36, 6]].forEach(function (t) { set(t[0], t[1], 'T'); });
        [[7, 7], [8, 7], [33, 7], [34, 7]].forEach(function (r) { set(r[0], r[1], 'R'); });
        rect(0, 0, 0, H - 1, 'T');
        rect(W - 1, 0, W - 1, H - 1, 'T');
        rect(0, 0, W - 1, 0, 'T');
        rect(0, H - 1, W - 1, H - 1, 'T');
        return g.map(function (row) { return row.join(''); });
      })(),
      legend: { '.': 'grass', '#': 'path', '~': 'water', 'T': 'tree', 'R': 'rock' },
      spawn: { x: 5, y: 21 },
      trigger: { x: 15, y: 14, w: 4, h: 3 },
      exit: { x: 30, y: 12 },
      photos: [],
      narration: [],
      dialog: [],
      memory: { title: 'Февраль. День-Valentine', cover: null }
    },

    // M4: глава 3 — Март (весна)
    {
      id: 'ch03',
      month: 'Март',
      title: 'Первые цветы',
      biome: 'spring',
      map: (function () {
        const W = 40;
        const H = 26;
        const g = [];
        for (let y = 0; y < H; y++) g.push(new Array(W).fill('.'));
        function set(x, y, ch) { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
        function rect(x0, y0, x1, y1, ch) {
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) set(x, y, ch);
        }
        function blob(cx, cy, rx, ry, ch) {
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              const dx = (x - cx) / rx;
              const dy = (y - cy) / ry;
              if (dx * dx + dy * dy <= 1) set(x, y, ch);
            }
          }
        }
        // цветущий пруд
        blob(18, 10, 5, 3, '~');
        rect(3, 20, 32, 21, '#');
        rect(8, 14, 37, 15, '#');
        [[2, 3], [5, 4], [35, 4], [37, 5]].forEach(function (t) { set(t[0], t[1], 'T'); });
        for (let i = 0; i < 30; i++) {
          const x = 3 + (i * 11) % 34;
          const y = 2 + (i * 7) % 22;
          if (g[y][x] === '.') set(x, y, 'F');
        }
        rect(0, 0, 0, H - 1, 'T');
        rect(W - 1, 0, W - 1, H - 1, 'T');
        rect(0, 0, W - 1, 0, 'T');
        rect(0, H - 1, W - 1, H - 1, 'T');
        return g.map(function (row) { return row.join(''); });
      })(),
      legend: { '.': 'grass', '#': 'path', '~': 'water', 'T': 'tree', 'F': 'flower', 'R': 'rock' },
      spawn: { x: 5, y: 21 },
      trigger: { x: 15, y: 13, w: 4, h: 3 },
      exit: { x: 35, y: 12 },
      photos: [],
      narration: [],
      dialog: [],
      memory: { title: 'Март. Первые цветы', cover: null }
    },

    // M4: глава 4 — Апрель (весна)
    {
      id: 'ch04',
      month: 'Апрель',
      title: 'Дождевой парк',
      biome: 'spring',
      map: (function () {
        const W = 40;
        const H = 26;
        const g = [];
        for (let y = 0; y < H; y++) g.push(new Array(W).fill('.'));
        function set(x, y, ch) { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
        function rect(x0, y0, x1, y1, ch) {
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) set(x, y, ch);
        }
        // вода лужами
        for (let i = 0; i < 20; i++) {
          const x = 2 + (i * 17) % 34;
          const y = 3 + (i * 5) % 20;
          if (g[y][x] === '.') { set(x, y, '~'); }
        }
        rect(3, 20, 32, 21, '#');
        rect(8, 14, 37, 15, '#');
        [[3, 5], [6, 5], [34, 5], [36, 6]].forEach(function (t) { set(t[0], t[1], 'T'); });
        for (let i = 0; i < 15; i++) {
          const x = 2 + (i * 23) % 34;
          const y = 3 + (i * 3) % 20;
          if (g[y][x] === '.') set(x, y, 'R');
        }
        rect(0, 0, 0, H - 1, 'T');
        rect(W - 1, 0, W - 1, H - 1, 'T');
        rect(0, 0, W - 1, 0, 'T');
        rect(0, H - 1, W - 1, H - 1, 'T');
        return g.map(function (row) { return row.join(''); });
      })(),
      legend: { '.': 'grass', '#': 'path', '~': 'water', 'T': 'tree', 'R': 'rock' },
      spawn: { x: 5, y: 21 },
      trigger: { x: 15, y: 13, w: 4, h: 3 },
      exit: { x: 32, y: 12 },
      photos: [],
      narration: [],
      dialog: [],
      memory: { title: 'Апрель. Дождевой парк', cover: null }
    },

    // M4: глава 5 — Май (весна)
    {
      id: 'ch05',
      month: 'Май',
      title: 'Садовник',
      biome: 'spring',
      map: (function () {
        const W = 40;
        const H = 26;
        const g = [];
        for (let y = 0; y < H; y++) g.push(new Array(W).fill('.'));
        function set(x, y, ch) { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
        function rect(x0, y0, x1, y1, ch) {
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) set(x, y, ch);
        }
        function blob(cx, cy, rx, ry, ch) {
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              const dx = (x - cx) / rx;
              const dy = (y - cy) / ry;
              if (dx * dx + dy * dy <= 1) set(x, y, ch);
            }
          }
        }
        // цветочные клумбы
        for (let i = 0; i < 25; i++) {
          const x = 3 + (i * 13) % 34;
          const y = 4 + (i * 5) % 20;
          if (g[y][x] === '.') set(x, y, 'F');
        }
        rect(3, 20, 32, 21, '#');
        rect(8, 14, 37, 15, '#');
        [[3, 5], [6, 5], [34, 5], [36, 6]].forEach(function (t) { set(t[0], t[1], 'T'); });
        [[5, 5], [6, 5], [35, 5], [36, 6]].forEach(function (r) { set(r[0], r[1], 'R'); });
        rect(0, 0, 0, H - 1, 'T');
        rect(W - 1, 0, W - 1, H - 1, 'T');
        rect(0, 0, W - 1, 0, 'T');
        rect(0, H - 1, W - 1, H - 1, 'T');
        return g.map(function (row) { return row.join(''); });
      })(),
      legend: { '.': 'grass', '#': 'path', 'T': 'tree', 'F': 'flower', 'R': 'rock' },
      spawn: { x: 5, y: 21 },
      trigger: { x: 15, y: 13, w: 4, h: 3 },
      exit: { x: 33, y: 12 },
      photos: [],
      narration: [],
      dialog: [],
      memory: { title: 'Май. Садовник', cover: null }
    },

    // M4: глава 6 — Июнь (лето)
    {
      id: 'ch06',
      month: 'Июнь',
      title: 'Б eachside',
      biome: 'summer',
      map: (function () {
        const W = 40;
        const H = 26;
        const g = [];
        for (let y = 0; y < H; y++) g.push(new Array(W).fill('.'));
        function set(x, y, ch) { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
        function rect(x0, y0, x1, y1, ch) {
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) set(x, y, ch);
        }
        function blob(cx, cy, rx, ry, ch) {
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              const dx = (x - cx) / rx;
              const dy = (y - cy) / ry;
              if (dx * dx + dy * dy <= 1) set(x, y, ch);
            }
          }
        }
        // озеро
        blob(20, 13, 6, 4, '~');
        rect(3, 20, 32, 21, '#');
        rect(8, 14, 37, 15, '#');
        [[3, 4], [5, 5], [35, 5], [37, 6]].forEach(function (t) { set(t[0], t[1], 'T'); });
        for (let i = 0; i < 40; i++) {
          const x = 2 + (i * 7) % 34;
          const y = 2 + (i * 5) % 22;
          if (g[y][x] === '.') set(x, y, 'F');
        }
        rect(0, 0, 0, H - 1, 'T');
        rect(W - 1, 0, W - 1, H - 1, 'T');
        rect(0, 0, W - 1, 0, 'T');
        rect(0, H - 1, W - 1, H - 1, 'T');
        return g.map(function (row) { return row.join(''); });
      })(),
      legend: { '.': 'grass', '#': 'path', '~': 'water', 'T': 'tree', 'F': 'flower' },
      spawn: { x: 5, y: 21 },
      trigger: { x: 15, y: 14, w: 4, h: 3 },
      exit: { x: 35, y: 12 },
      photos: [],
      narration: [],
      dialog: [],
      memory: { title: 'Июнь. Бeachside', cover: null }
    },

    // M4: глава 7 — Июль (лето)
    {
      id: 'ch07',
      month: 'Июль',
      title: 'Море и друзья',
      biome: 'summer',
      map: (function () {
        const W = 40;
        const H = 26;
        const g = [];
        for (let y = 0; y < H; y++) g.push(new Array(W).fill('.'));
        function set(x, y, ch) { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
        function rect(x0, y0, x1, y1, ch) {
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) set(x, y, ch);
        }
        function blob(cx, cy, rx, ry, ch) {
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              const dx = (x - cx) / rx;
              const dy = (y - cy) / ry;
              if (dx * dx + dy * dy <= 1) set(x, y, ch);
            }
          }
        }
        // море с песком
        blob(20, 12, 8, 4, '~');
        blob(20, 12, 6, 3, 'S');
        rect(3, 20, 32, 21, '#');
        rect(8, 14, 37, 15, '#');
        [[4, 4], [6, 5], [36, 5], [38, 6]].forEach(function (t) { set(t[0], t[1], 'T'); });
        for (let i = 0; i < 50; i++) {
          const x = 2 + (i * 5) % 34;
          const y = 2 + (i * 5) % 22;
          if (g[y][x] === '.') set(x, y, 'F');
        }
        rect(0, 0, 0, H - 1, 'T');
        rect(W - 1, 0, W - 1, H - 1, 'T');
        rect(0, 0, W - 1, 0, 'T');
        rect(0, H - 1, W - 1, H - 1, 'T');
        return g.map(function (row) { return row.join(''); });
      })(),
      legend: { '.': 'grass', '#': 'path', '~': 'water', 'S': 'sand', 'T': 'tree', 'F': 'flower' },
      spawn: { x: 5, y: 21 },
      trigger: { x: 15, y: 14, w: 4, h: 3 },
      exit: { x: 35, y: 12 },
      photos: [],
      narration: [],
      dialog: [],
      memory: { title: 'Июль. Море и друзья', cover: null }
    },

    // M4: глава 8 — Август (лето)
    {
      id: 'ch08',
      month: 'Август',
      title: 'Каम्पнинг',
      biome: 'summer',
      map: (function () {
        const W = 40;
        const H = 26;
        const g = [];
        for (let y = 0; y < H; y++) g.push(new Array(W).fill('.'));
        function set(x, y, ch) { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
        function rect(x0, y0, x1, y1, ch) {
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) set(x, y, ch);
        }
        function blob(cx, cy, rx, ry, ch) {
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              const dx = (x - cx) / rx;
              const dy = (y - cy) / ry;
              if (dx * dx + dy * dy <= 1) set(x, y, ch);
            }
          }
        }
        // лагерь
        for (let i = 0; i < 15; i++) {
          const x = 4 + (i * 23) % 30;
          const y = 5 + (i * 3) % 18;
          if (g[y][x] === '.') set(x, y, 'T');
        }
        rect(3, 20, 32, 21, '#');
        rect(8, 14, 37, 15, '#');
        [[3, 5], [6, 5], [34, 5], [36, 6]].forEach(function (t) { set(t[0], t[1], 'T'); });
        rect(0, 0, 0, H - 1, 'T');
        rect(W - 1, 0, W - 1, H - 1, 'T');
        rect(0, 0, W - 1, 0, 'T');
        rect(0, H - 1, W - 1, H - 1, 'T');
        return g.map(function (row) { return row.join(''); });
      })(),
      legend: { '.': 'grass', '#': 'path', 'T': 'tree' },
      spawn: { x: 5, y: 21 },
      trigger: { x: 15, y: 13, w: 4, h: 3 },
      exit: { x: 33, y: 12 },
      photos: [],
      narration: [],
      dialog: [],
      memory: { title: 'Август. Кампнинг', cover: null }
    },

    // M4: глава 9 — Сентябрь (осень)
    {
      id: 'ch09',
      month: 'Сентябрь',
      title: 'Уходящее лето',
      biome: 'autumn',
      map: (function () {
        const W = 40;
        const H = 26;
        const g = [];
        for (let y = 0; y < H; y++) g.push(new Array(W).fill('.'));
        function set(x, y, ch) { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
        function rect(x0, y0, x1, y1, ch) {
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) set(x, y, ch);
        }
        function blob(cx, cy, rx, ry, ch) {
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              const dx = (x - cx) / rx;
              const dy = (y - cy) / ry;
              if (dx * dx + dy * dy <= 1) set(x, y, ch);
            }
          }
        }
        // золотая поляна
        for (let i = 0; i < 20; i++) {
          const x = 3 + (i * 17) % 34;
          const y = 5 + (i * 3) % 18;
          if (g[y][x] === '.') set(x, y, 'S');
        }
        rect(3, 20, 32, 21, '#');
        rect(8, 14, 37, 15, '#');
        [[3, 5], [6, 5], [34, 5], [36, 6]].forEach(function (t) { set(t[0], t[1], 'T'); });
        rect(0, 0, 0, H - 1, 'T');
        rect(W - 1, 0, W - 1, H - 1, 'T');
        rect(0, 0, W - 1, 0, 'T');
        rect(0, H - 1, W - 1, H - 1, 'T');
        return g.map(function (row) { return row.join(''); });
      })(),
      legend: { '.': 'grass', '#': 'path', 'S': 'sand', 'T': 'tree' },
      spawn: { x: 5, y: 21 },
      trigger: { x: 15, y: 13, w: 4, h: 3 },
      exit: { x: 32, y: 12 },
      photos: [],
      narration: [],
      dialog: [],
      memory: { title: 'Сентябрь. Уходящее лето', cover: null }
    },

    // M4: глава 10 — Октябрь (осень)
    {
      id: 'ch10',
      month: 'Октябрь',
      title: 'Листопад',
      biome: 'autumn',
      map: (function () {
        const W = 40;
        const H = 26;
        const g = [];
        for (let y = 0; y < H; y++) g.push(new Array(W).fill('.'));
        function set(x, y, ch) { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
        function rect(x0, y0, x1, y1, ch) {
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) set(x, y, ch);
        }
        function blob(cx, cy, rx, ry, ch) {
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              const dx = (x - cx) / rx;
              const dy = (y - cy) / ry;
              if (dx * dx + dy * dy <= 1) set(x, y, ch);
            }
          }
        }
        // п bunch of leaves
        for (let i = 0; i < 30; i++) {
          const x = 3 + (i * 11) % 34;
          const y = 4 + (i * 5) % 20;
          if (g[y][x] === '.') set(x, y, 'F');
        }
        rect(3, 20, 32, 21, '#');
        rect(8, 14, 37, 15, '#');
        [[3, 5], [6, 5], [34, 5], [36, 6]].forEach(function (t) { set(t[0], t[1], 'T'); });
        rect(0, 0, 0, H - 1, 'T');
        rect(W - 1, 0, W - 1, H - 1, 'T');
        rect(0, 0, W - 1, 0, 'T');
        rect(0, H - 1, W - 1, H - 1, 'T');
        return g.map(function (row) { return row.join(''); });
      })(),
      legend: { '.': 'grass', '#': 'path', 'T': 'tree', 'F': 'flower' },
      spawn: { x: 5, y: 21 },
      trigger: { x: 15, y: 13, w: 4, h: 3 },
      exit: { x: 34, y: 12 },
      photos: [],
      narration: [],
      dialog: [],
      memory: { title: 'Октябрь. Листопад', cover: null }
    },

    // M4: глава 11 — Ноябрь (осень)
    {
      id: 'ch11',
      month: 'Ноябрь',
      title: 'Уютный домик',
      biome: 'autumn',
      map: (function () {
        const W = 40;
        const H = 26;
        const g = [];
        for (let y = 0; y < H; y++) g.push(new Array(W).fill('.'));
        function set(x, y, ch) { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
        function rect(x0, y0, x1, y1, ch) {
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) set(x, y, ch);
        }
        function blob(cx, cy, rx, ry, ch) {
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              const dx = (x - cx) / rx;
              const dy = (y - cy) / ry;
              if (dx * dx + dy * dy <= 1) set(x, y, ch);
            }
          }
        }
        // домик и тропинки
        rect(8, 12, 15, 18, '#');
        rect(3, 20, 32, 21, '#');
        rect(8, 14, 37, 15, '#');
        [[5, 5], [6, 5], [35, 5], [36, 6]].forEach(function (r) { set(r[0], r[1], 'R'); });
        [[4, 4], [5, 4], [34, 4], [35, 5]].forEach(function (t) { set(t[0], t[1], 'T'); });
        rect(0, 0, 0, H - 1, 'T');
        rect(W - 1, 0, W - 1, H - 1, 'T');
        rect(0, 0, W - 1, 0, 'T');
        rect(0, H - 1, W - 1, H - 1, 'T');
        return g.map(function (row) { return row.join(''); });
      })(),
      legend: { '.': 'grass', '#': 'path', 'R': 'rock', 'T': 'tree' },
      spawn: { x: 5, y: 21 },
      trigger: { x: 15, y: 13, w: 4, h: 3 },
      exit: { x: 32, y: 12 },
      photos: [],
      narration: [],
      dialog: [],
      memory: { title: 'Ноябрь. Уютный домик', cover: null }
    },

    // M4: глава 12 — Декабрь (зима)
    {
      id: 'ch12',
      month: 'Декабрь',
      title: 'Новый год',
      biome: 'winter',
      map: (function () {
        const W = 40;
        const H = 26;
        const g = [];
        for (let y = 0; y < H; y++) g.push(new Array(W).fill('.'));
        function set(x, y, ch) { if (x >= 0 && y >= 0 && x < W && y < H) g[y][x] = ch; }
        function rect(x0, y0, x1, y1, ch) {
          for (let y = y0; y <= y1; y++)
            for (let x = x0; x <= x1; x++) set(x, y, ch);
        }
        function blob(cx, cy, rx, ry, ch) {
          for (let y = 0; y < H; y++) {
            for (let x = 0; x < W; x++) {
              const dx = (x - cx) / rx;
              const dy = (y - cy) / ry;
              if (dx * dx + dy * dy <= 1) set(x, y, ch);
            }
          }
        }
        // Новый год
        blob(20, 13, 7, 4, 'S');
        rect(3, 20, 32, 21, '#');
        rect(8, 14, 37, 15, '#');
        [[4, 4], [6, 5], [36, 5], [38, 6]].forEach(function (t) { set(t[0], t[1], 'T'); });
        for (let i = 0; i < 30; i++) {
          const x = 2 + (i * 9) % 34;
          const y = 3 + (i * 3) % 20;
          if (g[y][x] === '.') set(x, y, 'R');
        }
        rect(0, 0, 0, H - 1, 'T');
        rect(W - 1, 0, W - 1, H - 1, 'T');
        rect(0, 0, W - 1, 0, 'T');
        rect(0, H - 1, W - 1, H - 1, 'T');
        return g.map(function (row) { return row.join(''); });
      })(),
      legend: { '.': 'grass', '#': 'path', 'S': 'sand', 'T': 'tree', 'R': 'rock' },
      spawn: { x: 5, y: 21 },
      trigger: { x: 15, y: 14, w: 4, h: 3 },
      exit: { x: 30, y: 12 },
      photos: [],
      narration: [],
      dialog: [],
      memory: { title: 'Декабрь. Новый год', cover: null }
    }
  ];
})();
