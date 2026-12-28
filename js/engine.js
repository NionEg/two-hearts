(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  const W = 480;
  const H = 270;

  const engine = {
    W: W,
    H: H,
    canvas: null,
    ctx: null,
    last: 0,

    // M3: состояние катсцены
    cutscene: {
      active: false,
      chapterComplete: false,
      chapterDone: false,
      mapAdvanced: false,
      waitForNext: false,
      photoLoading: false,
      photos: [],
      photoIndex: 0,
      narrationLines: [],
      dialogLines: [],
      nextChapterId: null,
      fadeAlpha: 0,
      fadeDir: 'in', // 'in' or 'out'
      typewriterPos: 0,
      lastTypewriter: 0,
      lineTimer: 0
    },

    init: function (canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });

      if (this.ctx) {
        this.ctx.imageSmoothingEnabled = false;
        this.ctx.fillStyle = '#0d0d13';
        this.ctx.fillRect(0, 0, W, H);
      }

      this.resize();
      window.addEventListener('resize', () => this.resize());
      window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 150));

      // после смены вкладки не телепортируем персонажа огромным dt
      window.addEventListener('focus', () => { this.last = performance.now(); });
      document.addEventListener('visibilitychange', () => { this.last = performance.now(); });
    },

    resize: function () {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const dpr = window.devicePixelRatio || 1;

      // Один игровой пиксель должен попадать в целое число экранных пикселей,
      // иначе на дробном масштабе Windows (dpr 1.25/1.5) пиксели «дрожат»
      // и картинка мылится. Считаем в device-пикселях и переводим обратно в CSS.
      const fit = Math.min(vw / W, vh / H);
      const fitDev = fit * dpr;
      const scale = fitDev >= 1 ? Math.floor(fitDev) / dpr : fit;

      // CSS-размер оставляем дробным: браузер сам отрисует ровно
      // W*floor(fitDev) x H*floor(fitDev) физических пикселей.
      const cw = Math.max(1, W * scale);
      const ch = Math.max(1, H * scale);

      this.canvas.style.width = cw + 'px';
      this.canvas.style.height = ch + 'px';
    },

    start: function () {
      this.last = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    },

    loop: function (t) {
      let dt = (t - this.last) / 1000;
      this.last = t;

      if (!isFinite(dt) || dt < 0) dt = 0;
      if (dt > 0.05) dt = 0.05;

      // необязательный кадровый хук (HUD, проверка завершения главы)
      if (N.game && typeof N.game.onFrame === 'function') N.game.onFrame();

      // Сюжетный диалог (визуальная новелла): плавная печать текста идёт по dt.
      if (N.vn && typeof N.vn.update === 'function') N.vn.update(dt);

      // M3: обновление катсцены если активна
      if (N.engine.cutscene.active) {
        // нажатия мира не копятся, пока идёт катсцена
        if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
        this.updateCutscene(dt);
      } else {
        // Пока открыт сюжетный диалог, мир под оверлеем продолжает жить
        // (снег, люди на катке), но нажатия мира не копятся.
        if (N.vn && N.vn.active && typeof N.input.clearPresses === 'function') {
          N.input.clearPresses();
        }
        N.world.update(dt);
        N.world.render(this.ctx, N.world.cam);
      }

      requestAnimationFrame((tt) => this.loop(tt));
    },

    // M3: вход в катсцену с текущей главой
    enterCutscene: function (chapter) {
      // У демо-площадки нет фото/текста/диалога: катсцена была бы пустым
      // чёрным окном с кнопкой «Далее». Пропускаем её только для test, чтобы
      // не отключать переходы сюжетных глав (их контент появится позже).
      const photos = chapter.photos || [];
      const narration = chapter.narration || [];
      const dialog = chapter.dialog || [];
      if (chapter.id === 'test' && !photos.length && !narration.length && !dialog.length) return;

      N.engine.cutscene.active = true;
      N.engine.cutscene.chapterComplete = false;
      N.engine.cutscene.waitForNext = false;
      N.engine.cutscene.photoIndex = 0;
      N.engine.cutscene.narrationLines = narration;
      N.engine.cutscene.dialogLines = dialog;
      N.engine.cutscene.nextChapterId = chapter.id;
      N.engine.cutscene.photos = photos;
      N.engine.cutscene.photoIndex = 0;
      N.engine.cutscene.photoLoading = false;
      N.engine.cutscene.mapAdvanced = false;
      N.engine.cutscene.chapterDone = false;
      N.engine.cutscene.typewriterPos = 0;
      N.engine.cutscene.lastTypewriter = 0;
      N.engine.cutscene.lineTimer = 0;
      N.engine.cutscene.fadeAlpha = 0;
      N.engine.cutscene.fadeDir = 'in';

      // блокируем ввод мира
      if (typeof N.input.clearHeld === 'function') N.input.clearHeld();
      if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
    },

    // M3: обновление катсцены
    updateCutscene: function (dt) {
      const cs = N.engine.cutscene;
      const doc = document;

      // M3: удобные ссылки на DOM-элементы катсцены
      const overlay = doc.getElementById('cutscene-overlay');
      const photoFrame = doc.getElementById('cs-photo-frame');
      const photoEl = doc.getElementById('cs-photo');
      const textEl = doc.getElementById('cs-text');
      const dialogEl = doc.getElementById('cs-dialog');
      const csPortraitHim = doc.getElementById('cs-portrait-him');
      const csPortraitHer = doc.getElementById('cs-portrait-her');

      // M3: хелперы
      function show(el) { if (el) el.style.display = 'block'; }
      function showFlex(el) { if (el) el.style.display = 'flex'; }
      function hide(el) { if (el) el.style.display = 'none'; }
      function setOpacity(el, val) { if (el) el.style.opacity = val; }

      // M3: кнопка «Далее» — просить следующий шаг
      const skipBtn = doc.getElementById('cs-skip');
      if (skipBtn) {
        skipBtn.onclick = function () { cs.waitForNext = true; };
      }

      // --- Фаза 1: fade-in overlay ---
      if (cs.fadeDir === 'in') {
        cs.fadeAlpha = Math.min(1, cs.fadeAlpha + dt * 2);
        showFlex(overlay);
        setOpacity(overlay, cs.fadeAlpha);
        if (cs.fadeAlpha >= 1) {
          cs.fadeDir = 'show-photo1';
        }
      }

      // --- Фаза 2: показать фото 1 ---
      if (cs.fadeDir === 'show-photo1') {
        if (cs.photos.length > 0) {
          if (!cs.photoLoading) {
            cs.photoLoading = true;
            const img = new Image();
            img.onload = function () {
              cs.photoLoading = false;
              photoEl.src = cs.photos[0];
              show(photoFrame);
              show(photoEl);
              cs.fadeDir = 'wait-photo1';
            };
            img.onerror = function () {
              // битое фото не должно вешать катсцену
              cs.photoLoading = false;
              if (cs.photos.length > 1) {
                cs.fadeDir = 'show-photo2';
              } else {
                cs.waitForNext = false;
                cs.fadeDir = 'show-text';
              }
            };
            img.src = cs.photos[0];
          }
        } else {
          cs.waitForNext = false;
          cs.fadeDir = 'show-text';
        }
      }

      // --- Фаза 3: ожидание после фото 1 ---
      if (cs.fadeDir === 'wait-photo1') {
        if (cs.waitForNext) {
          cs.waitForNext = false;
          hide(photoEl);
          hide(photoFrame);
          if (cs.photos.length > 1) {
            cs.fadeDir = 'show-photo2';
          } else {
            cs.waitForNext = false;
            cs.fadeDir = 'show-text';
          }
        }
      }

      // --- Фаза 4: показать фото 2 ---
      if (cs.fadeDir === 'show-photo2') {
        if (cs.photos.length > 1) {
          if (!cs.photoLoading) {
            cs.photoLoading = true;
            const img = new Image();
            img.onload = function () {
              cs.photoLoading = false;
              photoEl.src = cs.photos[1];
              show(photoFrame);
              show(photoEl);
              cs.fadeDir = 'wait-photo2';
            };
            img.onerror = function () {
              cs.photoLoading = false;
              cs.waitForNext = false;
              cs.fadeDir = 'show-text';
            };
            img.src = cs.photos[1];
          }
        } else {
          cs.waitForNext = false;
          cs.fadeDir = 'show-text';
        }
      }

      // --- Фаза 5: ожидание после фото 2 ---
      if (cs.fadeDir === 'wait-photo2') {
        if (cs.waitForNext) {
          cs.waitForNext = false;
          hide(photoEl);
          hide(photoFrame);
          cs.fadeDir = 'show-text';
        }
      }

      // --- Фаза 6: текст narration (по строке с паузой) ---
      if (cs.fadeDir === 'show-text') {
        if (!cs.narrationLines.length) {
          cs.typewriterPos = 0;
          cs.lineTimer = 0;
          cs.fadeDir = cs.dialogLines.length > 0 ? 'show-dialog' : 'memory-card';
        } else {
          if (cs.typewriterPos === 0 && cs.lineTimer === 0) cs.waitForNext = false;
          show(textEl);
          textEl.textContent = cs.narrationLines[cs.typewriterPos];
          cs.lineTimer = (cs.lineTimer || 0) + dt;

          if (cs.waitForNext || cs.lineTimer >= 2.4) {
            cs.waitForNext = false;
            cs.lineTimer = 0;
            cs.typewriterPos++;
            if (cs.typewriterPos >= cs.narrationLines.length) {
              hide(textEl);
              if (cs.dialogLines.length > 0) {
                cs.fadeDir = 'show-dialog';
                cs.typewriterPos = 0;
                cs.lineTimer = 0;
              } else {
                cs.fadeDir = 'memory-card';
              }
            }
          }
        }
      }

      // --- Фаза 7: диалог пары ---
      if (cs.fadeDir === 'show-dialog') {
        if (!cs.dialogLines.length) {
          cs.fadeDir = 'memory-card';
        } else {
          if (cs.typewriterPos === 0 && cs.lineTimer === 0) cs.waitForNext = false;
          show(dialogEl);
          const line = cs.dialogLines[cs.typewriterPos];
          dialogEl.textContent = line.text;

          // M3: показать портрет говорящего
          const speaker = line.who;
          if (speaker === 'him') {
            show(csPortraitHim);
            hide(csPortraitHer);
          } else if (speaker === 'her') {
            show(csPortraitHer);
            hide(csPortraitHim);
          }

          cs.lineTimer = (cs.lineTimer || 0) + dt;
          if (cs.waitForNext || cs.lineTimer >= 2.8) {
            cs.waitForNext = false;
            cs.lineTimer = 0;
            cs.typewriterPos++;
            if (cs.typewriterPos >= cs.dialogLines.length) {
              hide(dialogEl);
              cs.fadeDir = 'memory-card';
            }
          }
        }
      }

      // --- Фаза 8: карта воспоминания ---
      if (cs.fadeDir === 'memory-card') {
        // сохраняем память (демо-площадка не входит в счётчик воспоминаний)
        if (cs.nextChapterId && cs.nextChapterId !== 'test' && !N.save.data.memories.includes(cs.nextChapterId)) {
          N.save.data.memories.push(cs.nextChapterId);
        }
        N.save.persist();

        // прячем все UI катсцены
        hide(photoEl);
        hide(photoFrame);
        hide(textEl);
        hide(dialogEl);
        hide(csPortraitHim);
        hide(csPortraitHer);

        // Меняем карту, пока оверлей ещё непрозрачный: fade-out откроет
        // уже новую главу, без резкого «попа» старой карты.
        if (N.game && typeof N.game.advanceChapter === 'function') {
          N.game.advanceChapter(true);
          cs.mapAdvanced = true;
        }

        // fade out
        cs.fadeDir = 'out';
      }

      // --- Фаза 9: fade-out overlay ---
      if (cs.fadeDir === 'out') {
        cs.fadeAlpha = Math.max(0, cs.fadeAlpha - dt * 2);
        setOpacity(overlay, cs.fadeAlpha);
        if (cs.fadeAlpha <= 0) {
          cs.fadeAlpha = 0;
          cs.active = false;
          cs.waitForNext = true; // сигнал main.js, что глава завершена
          // Если карта уже переключена в фазе memory-card, повторно главу не двигаем.
          if (!cs.mapAdvanced) cs.chapterDone = true;
          cs.mapAdvanced = false;
          hide(overlay);
          setOpacity(overlay, 1);
        }
      }
    }
  };

  N.engine = engine;
})();