(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  const FW = 32; // игровой кадр
  const FH = 40;
  const PFW = 24; // запасной процедурный кадр
  const PFH = 32;
  const DIRS = ['down', 'left', 'right', 'up'];
  const COLS = 5;
  const ROWS = 8;
  // 0 — стоит, 1–4 — кадры шага. Спереди четвёртый кадр дублирует проходной,
  // поэтому цикл: контакт → проход → контакт → проход.
  const ANIM = {
    idle: [0],
    walk: {
      down: [1, 2, 3, 2],
      left: [1, 2, 3, 4],
      right: [1, 2, 3, 4],
      up: [1, 2, 3, 4]
    }
  };

  // Палитра и одежда подогнаны под референс-лист: чёрный свитер с белым
  // воротником у него, красный пиджак с белой рубашкой и юбкой у неё.
  const HEROES = {
    him: {
      row: 0,
      skin: '#f2c9a0',
      hair: '#7b4a2a',
      hairDark: '#5c361f',
      top: '#242430',
      topDark: '#191922',
      collar: '#f3efe4',
      bottom: '#2b2b38',
      shoes: '#14141c',
      longHair: false
    },
    her: {
      row: 4,
      skin: '#f7d2b4',
      hair: '#b3713f',
      hairDark: '#8c5730',
      top: '#b63b3b',
      topDark: '#8f2d2d',
      collar: '#f3efe4',
      bottom: '#23232e',
      shoes: '#14141c',
      longHair: true
    }
  };

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function drawHero(ctx, ox, oy, dir, frame, c) {
    const bob = frame === 1 || frame === 2 ? 1 : 0;
    const y = oy - bob;
    const liftL = frame === 1 ? 1 : 0;
    const liftR = frame === 2 ? 1 : 0;

    // длинные волосы — за корпусом
    if (c.longHair) {
      px(ctx, ox + 5, y + 7, 2, 13, c.hairDark);
      px(ctx, ox + 17, y + 7, 2, 13, c.hairDark);
    }

    // ноги и обувь
    px(ctx, ox + 8, y + 24, 3, 7 - liftL, c.bottom);
    px(ctx, ox + 13, y + 24, 3, 7 - liftR, c.bottom);
    px(ctx, ox + 8, y + 30 - liftL, 3, 1, c.shoes);
    px(ctx, ox + 13, y + 30 - liftR, 3, 1, c.shoes);

    // корпус
    px(ctx, ox + 6, y + 13, 12, 11, c.top);
    px(ctx, ox + 6, y + 21, 12, 3, c.topDark);

    // воротник / рубашка
    px(ctx, ox + 9, y + 13, 6, 2, c.collar);
    px(ctx, ox + 11, y + 15, 2, 1, c.collar);

    // руки
    px(ctx, ox + 5, y + 14, 1, 7, c.top);
    px(ctx, ox + 18, y + 14, 1, 7, c.top);

    // голова
    px(ctx, ox + 7, y + 4, 10, 9, c.skin);

    // волосы
    if (dir === 'up') {
      px(ctx, ox + 7, y + 2, 10, 10, c.hair);
    } else {
      px(ctx, ox + 7, y + 2, 10, 4, c.hair);
      if (!c.longHair) {
        px(ctx, ox + 7, y + 1, 2, 1, c.hairDark);
        px(ctx, ox + 12, y + 1, 3, 1, c.hairDark);
      }
      if (dir === 'down') {
        px(ctx, ox + 6, y + 4, 2, 4, c.hair);
        px(ctx, ox + 16, y + 4, 2, 4, c.hair);
      } else if (dir === 'left') {
        px(ctx, ox + 16, y + 4, 2, 5, c.hair);
      } else if (dir === 'right') {
        px(ctx, ox + 6, y + 4, 2, 5, c.hair);
      }
    }

    // лицо
    if (dir === 'down') {
      px(ctx, ox + 9, y + 7, 1, 2, '#24242c');
      px(ctx, ox + 14, y + 7, 1, 2, '#24242c');
      px(ctx, ox + 11, y + 10, 2, 1, '#c46a5a');
    } else if (dir === 'left') {
      px(ctx, ox + 8, y + 7, 1, 2, '#24242c');
    } else if (dir === 'right') {
      px(ctx, ox + 15, y + 7, 1, 2, '#24242c');
    }
  }

  function buildFallbackSheet() {
    const sheet = makeCanvas(COLS * PFW, ROWS * PFH);
    const ctx = sheet.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    Object.keys(HEROES).forEach(function (key) {
      const hero = HEROES[key];
      DIRS.forEach(function (dir, di) {
        for (let f = 0; f < COLS; f++) {
          // в заглушке анимируем шаг по кругу: 1, 2, 1, 2
          const df = f === 0 ? 0 : (f % 2 === 1 ? 1 : 2);
          drawHero(ctx, f * PFW, (hero.row + di) * PFH, dir, df, hero);
        }
      });
    });

    return sheet;
  }

  N.sprites = {
    frame: { w: FW, h: FH },
    dirs: DIRS,
    anim: ANIM,
    heroes: HEROES,
    sheet: null,
    winterSheet: null,
    fallback: null,

    init: function () {
      this.fallback = buildFallbackSheet();

      const img = new Image();
      img.onload = () => {
        if (img.width >= FW * COLS && img.height >= FH * ROWS) {
          this.sheet = img;
        }
      };
      img.onerror = () => {
        this.sheet = null;
      };
      img.src = 'assets/sprites/heroes.png';

      // Зимний атлас (одежда + коньки) для сцены проката. Если файла нет,
      // пара просто рисуется из обычного атласа — игра не ломается.
      const winter = new Image();
      winter.onload = () => {
        if (winter.width >= FW * COLS && winter.height >= FH * ROWS) {
          this.winterSheet = winter;
        }
      };
      winter.onerror = () => {
        this.winterSheet = null;
      };
      winter.src = 'assets/sprites/winter_heroes.png';
    },

    frameIndex: function (heroKey, dir, time, moving) {
      const seq = moving ? (ANIM.walk[dir] || ANIM.walk.down) : ANIM.idle;
      const fps = 9;
      const i = Math.floor(time * fps) % seq.length;
      return seq[i];
    },

    draw: function (ctx, heroKey, dir, frame, x, y, outfit) {
      const hero = HEROES[heroKey];
      if (!hero) return;

      const row = hero.row + Math.max(0, DIRS.indexOf(dir));
      const dx = Math.round(x - FW / 2);
      const dy = Math.round(y - FH);
      const sheet = (outfit === 'winter' && this.winterSheet) ? this.winterSheet : this.sheet;

      if (sheet) {
        ctx.drawImage(
          sheet,
          frame * FW, row * FH, FW, FH,
          dx, dy, FW, FH
        );
      } else if (this.fallback) {
        // запасной вариант: растягиваем процедурный кадр до игрового
        ctx.drawImage(
          this.fallback,
          frame * PFW, row * PFH, PFW, PFH,
          dx, dy, FW, FH
        );
      }
    }
  };
})();
