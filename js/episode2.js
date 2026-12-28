(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // ===== Эпизод 2: из заставки 26.04.2026 — в очередь, затем на выставку =====
  // 1. Когда пара в эпизоде 1 (глава test, зимняя площадь) проходит через створ
  //    ворот в заборе (chapter.exit = {x: 38, y: 18} — правая калитка на дороге),
  //    появляется чёрный экран с посимвольной печатью «26.04.2026» и
  //    «Помнишь эту атмосферу?» и запускается саундтрек «Line Outside».
  // 2. После паузы (пропуск кликом/Enter/Space/Escape) и затухания чёрного
  //    экрана — локация «Очередь у павильона» (#ep2-queue: фон
  //    assets/bg/street_queue.jpg + Ира и Ваня в обычном наряде) и сцена 1
  //    (N.dialogStory2, ep2_scene1, 19 строк по «Диалог/Episode 2/scene 1.txt»).
  //    Ремарки двигают саму локацию: Ира оборачивается назад, затем пара идёт
  //    ко входу павильона.
  // 3. Сразу после последней реплики сцены 1 («Наконец-то. Пойдём?») экран
  //    темнеет 3 секунды (FADE_TO_BLACK = 3000, #ep2-fade) и начинает звучать
  //    саундтрек выставки «Bio-Mechanical Core». Под чёрным экраном очередь
  //    сменяется локацией «Выставка» (#ep2-hall: фон assets/bg/hall.jpg
  //    2048×768, пара у входа). Экран светлеет, пара заходит в зал
  //    (HALL_WALK_IN = 2100 мс) — стартует сцена 2 (ep2_scene2, 18 строк по
  //    «Диалог/Episode 2/scene 2.txt»): портретный VN, на ремарке камера
  //    переезжает к огромной конструкции в центре зала.
  // 4. После сцены 2 игрок сам ведёт пару вглубь зала (WASD/стрелки или
  //    виртуальный стик; HALL_SPEED = 0.105 ширины зала в секунду) до отметки
  //    HALL_TRIGGER_X = 0.598 (фон конструкции). Там стартует сцена 3
  //    (ep2_scene3, 25 строк по «Диалог/Episode 2/scene 3.txt») — диалог с
  //    позами по тексту (photoPoses в js/content/dialog2.js, нарезка
  //    tools/ep2_photo.py в assets/dialog/ep2/photo/):
  //      talk (0–1, 23–24) — пара просто разговаривает (pair_talk, без телефонов);
  //      admire (2–3) — оба со спины с телефонами (ira_back_phone + vanya_back_phone,
  //        исправленный лист «Чиби-пара со смартфонами со спины»);
  //      ira_shoots/ira_shoots2 (6–12) — Ира фотографирует (ira_camera из листа
  //        «Чиби-фотограф и парень со спины»: телефон в двух руках, лучи «!»),
  //        Ваня позирует спиной (vanya_pose_back оттуда же);
  //      vanya_shoots (13–19) — Ваня фотографирует лицом к Ире (vanya_camera),
  //        Ира позирует спиной (ira_pose_back, лист «Кавайная фотосъёмка»);
  //      check (20–22) — смотрят в телефоны; pair (4–5) — pair_phone;
  //      шаг/поворот и вспышка затвора snap1/snap2. После сцены 3 на 5 секунд
  //    (PHOTO_REVEAL_MS = 5000) поверх зала
  //    показывается совместное фото — присланные «Перекрывающиеся полароиды в
  //    неоновом тумане» (assets/dialog/ep2/photo/photo_session.png): Ваня в
  //    красном свете и Ира в синем; затем оно плавно пропадает и появляется
  //    подпись «Выставка» (только название локации, без подзаголовка). После этого
  //    пара остаётся в
  //    зале и снова может свободно ходить по нему (фаза done, body.ep2-walk):
  //    WASD/стрелки/стик ведут её влево и вправо в пределах HALL_MIN_X..
  //    HALL_ROAM_MAX_X, камера следует следом, подпись не пропадает, а сцена 3
  //    повторно не запускается. Подсказка «гулять по залу ← →» показывается
  //    в фазе done на HALL_ROAM_HINT_MS (5 с) и плавно пропадает — раньше,
  //    если игрок пошёл (первый шаг тоже снимает подсказку).
  // Весь эпизод 2 идёт поверх замороженного мира (N.episode2.active): HUD,
  // кнопки и стик мира скрыты (body.ep2-location), мир получает dt только
  // для ходьбы по залу (N.episode2.update из world.update).

  const DATE_TEXT = '26.04.2026';
  const QUESTION_TEXT = 'Помнишь эту атмосферу?';
  const TRACK = 'assets/audio/line_outside.mp3';
  const TRACK_HALL = 'assets/audio/biomechanical_core.mp3';
  const TILE = 16;
  const GATE_ROWS = 2;        // ворота занимают 4 тайла дороги: exit.y ± 2

  // Тайминги печати — как у интро первого эпизода (js/menu.js).
  const DATE_SPEED = 150;     // мс на символ — дата печатается медленно
  const QUESTION_SPEED = 100; // мс на символ
  const FADE_IN = 450;        // ждём, пока экран станет чёрным
  const PAUSE = 520;          // пауза между датой и вопросом
  const HOLD = 1700;          // пауза после последней буквы

  // Переход к первой локации — тайминги эпизода 1.
  const INTRO_OUT = 950;      // fade-out чёрного экрана (как menu.finishIntro)
  const BOOT_DELAY = 380;     // пауза до старта сцены (как vn.scheduleBootStart)
  const SCENE_ID = 'ep2_scene1';
  const SCENE2_ID = 'ep2_scene2';
  const SCENE3_ID = 'ep2_scene3';
  const WALK_MS = 3900;       // пара идёт ко входу (совпадает с CSS-переходом)
  const BG_AR = 1168 / 784;   // стороны фона assets/bg/street_queue.jpg

  // Локация «Выставка» (assets/bg/hall.jpg, 2048×768).
  const HALL_AR = 2048 / 768;
  const FADE_TO_BLACK = 3000; // «Темнеет экран на 3 секунды» (#ep2-fade, CSS 3s)
  const HALL_WALK_IN = 2100;  // пара заходит в зал (CSS #ep2-hall.entering, 2.1s)
  // Положение героев по горизонтали — доля ширины кадра зала (0..1):
  //   START — у входа (слева, за кадром — пара «заходит»);
  //   ENTER — остановились в зале, здесь идёт сцена 2;
  //   PHOTO — у огромной конструкции в центре, здесь сцена 3.
  const HALL_START = { vanya: 0.060, ira: 0.090 };
  const HALL_ENTER = { vanya: 0.185, ira: 0.215 };
  const HALL_PHOTO = { vanya: 0.598, ira: 0.628 };
  const HALL_TRIGGER_X = 0.598; // лидер дошёл до конструкции — старт сцены 3
  const HALL_MIN_X = 0.050;     // левее входа не уйти
  // Правая граница свободной прогулки после сцены 3 совпадает со стартом
  // эпизода 3 (HALL_EP3_X): дойдя до неё, пара уже не упирается в невидимую
  // стену, а переходит в заставку эпизода 3.
  const HALL_ROAM_MAX_X = 0.900;
  const HALL_GAP = 0.030;       // Ира идёт на полшага правее Вани (впереди при ходе вправо)
  const HALL_SPEED = 0.105;     // скорость ходьбы, доля ширины зала в секунду
  const HALL_ROAM_HINT_MS = 5000; // подсказка свободной прогулки (done) видна 5 с
  // Эпизод 3 начинается, когда в фазе done пара доходит до правого края зала
  // (кадр с подписью «Выставка» и парой справа):
  // на этой отметке чёрный экран сменяет зал, см. js/episode3.js.
  const HALL_EP3_X = 0.900;
  const HALL_LOOK_X = 0.56;     // фокус камеры на ремарке сцены 2 (конструкция)
  const HALL_FOCUS_DX = 0.05;   // камера смотрит чуть вперёд по ходу движения

  // Стикеры фото-сцены сцены 3 (нарезка tools/ep2_photo.py).
  const PHOTO_BASE = 'assets/dialog/ep2/photo/';
  const PHOTO_FILES = [
    'vanya_back_phone', 'vanya_camera', 'vanya_phone', 'vanya_pose_back',
    'ira_back_phone', 'ira_camera', 'ira_phone', 'ira_pose_back',
    'pair_phone', 'pair_talk'
  ];
  const PHOTO_REF_H = 362;    // рост Вани в листе (высота vanya_front.png)
  const PHOTO_DUO = 'photo_session.png'; // совместное фото после сцены 3
  const PHOTO_REVEAL_MS = 5000;          // показывается 5 секунд и пропадает

  // Положение героев на фоне очереди (в % кадра 1168×784):
  //   start — стоят в очереди (левее центра, лицом к зрителю);
  //   end   — подошли ко входу павильона (справа, у дверей).
  const QUEUE_START = {
    vanya: { left: 25.34, bottom: 25.51 },
    ira: { left: 29.11, bottom: 25.26 }
  };
  const QUEUE_END = {
    vanya: { left: 91.40, bottom: 25.51 },
    ira: { left: 95.80, bottom: 25.00 }
  };
  const QUEUE_FOCUS_Y = 0.62; // на какой высоте кадра держать фокус при кропе

  const api = {
    DATE: DATE_TEXT,
    QUESTION: QUESTION_TEXT,
    TRACK: TRACK,
    TRACK_HALL: TRACK_HALL,
    SCENE_ID: SCENE_ID,
    SCENE2_ID: SCENE2_ID,
    SCENE3_ID: SCENE3_ID,
    INTRO_OUT: INTRO_OUT,
    BOOT_DELAY: BOOT_DELAY,
    WALK_MS: WALK_MS,
    FADE_TO_BLACK: FADE_TO_BLACK,
    HALL_WALK_IN: HALL_WALK_IN,
    HALL_TRIGGER_X: HALL_TRIGGER_X,
    HALL_MIN_X: HALL_MIN_X,
    HALL_ROAM_MAX_X: HALL_ROAM_MAX_X,
    PHOTO_REVEAL_MS: PHOTO_REVEAL_MS,
    active: false,   // эпизод 2 открыт: мир заморожен, ввод мира не работает
    // idle | intro (печать) | hold (текст готов) | leaving (переход к очереди) |
    // scene (сцена 1) | fadeHall (экран темнеет 3 с) | hallEnter (вход в зал) |
    // scene2 | walk (игрок ведёт пару по залу) | scene3 (фото-диалог) |
    // photoReveal (совместное фото 5 с) | done (подпись и свободная прогулка по залу)
    phase: 'idle',
    typed: false,
    inited: false,
    timers: [],
    els: {}
  };

  // Состояние очереди (локация #ep2-queue).
  const queue = {
    started: false,
    atEntrance: false,
    lookingBack: false,
    walking: false,
    walkTimer: null
  };

  // Состояние выставки (локация #ep2-hall) и фото-сцены (сцена 3).
  const hall = {
    shown: false,
    preloaded: false,
    heroX: HALL_ENTER.vanya,
    dir: 1,
    moving: false,
    looking: false,
    revealTimer: null,
    hintTimer: null
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function setTimer(fn, ms) {
    const id = setTimeout(function () {
      const idx = api.timers.indexOf(id);
      if (idx !== -1) api.timers.splice(idx, 1);
      fn();
    }, ms);
    api.timers.push(id);
    return id;
  }

  function clearTimers() {
    while (api.timers.length) clearTimeout(api.timers.pop());
  }

  // Посимвольная печать (та же логика, что typeText в js/menu.js).
  function typeText(el, text, speed, done) {
    if (!el) { if (done) done(); return; }
    let i = 0;
    el.textContent = '';
    el.classList.add('typing');

    function step() {
      if (i >= text.length) {
        el.classList.remove('typing');
        if (done) done();
        return;
      }
      i++;
      el.textContent = text.slice(0, i);
      if (i >= text.length) {
        el.classList.remove('typing');
        if (done) done();
      } else {
        setTimer(step, speed);
      }
    }
    setTimer(step, speed);
  }

  // Кадр фона (AR = ширина/высота) вписан в экран как «cover» (см. CSS).
  // fx/fy (0..1) — точка кадра, которую держим в центре видимой области:
  // так на узких экранах герои не уезжают за край.
  function focusFrame(frame, ar, fx, fy) {
    if (!frame) return;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const wd = Math.max(vw, vh * ar);
    const hd = wd / ar;
    const visW = Math.min(1, vw / wd);
    const visH = Math.min(1, vh / hd);
    const ex = Math.min(1 - visW / 2, Math.max(visW / 2, fx));
    const ey = Math.min(1 - visH / 2, Math.max(visH / 2, fy));
    frame.style.setProperty('--fx', ex.toFixed(4));
    frame.style.setProperty('--fy', ey.toFixed(4));
  }

  // ----- Локация «Очередь у павильона» -------------------------------------

  function heroMid(startOrEnd) {
    return (startOrEnd.vanya.left + startOrEnd.ira.left) / 200;
  }

  function focusQueue(fx, fy) {
    focusFrame(api.els.frame, BG_AR, fx, fy);
  }

  function applyQueuedPositions(q, pos, walking) {
    if (q.vanya) {
      q.vanya.style.left = pos.vanya.left + '%';
      q.vanya.style.bottom = pos.vanya.bottom + '%';
      q.vanya.classList.toggle('walking', !!walking);
    }
    if (q.ira) {
      q.ira.style.left = pos.ira.left + '%';
      q.ira.style.bottom = pos.ira.bottom + '%';
      q.ira.classList.toggle('walking', !!walking);
    }
  }

  // Сброс локации перед новым показом заставки.
  function resetQueue() {
    const q = api.els;
    if (queue.walkTimer) { clearTimeout(queue.walkTimer); queue.walkTimer = null; }
    queue.started = false;
    queue.atEntrance = false;
    queue.lookingBack = false;
    queue.walking = false;
    document.body.classList.remove('ep2-location');
    if (q.queue) {
      q.queue.classList.add('instant');
      q.queue.classList.remove('show', 'done', 'at-entrance');
      q.queue.setAttribute('aria-hidden', 'true');
    }
    if (q.ira) q.ira.classList.remove('looking-back', 'walking');
    applyQueuedPositions(q, QUEUE_START, false);
    if (q.queue) {
      void q.queue.offsetWidth;
      q.queue.classList.remove('instant');
    }
  }

  // Показ локации под ещё непрозрачным чёрным экраном.
  function showLocation() {
    const q = api.els;
    document.body.classList.add('ep2-location');
    if (q.queue) {
      q.queue.classList.add('instant', 'show');
      q.queue.classList.remove('done', 'at-entrance');
      q.queue.setAttribute('aria-hidden', 'true');
    }
    queue.started = true;
    focusQueue(heroMid(QUEUE_START), QUEUE_FOCUS_Y);
    if (q.queue) {
      void q.queue.offsetWidth;
      q.queue.classList.remove('instant');
    }
  }

  // Ира оборачивается и смотрит назад (вид со спины) / снова лицом к зрителю.
  function setLookback(on) {
    const q = api.els;
    if (!q.ira || queue.atEntrance) return;
    const want = !!on;
    if (queue.lookingBack === want) return;
    queue.lookingBack = want;
    q.ira.classList.toggle('looking-back', want);
  }

  // «Очередь постепенно движется вперёд»: пара в профиль идёт ко входу
  // павильона (кадры ходьбы из полос walk_*.png), фокус кадра — на входе.
  function queueAdvance() {
    const q = api.els;
    if (!q.queue || queue.atEntrance) return;
    queue.atEntrance = true;
    queue.lookingBack = false;
    queue.walking = true;
    if (q.ira) q.ira.classList.remove('looking-back');
    q.queue.classList.add('at-entrance');
    focusQueue(heroMid(QUEUE_END), QUEUE_FOCUS_Y);
    applyQueuedPositions(q, QUEUE_END, true);
    if (queue.walkTimer) clearTimeout(queue.walkTimer);
    queue.walkTimer = setTimeout(function () {
      queue.walkTimer = null;
      queue.walking = false;
      if (q.vanya) q.vanya.classList.remove('walking');
      if (q.ira) q.ira.classList.remove('walking');
    }, WALK_MS);
  }

  // Пара уже у входа (без анимации ходьбы) — для сохранения, где сцена 1
  // эпизода 2 уже пройдена.
  function placeAtEntrance() {
    const q = api.els;
    if (queue.walkTimer) { clearTimeout(queue.walkTimer); queue.walkTimer = null; }
    queue.atEntrance = true;
    queue.walking = false;
    queue.lookingBack = false;
    if (q.ira) q.ira.classList.remove('looking-back');
    if (q.queue) {
      q.queue.classList.add('instant', 'at-entrance');
      focusQueue(heroMid(QUEUE_END), QUEUE_FOCUS_Y);
    }
    applyQueuedPositions(q, QUEUE_END, false);
    if (q.queue) {
      void q.queue.offsetWidth;
      q.queue.classList.remove('instant');
    }
  }

  // ----- Локация «Выставка» -------------------------------------------------

  function focusHallAt(fx, fy) {
    focusFrame(api.els.hallFrame, HALL_AR, fx, fy);
  }

  function setHallActorX(actor, frac) {
    if (actor) actor.style.left = (frac * 100).toFixed(3) + '%';
  }

  function placeHallPair(vanyaX, iraX) {
    hall.heroX = vanyaX;
    setHallActorX(api.els.hallVanya, vanyaX);
    setHallActorX(api.els.hallIra, iraX);
  }

  // Ира всегда справа от Вани (на полшага впереди при ходе вправо): при
  // развороте она не перескакивает через него с другой стороны.
  function applyHallWalkPositions() {
    setHallActorX(api.els.hallVanya, hall.heroX);
    setHallActorX(api.els.hallIra, hall.heroX + HALL_GAP);
  }

  function setHallMoving(moving, dir) {
    hall.moving = !!moving;
    const list = [api.els.hallVanya, api.els.hallIra];
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a) continue;
      a.classList.toggle('walking', !!moving);
      a.classList.toggle('walk-left', !!moving && dir < 0);
    }
  }

  function setHallCaption(title, goal, show) {
    const el = api.els;
    if (el.hallTitle) el.hallTitle.textContent = title || '';
    if (el.hallText) el.hallText.textContent = goal || '';
    if (el.hallCaption) {
      // Без подзаголовка (goal пустой) подпись показывает только название
      // локации: .no-sub скрывает золотую линию и строку текста.
      el.hallCaption.classList.toggle('no-sub', !goal);
      el.hallCaption.classList.toggle('show', !!show && !!title);
    }
  }

  // Подсказка об управлении внизу экрана: free = false — идём только вперёд
  // к конструкции (фаза walk), free = true — свободная прогулка по залу в обе
  // стороны после сцены 3 (фаза done).
  function setHallHintText(free) {
    const el = api.els.hallHint;
    if (!el) return;
    const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const desktop = free ? 'WASD / стрелки — гулять по залу ← →' : 'WASD / стрелки — идти вправо →';
    const touch = free ? 'Тяни палец слева — гулять по залу ← →' : 'Тяни палец слева — идти →';
    el.textContent = coarse ? touch : desktop;
  }

  // Подсказка в фазе done не остаётся навсегда: снимаем её с таймером
  // HALL_ROAM_HINT_MS (CSS плавно гасит opacity/transform за 0.3 с).
  function clearHallHintTimer() {
    if (!hall.hintTimer) return;
    clearTimeout(hall.hintTimer);
    const idx = api.timers.indexOf(hall.hintTimer);
    if (idx !== -1) api.timers.splice(idx, 1);
    hall.hintTimer = null;
  }

  function hideHallHint() {
    clearHallHintTimer();
    if (api.els.hallHint) api.els.hallHint.classList.remove('show');
  }

  function scheduleHallHintAutoHide() {
    clearHallHintTimer();
    hall.hintTimer = setTimer(function () {
      hall.hintTimer = null;
      if (api.phase !== 'done') return;
      if (api.els.hallHint) api.els.hallHint.classList.remove('show');
    }, HALL_ROAM_HINT_MS);
  }

  function preloadPhotos() {
    if (hall.preloaded) return;
    hall.preloaded = true;
    for (let i = 0; i < PHOTO_FILES.length; i++) {
      const img = new Image();
      img.src = PHOTO_BASE + PHOTO_FILES[i] + '.png';
    }
    const duo = new Image();
    duo.src = PHOTO_BASE + PHOTO_DUO;
  }

  // Показ зала под полностью чёрным экраном (очередь прячется).
  function showHall() {
    const el = api.els;
    document.body.classList.add('ep2-location');
    document.body.classList.remove('ep2-walk');
    if (el.queue) {
      el.queue.classList.remove('show', 'done', 'at-entrance');
      el.queue.setAttribute('aria-hidden', 'true');
    }
    hall.shown = true;
    hall.looking = false;
    if (el.hallFrame) el.hallFrame.classList.remove('live');
    hideHallHint();
    setHallCaption('', '', false);
    if (el.hall) {
      el.hall.classList.add('instant', 'show');
      el.hall.setAttribute('aria-hidden', 'false');
      void el.hall.offsetWidth;
      el.hall.classList.remove('instant');
    }
    preloadPhotos();
  }

  function resetHall() {
    const el = api.els;
    hall.shown = false;
    hall.heroX = HALL_ENTER.vanya;
    hall.dir = 1;
    hall.moving = false;
    hall.looking = false;
    document.body.classList.remove('ep2-walk', 'ep2-photo');
    if (el.fade) el.fade.classList.remove('show');
    if (el.hall) {
      el.hall.classList.add('instant');
      el.hall.classList.remove('show', 'entering');
      el.hall.setAttribute('aria-hidden', 'true');
    }
    if (el.hallFrame) el.hallFrame.classList.remove('live');
    hideHallHint();
    setHallCaption('', '', false);
    clearPhotoRevealTimer();
    hidePhotoReveal();
    resetPhotoStage();
    if (el.hall) {
      void el.hall.offsetWidth;
      el.hall.classList.remove('instant');
    }
  }

  // Экран темнеет на 3 секунды; в этот момент включается «Bio-Mechanical Core».
  function beginHallFade() {
    if (api.phase === 'fadeHall' || api.phase === 'hallEnter' || api.phase === 'scene2' ||
        api.phase === 'walk' || api.phase === 'scene3' || api.phase === 'done') {
      return;
    }
    api.phase = 'fadeHall';
    const el = api.els;
    // Саундтрек выставки вместо «Line Outside» (зациклен, см. js/audio.js).
    if (N.audio && typeof N.audio.syncTrack === 'function') N.audio.syncTrack(TRACK_HALL);
    if (N.input) {
      if (typeof N.input.clearHeld === 'function') N.input.clearHeld();
      if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
    }
    if (el.fade) {
      el.fade.classList.remove('show');
      void el.fade.offsetWidth;
      el.fade.classList.add('show');
    }
    setTimer(afterHallBlack, FADE_TO_BLACK);
  }

  // Экран полностью чёрный: под ним очередь сменяется выставкой, пара у входа
  // «заходит» в зал; экран светлеет, затем стартует сцена 2.
  function afterHallBlack() {
    if (api.phase !== 'fadeHall') return;
    const el = api.els;
    showHall();
    api.phase = 'hallEnter';
    // 1) Под чёрным экраном — старт у входа и фокус кадра на входе.
    if (el.hall) el.hall.classList.add('instant');
    placeHallPair(HALL_START.vanya, HALL_START.ira);
    focusHallAt(HALL_START.vanya + HALL_FOCUS_DX, 0.5);
    if (el.hall) {
      void el.hall.offsetWidth;
      el.hall.classList.remove('instant');
    }
    // 2) Экран светлеет (CSS .ep2-fade: 1.3s ease) — проявляется выставка.
    setTimer(function () {
      if (el.fade) el.fade.classList.remove('show');
    }, 80);
    // 3) Пара заходит в зал: полоса ходьбы + переход позиций за HALL_WALK_IN.
    if (el.hall) el.hall.classList.add('entering');
    void (el.hall && el.hall.offsetWidth);
    setHallMoving(true, 1);
    placeHallPair(HALL_ENTER.vanya, HALL_ENTER.ira);
    focusHallAt(HALL_ENTER.vanya + HALL_FOCUS_DX, 0.5);
    setTimer(onHallEntered, HALL_WALK_IN);
  }

  // Пара зашла в зал и остановилась: сцена 2 (или ветка сохранения).
  function onHallEntered() {
    if (api.phase !== 'hallEnter') return;
    const el = api.els;
    if (el.hall) el.hall.classList.remove('entering');
    hall.dir = 1;
    setHallMoving(false, 1);
    placeHallPair(HALL_ENTER.vanya, HALL_ENTER.ira);
    focusHallAt(HALL_ENTER.vanya + HALL_FOCUS_DX, 0.5);

    const vn = N.vn;
    const story = N.dialogStory2;
    if (!vn || !story || typeof vn.start !== 'function') { beginHallWalk(); return; }
    // Ветки сохранения: сцены 2–3 уже пройдены — не повторяем диалоги.
    if (typeof vn.hasDone === 'function' && vn.hasDone(SCENE3_ID)) { hallDone(); return; }
    if (typeof vn.hasDone === 'function' && vn.hasDone(SCENE2_ID)) { beginHallWalk(); return; }
    const ok = vn.start(SCENE2_ID, story, onSceneDone);
    if (!ok) { beginHallWalk(); return; }
    api.phase = 'scene2';
    hall.looking = false;
  }

  // После сцены 2: игрок сам ведёт пару вглубь зала до конструкции.
  function beginHallWalk() {
    if (api.phase === 'done' || api.phase === 'scene3') return;
    const el = api.els;
    api.phase = 'walk';
    hall.dir = 1;
    if (el.hall) el.hall.classList.remove('entering');
    if (el.hallFrame) el.hallFrame.classList.add('live');
    setHallMoving(false, 1);
    placeHallPair(HALL_ENTER.vanya, HALL_ENTER.ira);
    focusHallAt(HALL_ENTER.vanya + HALL_FOCUS_DX, 0.5);
    document.body.classList.add('ep2-walk');
    if (el.hall) el.hall.setAttribute('aria-hidden', 'false');
    setHallHintText(false);
    setHallCaption('Выставка', 'Идите вглубь зала', true);
    if (el.hallHint) el.hallHint.classList.add('show');
    if (N.input) {
      if (typeof N.input.clearHeld === 'function') N.input.clearHeld();
      if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
    }
  }

  // Кадр для ходьбы по залу (вызывается из world.update, пока эпизод 2 открыт).
  // Ходим в двух фазах: walk — ведём пару к конструкции (старт сцены 3 на
  // HALL_TRIGGER_X); done — свободная прогулка после сцены 3 и подписи
  // «Выставка» в обе стороны (HALL_MIN_X..HALL_ROAM_MAX_X), уже
  // без повторного запуска сцены 3.
  function update(dt) {
    const roaming = api.phase === 'done';
    if ((api.phase !== 'walk' && !roaming) || !hall.shown) return;
    if (!isFinite(dt) || dt <= 0) return;
    const vec = (N.input && typeof N.input.getVector === 'function') ? N.input.getVector() : null;
    let x = vec ? vec.x : 0;
    if (Math.abs(x) < 0.15) x = 0;
    const moving = !!x;
    if (roaming && moving) hideHallHint();
    if (moving) {
      const dir = x > 0 ? 1 : -1;
      hall.dir = dir;
      hall.heroX += x * HALL_SPEED * dt;
      if (hall.heroX < HALL_MIN_X) hall.heroX = HALL_MIN_X;
      if (roaming) {
        if (hall.heroX > HALL_ROAM_MAX_X) hall.heroX = HALL_ROAM_MAX_X;
        // Дошли до правого края зала — начинается эпизод 3.
        if (hall.heroX >= HALL_EP3_X) {
          hall.heroX = HALL_EP3_X;
          setHallMoving(false, hall.dir);
          applyHallWalkPositions();
          focusHallAt(hall.heroX + HALL_FOCUS_DX, 0.5);
          startEpisode3();
          return;
        }
      } else if (hall.heroX >= HALL_TRIGGER_X) {
        hall.heroX = HALL_TRIGGER_X;
        setHallMoving(false, hall.dir);
        applyHallWalkPositions();
        startScene3();
        return;
      }
    }
    setHallMoving(moving, hall.dir);
    applyHallWalkPositions();
    focusHallAt(hall.heroX + HALL_FOCUS_DX, 0.5);
  }

  // Пара дошла до конструкции — сцена 3 с фото-стикерами и анимациями.
  function startScene3() {
    if (api.phase !== 'walk') return;
    const el = api.els;
    api.phase = 'scene3';
    document.body.classList.remove('ep2-walk');
    document.body.classList.add('ep2-photo');
    if (el.hallFrame) el.hallFrame.classList.remove('live');
    if (el.hall) el.hall.classList.remove('entering');
    hall.dir = 1;
    setHallMoving(false, 1);
    hideHallHint();
    setHallCaption('', '', false);
    placeHallPair(HALL_PHOTO.vanya, HALL_PHOTO.ira);
    focusHallAt(HALL_PHOTO.vanya + HALL_FOCUS_DX, 0.5);
    resetPhotoStage();
    if (N.input) {
      if (typeof N.input.clearHeld === 'function') N.input.clearHeld();
      if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
    }
    const vn = N.vn;
    const story = N.dialogStory2;
    const ok = !!(vn && story && typeof vn.start === 'function' &&
      vn.start(SCENE3_ID, story, onSceneDone));
    if (!ok) hallDone();
  }

  // Финал эпизода 2 на выставке: подпись «Выставка» (без подзаголовка)
  // и свободная прогулка пары по залу (те же управление, анимация ходьбы и
  // слежение камеры, что в фазе walk, но без триггера сцены 3).
  function hallDone() {
    const el = api.els;
    api.phase = 'done';
    document.body.classList.remove('ep2-photo');
    document.body.classList.add('ep2-walk');
    if (el.hallFrame) el.hallFrame.classList.add('live');
    if (el.hall) el.hall.classList.remove('entering');
    hall.dir = 1;
    setHallMoving(false, 1);
    placeHallPair(HALL_PHOTO.vanya, HALL_PHOTO.ira);
    focusHallAt(HALL_PHOTO.vanya + HALL_FOCUS_DX, 0.5);
    setHallCaption('Выставка', '', true);
    setHallHintText(true);
    if (el.hallHint) el.hallHint.classList.add('show');
    scheduleHallHintAutoHide();
    if (el.hall) el.hall.setAttribute('aria-hidden', 'false');
    if (N.input) {
      if (typeof N.input.clearHeld === 'function') N.input.clearHeld();
      if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
    }
  }

  // Пара дошла до правого края зала (фаза done): зал уступает эпизоду 3.
  // Эпизод 2 остаётся active (мир по-прежнему заморожен, HUD и кнопки мира
  // скрыты), но фаза становится 'ep3' — ходьба по залу и подсказки выключены;
  // чёрный экран, печать «26.07.2026 / Лето жара и...» → «Друзья», саундтрек
  // «Pixel Morning» и карта с диалогом — в js/episode3.js.
  function startEpisode3() {
    if (api.phase !== 'done') return false;
    api.phase = 'ep3';
    document.body.classList.remove('ep2-walk');
    if (api.els.hallFrame) api.els.hallFrame.classList.remove('live');
    if (api.els.hall) api.els.hall.classList.remove('entering');
    hall.dir = 1;
    setHallMoving(false, 1);
    hideHallHint();
    setHallCaption('', '', false);
    if (N.input) {
      if (typeof N.input.clearHeld === 'function') N.input.clearHeld();
      if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
    }
    if (N.episode3 && typeof N.episode3.start === 'function') return N.episode3.start();
    return false;
  }

  // ----- Фото-сцена (сцена 3): стикеры, вспышка, полароиды ----------------

  function photoSrc(key) {
    return PHOTO_BASE + key + '.png';
  }

  function applyPhotoRatio(img) {
    if (!img) return;
    const h = img.naturalHeight || 0;
    if (h > 0) img.style.setProperty('--k', (h / PHOTO_REF_H).toFixed(4));
  }

  function setSlotImage(slot, img, key) {
    if (!slot || !img) return;
    const cur = img.getAttribute('data-key') || '';
    if (!key) {
      slot.classList.remove('has', 'pop', 'stepped', 'stepped-left', 'turned');
      img.removeAttribute('data-key');
      img.style.visibility = 'hidden';
      return;
    }
    slot.classList.add('has');
    if (cur === key) return; // та же фигурка — не перезапускаем анимацию и шаг
    slot.classList.remove('pop', 'stepped', 'stepped-left', 'turned');
    img.setAttribute('data-key', key);
    img.style.visibility = '';
    img.src = photoSrc(key);
    applyPhotoRatio(img);
    img.onload = function () { applyPhotoRatio(img); };
    void slot.offsetWidth;
    slot.classList.add('pop');
  }

  function setPhotoPose(pose) {
    const el = api.els;
    if (!pose || !el.photoStage) return;
    if (pose.single) {
      el.photoStage.classList.add('pair-mode');
      setSlotImage(el.slotLeft, el.photoLeft, null);
      setSlotImage(el.slotRight, el.photoRight, null);
      const img = el.photoPair;
      if (!img) return;
      const cur = img.getAttribute('data-key') || '';
      if (cur === pose.single) return;
      img.setAttribute('data-key', pose.single);
      img.src = photoSrc(pose.single);
      if (el.slotPair) {
        el.slotPair.classList.add('has');
        el.slotPair.classList.remove('pop');
        void el.slotPair.offsetWidth;
        el.slotPair.classList.add('pop');
      }
    } else {
      el.photoStage.classList.remove('pair-mode');
      const pimg = el.photoPair;
      if (pimg) {
        pimg.removeAttribute('data-key');
        pimg.removeAttribute('src');
      }
      if (el.slotPair) el.slotPair.classList.remove('pop', 'has');
      setSlotImage(el.slotLeft, el.photoLeft, pose.left || null);
      setSlotImage(el.slotRight, el.photoRight, pose.right || null);
    }
  }

  function restartClass(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function triggerFlash() {
    restartClass(api.els.photoFlash, 'go');
  }

  // ----- Совместное фото после фотосессии (5 секунд и пропадает) ----------
  // #ep2-photo-reveal: присланное фото «Перекрывающиеся полароиды в неоновом
  // тумане» (assets/dialog/ep2/photo/photo_session.png, 1536×1024). Показывается
  // после закрытия сцены 3 (фотосессия закончилась) ровно на PHOTO_REVEAL_MS,
  // затем плавно гаснет (CSS 0.45 с) и вызывается hallDone() с подписью.

  function clearPhotoRevealTimer() {
    if (!hall.revealTimer) return;
    clearTimeout(hall.revealTimer);
    const idx = api.timers.indexOf(hall.revealTimer);
    if (idx !== -1) api.timers.splice(idx, 1);
    hall.revealTimer = null;
  }

  function hidePhotoReveal() {
    const el = api.els.photoReveal;
    if (!el) return;
    el.classList.remove('show');
    el.setAttribute('aria-hidden', 'true');
  }

  function showSessionPhoto() {
    const el = api.els;
    clearPhotoRevealTimer();
    if (!el.photoReveal) { hallDone(); return; }
    api.phase = 'photoReveal';
    document.body.classList.remove('ep2-walk');
    if (el.hallFrame) el.hallFrame.classList.remove('live');
    hideHallHint();
    if (N.input) {
      if (typeof N.input.clearHeld === 'function') N.input.clearHeld();
      if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
    }
    el.photoReveal.classList.remove('show');
    void el.photoReveal.offsetWidth;
    el.photoReveal.classList.add('show');
    el.photoReveal.setAttribute('aria-hidden', 'false');
    hall.revealTimer = setTimer(function () {
      hall.revealTimer = null;
      // 5 секунд прошло: фото плавно пропадает (CSS-переход), зал с подписью
      // «Выставка» (без подзаголовка) проявляется под гаснущим слоем.
      hidePhotoReveal();
      hallDone();
    }, PHOTO_REVEAL_MS);
  }

  function resetPhotoStage() {
    const el = api.els;
    if (el.photoStage) el.photoStage.classList.remove('pair-mode');
    setSlotImage(el.slotLeft, el.photoLeft, null);
    setSlotImage(el.slotRight, el.photoRight, null);
    if (el.photoPair) {
      el.photoPair.removeAttribute('data-key');
      el.photoPair.removeAttribute('src');
    }
    if (el.slotPair) el.slotPair.classList.remove('pop', 'has');
    if (el.photoFlash) el.photoFlash.classList.remove('go');
  }

  function applyPhotoLine(line) {
    const story = N.dialogStory2;
    const poses = (story && story.photoPoses) || {};
    const pose = poses[line.photo];
    if (pose) setPhotoPose(pose);
    const fx = line.fx;
    if (fx === 'step') {
      const s = api.els.slotRight;
      if (s) {
        s.classList.remove('stepped', 'stepped-left');
        void s.offsetWidth;
        s.classList.add('stepped');
      }
    } else if (fx === 'stepLeft') {
      const s = api.els.slotLeft;
      if (s) {
        s.classList.remove('stepped', 'stepped-left');
        void s.offsetWidth;
        s.classList.add('stepped-left');
      }
    } else if (fx === 'turn') {
      if (api.els.slotLeft) api.els.slotLeft.classList.add('turned');
    } else if (fx === 'snap1' || fx === 'snap2') {
      // Щелчок затвора: только вспышка; совместное фото появится после сцены.
      triggerFlash();
    }
  }

  // Хук VN: каждая показанная реплика/ремарка двигает локацию и сцену.
  function onStoryLine(line) {
    if (!line) return;
    // Сцена 1: ремарки управляют очередью.
    if (line.queue === 'lookback') {
      setLookback(true);
    } else if (line.queue === 'front') {
      setLookback(false);
    } else if (line.queue === 'advance') {
      setLookback(false);
      queueAdvance();
    }
    // Сцена 2: на ремарке камера зала переезжает к конструкции в центре,
    // на следующей реплике возвращается к паре.
    if (line.hall === 'look') {
      hall.looking = true;
      focusHallAt(HALL_LOOK_X, 0.5);
    } else if (hall.looking && api.phase === 'scene2') {
      hall.looking = false;
      focusHallAt(hall.heroX + HALL_FOCUS_DX, 0.5);
    }
    // Сцена 3: фото-стикеры, шаг/поворот и вспышка затвора.
    if (line.photo) applyPhotoLine(line);
  }

  function hideOverlay() {
    const el = api.els;
    if (!el.overlay) return;
    el.overlay.classList.remove('show', 'intro-out');
    el.overlay.setAttribute('aria-hidden', 'true');
  }

  // Запуск сцены 1 эпизода 2 (вызывается через BOOT_DELAY после начала
  // затухания чёрного экрана — как vn.scheduleBootStart в эпизоде 1).
  function startScene() {
    if (api.phase !== 'leaving') return false;
    const vn = N.vn;
    const story = N.dialogStory2;
    if (!vn || !story || typeof vn.start !== 'function') {
      placeAtEntrance();
      api.phase = 'scene';
      beginHallFade();
      return false;
    }
    // Сцена 1 уже пройдена (сохранение): не повторяем — сразу к выставке
    // (если пройдены и сцены 2–3, после затемнения будет финальная подпись).
    if (typeof vn.hasDone === 'function' && vn.hasDone(SCENE_ID)) {
      placeAtEntrance();
      api.phase = 'scene';
      beginHallFade();
      return false;
    }
    const ok = vn.start(SCENE_ID, story, onSceneDone);
    if (!ok) {
      placeAtEntrance();
      api.phase = 'scene';
      beginHallFade();
      return false;
    }
    api.phase = 'scene';
    return true;
  }

  // Сцены эпизода 2 закрылись (после затухания VN):
  //   ep2_scene1 → экран темнеет на 3 секунды и включается «Bio-Mechanical Core»;
  //   ep2_scene2 → игрок ведёт пару по залу к конструкции;
  //   ep2_scene3 → совместное фото на 5 секунд (showSessionPhoto), затем
  //                hallDone() — подпись «Выставка» (без подзаголовка).
  function onSceneDone(id) {
    if (id === SCENE_ID) {
      beginHallFade();
    } else if (id === SCENE2_ID) {
      beginHallWalk();
    } else if (id === SCENE3_ID) {
      showSessionPhoto();
    }
  }

  // Печать закончена (или пропущена кликом/Enter/Space/Escape в фазе hold):
  // затухание чёрного экрана → под ним локация очереди → сцена 1.
  function finish() {
    if (api.phase !== 'hold') return;
    clearTimers();
    const el = api.els;
    if (el.date) {
      el.date.textContent = DATE_TEXT;
      el.date.classList.remove('typing');
    }
    if (el.question) {
      el.question.textContent = QUESTION_TEXT;
      el.question.classList.remove('typing');
    }
    api.phase = 'leaving';

    // 1) Под чёрным экраном — первая локация эпизода 2 (очередь у павильона).
    showLocation();
    // 2) Чёрный экран уходит тем же классом и таймингом, что интро эпизода 1.
    if (el.overlay) el.overlay.classList.add('intro-out');
    // 3) Через BOOT_DELAY стартует сцена 1 (диалог проявляется под тающим экраном).
    setTimer(startScene, BOOT_DELAY);
    // 4) Через INTRO_OUT чёрный экран снимается совсем.
    setTimer(hideOverlay, INTRO_OUT);
  }

  function onKey(e) {
    if (api.phase !== 'hold' || e.repeat) return;
    const code = e.code;
    if (code !== 'Enter' && code !== 'Space' && code !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    finish();
  }

  function onClick() {
    if (api.phase === 'hold') finish();
  }

  function onResize() {
    if (api.phase === 'idle') return;
    if (hall.shown) {
      if (api.phase === 'scene2' && hall.looking) focusHallAt(HALL_LOOK_X, 0.5);
      else focusHallAt(hall.heroX + HALL_FOCUS_DX, 0.5);
      return;
    }
    if (!queue.started) return;
    if (queue.atEntrance) focusQueue(heroMid(QUEUE_END), QUEUE_FOCUS_Y);
    else focusQueue(heroMid(QUEUE_START), QUEUE_FOCUS_Y);
  }

  function init() {
    if (api.inited) return;
    const overlay = byId('ep2-intro-overlay');
    if (!overlay) return;
    api.inited = true;
    const el = api.els;
    el.overlay = overlay;
    el.date = byId('ep2-intro-date');
    el.question = byId('ep2-intro-question');
    el.queue = byId('ep2-queue');
    el.frame = byId('ep2-queue-frame');
    el.vanya = byId('ep2-actor-vanya');
    el.ira = byId('ep2-actor-ira');
    el.fade = byId('ep2-fade');
    el.hall = byId('ep2-hall');
    el.hallFrame = byId('ep2-hall-frame');
    el.hallVanya = byId('ep2-hall-vanya');
    el.hallIra = byId('ep2-hall-ira');
    el.hallCaption = byId('ep2-hall-caption');
    el.hallTitle = byId('ep2-hall-caption-title');
    el.hallText = byId('ep2-hall-caption-text');
    el.hallHint = byId('ep2-hall-hint');
    el.photoStage = byId('vn-photo-stage');
    el.slotLeft = byId('vn-photo-slot-left');
    el.slotRight = byId('vn-photo-slot-right');
    el.slotPair = byId('vn-photo-slot-pair');
    el.photoLeft = byId('vn-photo-left');
    el.photoRight = byId('vn-photo-right');
    el.photoPair = byId('vn-photo-pair');
    el.photoFlash = byId('vn-photo-flash');
    el.photoReveal = byId('ep2-photo-reveal');
    el.photoRevealImg = byId('ep2-photo-reveal-img');
    overlay.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onResize);
    if (N.dialogStory2) {
      N.dialogStory2.onLine = onStoryLine;
    }
    resetQueue();
  }

  // Запуск заставки: чёрный экран, печать даты и вопроса, трек «Line Outside».
  function start() {
    if (api.active) return true;
    init();
    if (!api.els.overlay) return false;

    api.active = true;
    api.typed = false;
    clearTimers();
    resetQueue();
    resetHall();

    // Саундтрек эпизода 2 вместо «Winter Slumber» (зациклен, см. js/audio.js).
    if (N.audio && typeof N.audio.syncTrack === 'function') N.audio.syncTrack(TRACK);
    // Мир замирает: сбрасываем удержания и одиночные нажатия.
    if (N.input) {
      if (typeof N.input.clearHeld === 'function') N.input.clearHeld();
      if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
    }

    const el = api.els;
    if (el.date) {
      el.date.textContent = '';
      el.date.classList.remove('typing');
    }
    if (el.question) {
      el.question.textContent = '';
      el.question.classList.remove('typing');
    }
    el.overlay.classList.remove('intro-out');
    el.overlay.classList.add('show');
    el.overlay.setAttribute('aria-hidden', 'false');
    api.phase = 'intro';

    setTimer(function () {
      // 1) «26.04.2026» — медленно, по символу.
      typeText(el.date, DATE_TEXT, DATE_SPEED, function () {
        // 2) Пауза и «Помнишь эту атмосферу?».
        setTimer(function () {
          typeText(el.question, QUESTION_TEXT, QUESTION_SPEED, function () {
            api.typed = true;
            if (api.phase !== 'intro') return;
            api.phase = 'hold';
            setTimer(finish, HOLD);
          });
        }, PAUSE);
      });
    }, FADE_IN);
    return true;
  }

  // Проверка «пара прошла через ворота забора»: лидер в створе ворот
  // chapter.exit (столбец забора x = exit.x, ряды дороги exit.y ± 2).
  function checkExit(world) {
    if (api.active) return true;
    if (!world || world.location !== 'rink') return false;
    const ch = world.chapter;
    if (!ch || ch.id !== 'test' || !ch.exit) return false;
    if (N.engine && N.engine.cutscene && N.engine.cutscene.active) return false;
    if (N.vn && (N.vn.active || N.vn.transitioning)) return false;
    if (world.pose || world.lock > 0) return false;
    const lead = world.leader;
    if (!lead) return false;

    const gateX = ch.exit.x * TILE;
    const gateTop = (ch.exit.y - GATE_ROWS) * TILE;
    const gateBottom = (ch.exit.y + GATE_ROWS) * TILE;
    if (lead.x < gateX || lead.y < gateTop || lead.y >= gateBottom) return false;
    return start();
  }

  api.init = init;
  api.start = start;
  api.checkExit = checkExit;
  api.finish = finish;
  api.update = update;
  api.beginHallFade = beginHallFade;
  api.startScene3 = startScene3;
  api.startEpisode3 = startEpisode3;
  api.isActive = function () { return api.active; };
  api.isAtEntrance = function () { return queue.atEntrance; };
  api.isHallShown = function () { return hall.shown; };
  // Границы свободной прогулки по залу (фаза done) — для QA-проверок.
  api.HALL_MIN_X = HALL_MIN_X;
  api.HALL_ROAM_MAX_X = HALL_ROAM_MAX_X;
  api.HALL_ROAM_HINT_MS = HALL_ROAM_HINT_MS;
  api.HALL_EP3_X = HALL_EP3_X;

  N.episode2 = api;
  init();
})();
