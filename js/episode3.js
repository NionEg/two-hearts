(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // ===== Эпизод 3 «Лето»: из зала выставки — тёмные экраны, карта «Дом» и диалоги =====
  // 1. Когда в финале эпизода 2 (js/episode2.js, фаза done — пара свободно ходит
  //    по залу после сцены 3 и подписи «Выставка»)
  //    герои доходят до правого края зала (HALL_EP3_X = 0.900), вызывается
  //    N.episode3.start().
  // 2. Первый чёрный экран (#ep3-intro-overlay): посимвольная печать
  //    «26.07.2026» (DATE_SPEED = 150 мс/символ) и «Лето жара и...»
  //    (SUB_SPEED = 100 мс/символ) — та же логика, что у заставок эпизодов 1–2.
  // 3. Один тёмный экран сменяет другой: текст первого гаснет (SWITCH_MS),
  //    появляется второй экран и печатается «Друзья». В момент появления
  //    второго экрана запускается зацикленный саундтрек «Pixel Morning»
  //    (assets/audio/pixel_morning.mp3, N.audio.syncTrack). До этого момента
  //    продолжает звучать трек зала «Bio-Mechanical Core».
  // 4. После паузы HOLD (или клика/Enter/Space/Escape в фазе hold) чёрный
  //    экран тает (INTRO_OUT = 950 мс): под ним появляется карта — комната
  //    «Уютная пиксельная спальня с медалями» (#ep3-map, assets/bg/ep3_bedroom.png
  //    1672×941) — и через BOOT_DELAY стартует сцена 1 (N.dialogStory3,
  //    ep3_scene1, 43 реплики по «Диалог/Episode 3/scene 1.txt»).
  // 5. Диалог идёт в летнем режиме VN (#vn-overlay.vn-summer): Ваня слева,
  //    Ира справа, оба над окном диалога, лицом друг к другу; их позы-эмоции
  //    меняются по mood реплики (кадры из присланной гифки, 8 шт.,
  //    assets/dialog/ep3/, нарезка tools/ep3_sprites.py). Новые герои
  //    (Максим, Андрей) говорят в том же окне и подсвечиваются своими цветами
  //    (js/content/dialog3.js: speakers).
  //    Фото-момент (реплики 12–22): на репликах 12–15 («сделаем фотку перед
  //    выходом» … «я тоже должен нормально выглядеть») герои ещё просто
  //    разговаривают — две летние фигурки по mood; с реплики 16 «Всё, иди
  //    сюда!» и до 19 вместо двух фигурок по центру — пара одной картинкой
  //    БЕЗ ФОНА (assets/dialog/ep3/pair_kiss.png, поле pose → класс
  //    action-mode, это делает js/vn.js); на репликах 17 («Улыбочку!») и 19 («Хорошо,
  //    фотографируемся ещё раз!») вспышка затвора (#vn-summer-flash, хук fx:
  //    snap1/snap2 — onStoryLine ниже); на репликах 20–22 («Вот! Эта
  //    получилась намного лучше!» …) — полароид БЕЗ ФОНА (polaroid.png, поле
  //    snapshot → класс photo-mode и слой #vn-summer-photo). Картинки режет
  //    tools/ep3_photo.py из присланных polaroid_source.png и pair_kiss_source.png.
  // 6. После сцены 1 карта на короткую паузу остаётся (MAP_PAUSE = 1600 мс):
  //    пара в летних образах стоит в комнате, вверху слева — подпись «Дом»
  //    (#ep3-caption, без подзаголовка). Затем карта уходит под чёрный
  //    экран БЕЗ НАДПИСЕЙ (#ep3-intro-overlay, только чёрный фон): когда
  //    экран стал чёрным (FADE_IN), включается зацикленный саундтрек
  //    «Sunny Stroll» (assets/audio/sunny_stroll.mp3, N.audio.syncTrack),
  //    экран держится BLACK_HOLD и тает (INTRO_OUT).
  // 7. Под тающим экраном показывается пиксельная остановка у станции
  //    «Канавинская» (#ep3-metro, assets/bg/ep3_metro_stop.png, 1671×941) и
  //    через BOOT_DELAY стартует сцена 2 (ep3_scene2, 22 реплики + 5 ремарок по
  //    «Диалог/Episode 3/scene 2.txt»). Диалог идёт в летнем VN на четырёх
  //    героев (класс vn-quartet у #vn-overlay): слева пара Ваня и Ира, справа
  //    пара Андрей и Настя (спрайты — PNG-лист 2×6, нарезка tools/ep3_friends.py).
  //    До ремарки «Через некоторое время в кадре появляются Андрей и Настя.»
  //    на сцене только Ваня и Ира (на звонке Андрею у Вани vanya_phone.png),
  //    затем появляются Андрей и Настя, и пары смотрят друг на друга.
  // 8. После сцены 2 остановка остаётся, вверху слева — подпись «Остановка у
  //    метро» (#ep3-metro-caption, без подзаголовка) на паузу SCENE_PAUSE =
  //    1600 мс; затем подпись гаснет и на той же остановке стартует сцена 3
  //    «Ожидание такси» (ep3_scene3, 15 реплик + 4 ремарки): тот же квартет
  //    (summerMode + quartetMode; Андрей и Настя видны с первой строки —
  //    friends: true на ремарке 0), Андрей заказывает такси.
  // 9. После сцены 3 — чёрное затемнение #ep3-fade (CUT_FADE = 380 мс), под
  //    ним показывается фон сцены 4 «Погрузка вещей» (#ep3-taxi,
  //    assets/bg/ep3_taxi_stop.png 1670×942 — жёлтое такси с открытым
  //    багажником у метро), затемнение тает и стартует сцена 4 (ep3_scene4,
  //    9 реплик + 6 ремарок) в том же квартете: Ваня укладывает сап и
  //    продукты, Андрей — полотенца и еду, Настя спрашивает про свои вещи.
  // 10. После сцены 4 — снова #ep3-fade (как [Затемнение экрана] из сценария),
  //    под ним — сцена 5 «Поездка» (#ep3-ride, анимированная гифка
  //    assets/bg/ep3_taxi_ride.gif 507×337, 9 кадров по 160 мс: вид из салона
  //    такси); экран стал чёрным (afterRideFade) — включается зацикленный
  //    «Sunny Drive» (assets/audio/sunny_drive.mp3, TRACK_RIDE — N.audio.syncTrack
  //    вместо «Sunny Stroll», 29.12.2026), затемнение тает и стартует
  //    ep3_scene5 (4 реплики + 2 ремарки) в режиме rideMode (класс vn-ride у
  //    #vn-overlay: спрайты героев скрыты, поверх гифки только окно диалога).
  //    После сцены 5 гифка продолжает идти, вверху слева — подпись «Поездка»
  //    (#ep3-ride-caption, без подзаголовка); «Sunny Drive» играет до неё.
  // 11. Сцена 6 «Остановка»: подпись «Поездка» держится SCENE_PAUSE = 1600 мс,
  //    затем #ep3-fade (CUT_FADE = 380 мс) → под чёрным экраном показывается
  //    пиксельная остановка в солнечный день (#ep3-stop, assets/bg/
  //    ep3_bus_stop.png 1672×941), включается зацикленный «Sunny Arrival»
  //    (assets/audio/sunny_arrival.mp3, N.audio.syncTrack вместо «Sunny
  //    Drive») и стартует ep3_scene6 (22 реплики + 4 ремарки по «Диалог/
  //    Episode 3/scene 6.txt») в том же квартете (summerMode + quartetMode;
  //    Андрей и Настя видны с первой строки — friends: true на ремарке 0).
  //    stopCarMode: true → класс vn-stopcar у #vn-overlay: вырезанное такси
  //    #vn-stop-car (assets/bg/ep3_taxi_car.png) ПОД спрайтами героев стоит у
  //    остановки с первого кадра сцены (без анимации подъезда; сдвинуто ближе
  //    к зрителю — низ скрыт за окном диалога) и уезжает влево на ремарке 5
  //    «Ребята выгружают вещи из машины. Ваня достаёт телефон и набирает
  //    Максима.» (fx: "carLeave" → leaveStopCar(), класс car-leaving → CSS
  //    vnStopCarOut). После сцены 6 на фоне остановки
  //    остаются подпись «Остановка» (#ep3-stop-caption, без подзаголовка) и
  //    квартет в позах последней ремарки (.ep3-stop-group, класс done).
  // 12. Переход в эпизод 4 «Поход в «Пятёрочку»» (30.12.2026): подпись
  //    «Остановка» с квартетом держится STOP_PAUSE = 1800 мс, затем
  //    beginStore() включает #ep3-fade (CUT_FADE = 380 мс); в afterStoreFade()
  //    экран уже чёрный — остановка скрывается, вызывается
  //    N.episode4.start() (под тем же чёрным экраном показывается вход в
  //    «Пятёрочку» и включается «Convenience Store Run»), затем #ep3-fade
  //    тает. Эпизод 3 остаётся в фазе storeLeaving.
  // Весь эпизод 3 идёт поверх замороженного мира: N.episode2.active остаётся
  // true (HUD, кнопки и стик мира скрыты, world.update не двигает пару).

  const DATE_TEXT = '26.07.2026';
  const SUB_TEXT = 'Лето жара и...';
  const TITLE_TEXT = 'Друзья';
  const TRACK = 'assets/audio/pixel_morning.mp3';
  const SCENE_ID = 'ep3_scene1';

  // Сцена 2 «Встреча у метро»: после сцены 1 — чёрный экран без надписей,
  // нужный только для смены саундтрека на зацикленный «Sunny Stroll».
  const SCENE2_ID = 'ep3_scene2';
  const TRACK2 = 'assets/audio/sunny_stroll.mp3';
  const BLACK_HOLD = 2000;  // мс — пауза на пустом чёрном экране после смены трека

  // Сцены 3–4 эпизода 3 (продолжает звучать «Sunny Stroll»):
  //   ep3_scene3 «Ожидание такси» — на остановке (#ep3-metro), пауза после
  //     подписи «Остановка у метро» (SCENE_PAUSE = 1600 мс);
  //   ep3_scene4 «Погрузка вещей» — такси у метро (#ep3-taxi);
  // Сцена 5 «Поездка» — салон такси (#ep3-ride, анимированная гифка), режим
  // rideMode (класс vn-ride у #vn-overlay); с 29.12.2026 у неё свой саундтрек
  // «Sunny Drive» (assets/audio/sunny_drive.mp3, TRACK_RIDE), включается под
  // чёрным #ep3-fade в afterRideFade() вместо «Sunny Stroll».
  const SCENE3_ID = 'ep3_scene3';
  const SCENE4_ID = 'ep3_scene4';
  const SCENE5_ID = 'ep3_scene5';
  const TRACK_RIDE = 'assets/audio/sunny_drive.mp3';
  // Сцена 6 «Остановка» (после «Поездки»):
  //   ep3_scene6 «Остановка» — пиксельная остановка в солнечный день
  //     (#ep3-stop, assets/bg/ep3_bus_stop.png), квартет и такси
  //     (#vn-stop-car, stopCarMode), которое стоит у остановки с первого кадра
  //     и уезжает на ремарке 5; саундтрек — зацикленный «Sunny Arrival»
  //     (assets/audio/sunny_arrival.mp3).
  const SCENE6_ID = 'ep3_scene6';
  const TRACK3 = 'assets/audio/sunny_arrival.mp3';
  const SCENE_PAUSE = 1600; // мс — пауза на подписях «Остановка у метро» / «Поездка» перед следующей сценой
  const CUT_FADE = 380;     // мс — чёрное затемнение #ep3-fade между сценами 3–6 (CSS 0.38s)
  const STORE_PAUSE = 1800; // мс — пауза на финальной подписи «Остановка» перед переходом в эпизод 4

  // Тайминги печати — как у заставок эпизодов 1–2 (js/episode2.js).
  const DATE_SPEED = 150;   // мс на символ — дата печатается медленно
  const SUB_SPEED = 100;    // мс на символ
  const FADE_IN = 450;      // ждём, пока экран станет чёрным
  const PAUSE = 520;        // пауза между датой и подзаголовком
  const HOLD = 1700;        // пауза после последней буквы экрана
  // Смена тёмного экрана: текст первого гаснет (CSS .ep3-intro-screen, 0.45 с).
  const SWITCH_MS = 500;

  // Переход к карте — тайминги эпизода 2.
  const INTRO_OUT = 950;    // fade-out чёрного экрана (как menu.finishIntro)
  const BOOT_DELAY = 380;   // пауза до старта сцены (как vn.scheduleBootStart)

  // Пауза на подписи «Дом» перед переходом к сцене 2.
  const MAP_PAUSE = 1600;

  const api = {
    DATE: DATE_TEXT,
    SUB: SUB_TEXT,
    TITLE: TITLE_TEXT,
    TRACK: TRACK,
    SCENE_ID: SCENE_ID,
    SCENE2_ID: SCENE2_ID,
    SCENE3_ID: SCENE3_ID,
    SCENE4_ID: SCENE4_ID,
    SCENE5_ID: SCENE5_ID,
    SCENE6_ID: SCENE6_ID,
    TRACK2: TRACK2,
    TRACK3: TRACK3,
    TRACK_RIDE: TRACK_RIDE,
    BLACK_HOLD: BLACK_HOLD,
    SCENE_PAUSE: SCENE_PAUSE,
    CUT_FADE: CUT_FADE,
    STORE_PAUSE: STORE_PAUSE,
    DATE_SPEED: DATE_SPEED,
    SUB_SPEED: SUB_SPEED,
    FADE_IN: FADE_IN,
    PAUSE: PAUSE,
    HOLD: HOLD,
    SWITCH_MS: SWITCH_MS,
    INTRO_OUT: INTRO_OUT,
    BOOT_DELAY: BOOT_DELAY,
    MAP_PAUSE: MAP_PAUSE,
    active: false,
    // idle | intro1 (печать даты и подзаголовка) | hold1 (первый экран готов) |
    // switch (первый экран гаснет, готовится второй) | intro2 (печать «Друзья») |
    // hold2 (второй экран готов) | leaving (переход к карте) | scene (диалог
    // сцены 1) | done (карта с подписью «Дом», идёт пауза MAP_PAUSE) |
    // metroFade (чёрный экран без надписей проявляется поверх карты) |
    // metroBlack (экран чёрный, без текста, играет «Sunny Stroll», пауза
    // BLACK_HOLD) | metroLeaving (переход к остановке) | metroScene (диалог
    // сцены 2) | metroDone (остановка с подписью «Остановка у метро», пауза
    // SCENE_PAUSE) | waitScene (диалог сцены 3 «Ожидание такси» на остановке) |
    // taxiFade (чёрное затемнение #ep3-fade перед сценой 4) | taxiLeaving
    // (затемнение тает, под ним такси у метро) | taxiScene (диалог сцены 4
    // «Погрузка вещей») | rideFade (чёрное затемнение перед сценой 5) |
    // rideLeaving (затемнение тает, под ним салон такси, играет «Sunny Drive») |
    // rideScene (диалог сцены 5 «Поездка», rideMode) | rideDone (гифка едет,
    // подпись «Поездка», пауза SCENE_PAUSE; «Sunny Drive» продолжает играть) |
    // stopFade (чёрное затемнение #ep3-fade перед сценой 6) |
    // stopLeaving (затемнение тает, под ним остановка #ep3-stop, играет «Sunny
    // Arrival») | stopScene (диалог сцены 6 «Остановка», stopCarMode) |
    // stopDone (остановка с подписью «Остановка» и квартетом, пауза
    // STORE_PAUSE) | storeFade (чёрное затемнение #ep3-fade перед эпизодом 4) |
    // storeLeaving (экран стал чёрным: остановка скрыта, N.episode4.start()
    // показывает вход в «Пятёрочку» и включает «Convenience Store Run»)
    phase: 'idle',
    typed: false,
    inited: false,
    timers: [],
    els: {}
  };

  // Состояние карты «Дом» (комната #ep3-map), остановки у метро (#ep3-metro),
  // такси у метро (#ep3-taxi), поездки в такси (#ep3-ride) и остановки в
  // солнечный день (#ep3-stop).
  const map = { shown: false };
  const metro = { shown: false };
  const taxi = { shown: false };
  const ride = { shown: false };
  const stop = { shown: false };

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

  // Посимвольная печать (та же логика, что typeText в js/episode2.js и js/menu.js).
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

  // ----- Карта «Дом» (комната) ---------------------------------------------

  function resetMap() {
    map.shown = false;
    const el = api.els;
    document.body.classList.remove('ep3-done');
    clearSummerFlash();
    if (el.map) {
      el.map.classList.add('instant');
      el.map.classList.remove('show', 'done');
      el.map.setAttribute('aria-hidden', 'true');
    }
    if (el.caption) el.caption.classList.remove('show');
  }

  // Показ карты под ещё непрозрачным чёрным экраном (без плавного проявления).
  function showMap() {
    const el = api.els;
    if (el.map) {
      el.map.classList.add('instant', 'show');
      el.map.classList.remove('done');
      el.map.setAttribute('aria-hidden', 'false');
      void el.map.offsetWidth;
      el.map.classList.remove('instant');
    }
    map.shown = true;
  }

  // Сцена 1 закрылась (или уже пройдена): карта остаётся, пара в летних
  // образах стоит в комнате, вверху слева — «Дом» (#ep3-caption.no-sub).
  // Через MAP_PAUSE карта уходит под чёрный экран без надписей — смена
  // саундтрека на «Sunny Stroll» и переход к сцене 2.
  function mapDone() {
    const el = api.els;
    api.phase = 'done';
    document.body.classList.add('ep3-done');
    if (el.map) {
      el.map.classList.add('done');
      el.map.setAttribute('aria-hidden', 'false');
    }
    if (el.caption) el.caption.classList.add('show');
    if (N.input) {
      if (typeof N.input.clearHeld === 'function') N.input.clearHeld();
      if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
    }
    setTimer(beginMetroBlack, MAP_PAUSE);
  }

  // ----- Остановка у метро (фон сцены 2, #ep3-metro) ------------------------

  function resetMetro() {
    metro.shown = false;
    const el = api.els;
    document.body.classList.remove('ep3-metro-done');
    if (el.metro) {
      el.metro.classList.add('instant');
      el.metro.classList.remove('show', 'done');
      el.metro.setAttribute('aria-hidden', 'true');
    }
    if (el.metroCaption) el.metroCaption.classList.remove('show');
  }

  // Показ остановки под ещё непрозрачным чёрным экраном (без плавного
  // проявления); карта «Дом» при этом сразу скрывается.
  function showMetro() {
    const el = api.els;
    if (el.map) {
      el.map.classList.add('instant');
      el.map.classList.remove('show', 'done');
      el.map.setAttribute('aria-hidden', 'true');
    }
    if (el.caption) el.caption.classList.remove('show');
    document.body.classList.remove('ep3-done');
    if (el.metro) {
      el.metro.classList.add('instant', 'show');
      el.metro.classList.remove('done');
      el.metro.setAttribute('aria-hidden', 'false');
      void el.metro.offsetWidth;
      el.metro.classList.remove('instant');
    }
    metro.shown = true;
  }

  // Сцена 2 закрылась (или уже пройдена): остановка остаётся, вверху слева —
  // подпись «Остановка у метро» (#ep3-metro-caption.no-sub) на паузу
  // SCENE_PAUSE = 1600 мс, затем подпись гаснет и стартует сцена 3
  // «Ожидание такси» (beginWaiting). clearTimers() здесь не вызывается:
  // иначе при быстром пропуске сцены 2 отменялся бы таймер hideOverlay(),
  // и чёрный экран перехода со сцены 1 остался бы поверх остановки.
  function metroDone() {
    const el = api.els;
    api.phase = 'metroDone';
    document.body.classList.add('ep3-metro-done');
    if (el.metro) {
      el.metro.classList.add('show', 'done');
      el.metro.setAttribute('aria-hidden', 'false');
    }
    if (el.metroCaption) el.metroCaption.classList.add('show');
    if (N.input) {
      if (typeof N.input.clearHeld === 'function') N.input.clearHeld();
      if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
    }
    setTimer(beginWaiting, SCENE_PAUSE);
  }

  // ----- Сцены 3–5: «Ожидание такси» → «Погрузка вещей» → «Поездка» -------

  // Запуск сцены истории по id; true — диалог открыт (фаза phase), false —
  // сцена уже пройдена (сохранение) или движок диалога недоступен.
  function startSceneById(id, phase, cb) {
    const vn = N.vn;
    const story = N.dialogStory3;
    if (!vn || !story || typeof vn.start !== 'function') return false;
    if (typeof vn.hasDone === 'function' && vn.hasDone(id)) return false;
    const ok = vn.start(id, story, cb);
    if (!ok) return false;
    api.phase = phase;
    return true;
  }

  // Сцена 3 «Ожидание такси»: после паузы на подписи «Остановка у метро»
  // подпись гаснет, на той же остановке (#ep3-metro) открывается ep3_scene3
  // (квартет: Андрей и Настя видны с первой строки — friends: true на ней).
  function beginWaiting() {
    if (api.phase !== 'metroDone') return;
    const el = api.els;
    if (el.metroCaption) el.metroCaption.classList.remove('show');
    if (!startSceneById(SCENE3_ID, 'waitScene', onSceneDone3)) cutToTaxi();
  }

  function onSceneDone3(id) {
    if (id === SCENE3_ID) cutToTaxi();
  }

  // ----- Слой «Такси у метро» (фон сцены 4, #ep3-taxi) ----------------------

  function resetTaxi() {
    taxi.shown = false;
    const el = api.els;
    if (el.taxi) {
      el.taxi.classList.add('instant');
      el.taxi.classList.remove('show', 'done');
      el.taxi.setAttribute('aria-hidden', 'true');
    }
  }

  // Показ такси под непрозрачным чёрным затемнением (#ep3-fade): карта и
  // остановка скрываются, подпись остановки убирается.
  function showTaxi() {
    const el = api.els;
    if (el.map) {
      el.map.classList.add('instant');
      el.map.classList.remove('show', 'done');
      el.map.setAttribute('aria-hidden', 'true');
    }
    if (el.caption) el.caption.classList.remove('show');
    if (el.metro) {
      el.metro.classList.add('instant');
      el.metro.classList.remove('show', 'done');
      el.metro.setAttribute('aria-hidden', 'true');
    }
    if (el.metroCaption) el.metroCaption.classList.remove('show');
    if (el.ride) {
      el.ride.classList.add('instant');
      el.ride.classList.remove('show', 'done');
      el.ride.setAttribute('aria-hidden', 'true');
    }
    if (el.rideCaption) el.rideCaption.classList.remove('show');
    if (el.stop) {
      el.stop.classList.add('instant');
      el.stop.classList.remove('show', 'done');
      el.stop.setAttribute('aria-hidden', 'true');
    }
    if (el.stopCaption) el.stopCaption.classList.remove('show');
    document.body.classList.remove('ep3-done', 'ep3-metro-done');
    if (el.taxi) {
      el.taxi.classList.add('instant', 'show');
      el.taxi.classList.remove('done');
      el.taxi.setAttribute('aria-hidden', 'false');
      void el.taxi.offsetWidth;
      el.taxi.classList.remove('instant');
    }
    map.shown = false;
    metro.shown = false;
    taxi.shown = true;
    ride.shown = false;
    stop.shown = false;
  }

  // ----- Слой «Поездка» (фон сцены 5, #ep3-ride, анимированная гифка) -------

  function resetRide() {
    ride.shown = false;
    const el = api.els;
    if (el.ride) {
      el.ride.classList.add('instant');
      el.ride.classList.remove('show', 'done');
      el.ride.setAttribute('aria-hidden', 'true');
    }
    if (el.rideCaption) el.rideCaption.classList.remove('show');
  }

  // Показ салона такси под непрозрачным чёрным затемнением (#ep3-fade):
  // карта, остановка и такси у метро скрываются.
  function showRide() {
    const el = api.els;
    if (el.map) {
      el.map.classList.add('instant');
      el.map.classList.remove('show', 'done');
      el.map.setAttribute('aria-hidden', 'true');
    }
    if (el.caption) el.caption.classList.remove('show');
    if (el.metro) {
      el.metro.classList.add('instant');
      el.metro.classList.remove('show', 'done');
      el.metro.setAttribute('aria-hidden', 'true');
    }
    if (el.metroCaption) el.metroCaption.classList.remove('show');
    if (el.taxi) {
      el.taxi.classList.add('instant');
      el.taxi.classList.remove('show', 'done');
      el.taxi.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('ep3-done', 'ep3-metro-done');
    if (el.ride) {
      el.ride.classList.add('instant', 'show');
      el.ride.classList.remove('done');
      el.ride.setAttribute('aria-hidden', 'false');
      void el.ride.offsetWidth;
      el.ride.classList.remove('instant');
    }
    if (el.rideCaption) el.rideCaption.classList.remove('show');
    if (el.stop) {
      el.stop.classList.add('instant');
      el.stop.classList.remove('show', 'done');
      el.stop.setAttribute('aria-hidden', 'true');
    }
    if (el.stopCaption) el.stopCaption.classList.remove('show');
    map.shown = false;
    metro.shown = false;
    taxi.shown = false;
    ride.shown = true;
    stop.shown = false;
  }

  // Сброс чёрного затемнения между сценами 3–6 (в начале эпизода).
  function resetFade() {
    const el = api.els;
    if (!el.fade) return;
    el.fade.classList.add('instant');
    el.fade.classList.remove('show');
    void el.fade.offsetWidth;
    el.fade.classList.remove('instant');
  }

  // [Смена кадра] после сцены 3: экран темнеет (#ep3-fade.show за CUT_FADE),
  // затем под чёрным экраном остановка сменяется такси у метро (afterTaxiFade).
  function cutToTaxi() {
    clearTimers();
    const el = api.els;
    api.phase = 'taxiFade';
    if (el.metroCaption) el.metroCaption.classList.remove('show');
    if (!el.fade) { afterTaxiFade(); return; }
    el.fade.classList.remove('instant');
    el.fade.classList.add('show');
    setTimer(afterTaxiFade, CUT_FADE);
  }

  // Экран стал чёрным: показываем такси у метро, снимаем затемнение (оно тает
  // за CUT_FADE) и сразу открываем ep3_scene4 «Погрузка вещей» под тающим
  // экраном. Если сцена уже пройдена — сразу к сцене 5.
  function afterTaxiFade() {
    if (api.phase !== 'taxiFade') return;
    clearTimers();
    const el = api.els;
    showTaxi();
    api.phase = 'taxiLeaving';
    if (el.fade) el.fade.classList.remove('show');
    if (!startSceneById(SCENE4_ID, 'taxiScene', onSceneDone4)) cutToRide();
  }

  function onSceneDone4(id) {
    if (id === SCENE4_ID) cutToRide();
  }

  // [Затемнение экрана] после сцены 4: экран темнеет, затем под чёрным
  // экраном такси сменяется салоном такси (afterRideFade) и стартует ep3_scene5.
  function cutToRide() {
    clearTimers();
    const el = api.els;
    api.phase = 'rideFade';
    if (el.metroCaption) el.metroCaption.classList.remove('show');
    if (!el.fade) { afterRideFade(); return; }
    el.fade.classList.remove('instant');
    el.fade.classList.add('show');
    setTimer(afterRideFade, CUT_FADE);
  }

  // Экран стал чёрным: показываем салон такси (#ep3-ride, гифка «Поездка»),
  // переключаем саундтрек на зацикленный «Sunny Drive» (assets/audio/
  // sunny_drive.mp3, 29.12.2026 — вместо «Sunny Stroll»), снимаем затемнение
  // и открываем ep3_scene5 в режиме rideMode (rideScene). Если сцена уже
  // пройдена — сразу подпись «Поездка» (rideDone; «Sunny Drive» уже играет).
  function afterRideFade() {
    if (api.phase !== 'rideFade') return;
    clearTimers();
    const el = api.els;
    showRide();
    if (N.audio && typeof N.audio.syncTrack === 'function') N.audio.syncTrack(TRACK_RIDE);
    api.phase = 'rideLeaving';
    if (el.fade) el.fade.classList.remove('show');
    if (!startSceneById(SCENE5_ID, 'rideScene', onSceneDone5)) rideDone();
  }

  function onSceneDone5(id) {
    if (id === SCENE5_ID) rideDone();
  }

  // Сцена 5 закрылась (или уже пройдена): гифка поездки продолжает идти,
  // вверху слева — подпись «Поездка» (#ep3-ride-caption.no-sub) на паузу
  // SCENE_PAUSE = 1600 мс, затем cutToStop() — затемнение и переход к сцене 6
  // «Остановка».
  function rideDone() {
    clearTimers();
    api.phase = 'rideDone';
    const el = api.els;
    if (el.ride) {
      el.ride.classList.add('show', 'done');
      el.ride.setAttribute('aria-hidden', 'false');
    }
    if (el.rideCaption) el.rideCaption.classList.add('show');
    if (N.input) {
      if (typeof N.input.clearHeld === 'function') N.input.clearHeld();
      if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
    }
    setTimer(cutToStop, SCENE_PAUSE);
  }

  // ----- Сцена 6 «Остановка»: фон #ep3-stop, такси уезжает ------------------

  function resetStop() {
    stop.shown = false;
    const el = api.els;
    if (el.stop) {
      el.stop.classList.add('instant');
      el.stop.classList.remove('show', 'done');
      el.stop.setAttribute('aria-hidden', 'true');
    }
    if (el.stopCaption) el.stopCaption.classList.remove('show');
  }

  // Показ остановки под непрозрачным чёрным затемнением (#ep3-fade): карта,
  // остановка у метро, такси и салон скрываются вместе с подписями; здесь же
  // под чёрным экраном включается «Sunny Arrival» (вместо «Sunny Drive»).
  function showStop() {
    const el = api.els;
    if (el.map) {
      el.map.classList.add('instant');
      el.map.classList.remove('show', 'done');
      el.map.setAttribute('aria-hidden', 'true');
    }
    if (el.caption) el.caption.classList.remove('show');
    if (el.metro) {
      el.metro.classList.add('instant');
      el.metro.classList.remove('show', 'done');
      el.metro.setAttribute('aria-hidden', 'true');
    }
    if (el.metroCaption) el.metroCaption.classList.remove('show');
    if (el.taxi) {
      el.taxi.classList.add('instant');
      el.taxi.classList.remove('show', 'done');
      el.taxi.setAttribute('aria-hidden', 'true');
    }
    if (el.ride) {
      el.ride.classList.add('instant');
      el.ride.classList.remove('show', 'done');
      el.ride.setAttribute('aria-hidden', 'true');
    }
    if (el.rideCaption) el.rideCaption.classList.remove('show');
    document.body.classList.remove('ep3-done', 'ep3-metro-done');
    if (el.stop) {
      el.stop.classList.add('instant', 'show');
      el.stop.classList.remove('done');
      el.stop.setAttribute('aria-hidden', 'false');
      void el.stop.offsetWidth;
      el.stop.classList.remove('instant');
    }
    if (el.stopCaption) el.stopCaption.classList.remove('show');
    map.shown = false;
    metro.shown = false;
    taxi.shown = false;
    ride.shown = false;
    stop.shown = true;
  }

  // [Затемнение.] после подписи «Поездка»: экран темнеет (#ep3-fade.show за
  // CUT_FADE), затем под чёрным экраном салон сменяется остановкой
  // (afterStopFade).
  function cutToStop() {
    if (api.phase !== 'rideDone') return;
    clearTimers();
    const el = api.els;
    api.phase = 'stopFade';
    if (el.rideCaption) el.rideCaption.classList.remove('show');
    if (!el.fade) { afterStopFade(); return; }
    el.fade.classList.remove('instant');
    el.fade.classList.add('show');
    setTimer(afterStopFade, CUT_FADE);
  }

  // Экран стал чёрным: показываем остановку в солнечный день (#ep3-stop),
  // переключаем саундтрек на зацикленный «Sunny Arrival» (assets/audio/
  // sunny_arrival.mp3), снимаем затемнение и запускаем ep3_scene6
  // «Остановка» в квартете (stopScene). Если сцена уже пройдена (сохранение)
  // или движок диалога недоступен — сразу подпись «Остановка» (stopDone).
  function afterStopFade() {
    if (api.phase !== 'stopFade') return;
    clearTimers();
    const el = api.els;
    showStop();
    if (N.audio && typeof N.audio.syncTrack === 'function') N.audio.syncTrack(TRACK3);
    api.phase = 'stopLeaving';
    if (el.fade) el.fade.classList.remove('show');
    if (!startSceneById(SCENE6_ID, 'stopScene', onSceneDone6)) stopDone();
  }

  function onSceneDone6(id) {
    if (id === SCENE6_ID) stopDone();
  }

  // Сцена 6 закрылась (или уже пройдена): на фоне остановки остаются подпись
  // «Остановка» (#ep3-stop-caption.no-sub) и квартет в позах последней
  // ремарки (.ep3-stop-group, класс done у #ep3-stop). «Sunny Arrival»
  // продолжает играть. Через STORE_PAUSE = 1800 мс beginStore() затемняет
  // экран и передаёт управление эпизоду 4 (afterStoreFade).
  function stopDone() {
    clearTimers();
    api.phase = 'stopDone';
    const el = api.els;
    if (el.stop) {
      el.stop.classList.add('show', 'done');
      el.stop.setAttribute('aria-hidden', 'false');
    }
    if (el.stopCaption) el.stopCaption.classList.add('show');
    if (N.input) {
      if (typeof N.input.clearHeld === 'function') N.input.clearHeld();
      if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
    }
    setTimer(beginStore, STORE_PAUSE);
  }

  // Переход в эпизод 4 «Поход в «Пятёрочку»»: подпись «Остановка» гаснет,
  // экран темнеет (#ep3-fade.show за CUT_FADE), затем под чёрным экраном
  // остановка сменяется входом в магазин (afterStoreFade).
  function beginStore() {
    if (api.phase !== 'stopDone') return;
    clearTimers();
    const el = api.els;
    api.phase = 'storeFade';
    if (el.stopCaption) el.stopCaption.classList.remove('show');
    if (!el.fade) { afterStoreFade(); return; }
    el.fade.classList.remove('instant');
    el.fade.classList.add('show');
    setTimer(afterStoreFade, CUT_FADE);
  }

  // Экран стал чёрным: слои эпизода 3 (остановка, подпись, квартет) скрываются,
  // вызывается N.episode4.start() — под тем же чёрным экраном показывается вход
  // в «Пятёрочку», включается «Convenience Store Run» и стартует сцена 1
  // эпизода 4; затем #ep3-fade тает. Если эпизод 4 недоступен, остановка с
  // подписью возвращается (фаза stopDone).
  function afterStoreFade() {
    if (api.phase !== 'storeFade') return;
    clearTimers();
    const el = api.els;
    if (el.stopCaption) el.stopCaption.classList.remove('show');
    if (el.stop) {
      el.stop.classList.add('instant');
      el.stop.classList.remove('show', 'done');
      el.stop.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('ep3-done', 'ep3-metro-done');
    stop.shown = false;
    api.phase = 'storeLeaving';
    const started = !!(N.episode4 && typeof N.episode4.start === 'function' && N.episode4.start());
    if (!started) {
      if (el.stop) {
        el.stop.classList.add('instant', 'show', 'done');
        el.stop.setAttribute('aria-hidden', 'false');
      }
      if (el.stopCaption) el.stopCaption.classList.add('show');
      stop.shown = true;
      api.phase = 'stopDone';
    }
    if (el.fade) el.fade.classList.remove('show');
  }

  // Хук реплики fx: "carLeave" (ремарка 5 сцены 6 «Ребята выгружают вещи из
  // машины. Ваня достаёт телефон и набирает Максима.»): такси #vn-stop-car
  // уезжает влево — класс car-leaving у #vn-overlay запускает CSS-анимацию
  // vnStopCarOut (js/vn.js снимает класс при закрытии/старте сцены).
  function leaveStopCar() {
    const el = api.els;
    if (el.vnOverlay) el.vnOverlay.classList.add('car-leaving');
  }

  // ----- Чёрные экраны: «26.07.2026 / Лето жара и...» → «Друзья» -----------

  function runFirstScreen() {
    if (api.phase !== 'intro1') return;
    const el = api.els;
    // 1) «26.07.2026» — медленно, по символу.
    typeText(el.date, DATE_TEXT, DATE_SPEED, function () {
      if (api.phase !== 'intro1') return;
      // 2) Пауза и «Лето жара и...».
      setTimer(function () {
        if (api.phase !== 'intro1') return;
        typeText(el.sub, SUB_TEXT, SUB_SPEED, function () {
          if (api.phase !== 'intro1') return;
          api.phase = 'hold1';
          setTimer(nextScreen, HOLD);
        });
      }, PAUSE);
    });
  }

  // Первый тёмный экран готов (или пропущен кликом/Enter/Space/Escape):
  // его текст гаснет, затем появляется второй экран с «Друзья».
  function nextScreen() {
    if (api.phase !== 'hold1') return;
    clearTimers();
    const el = api.els;
    if (el.date) {
      el.date.textContent = DATE_TEXT;
      el.date.classList.remove('typing');
    }
    if (el.sub) {
      el.sub.textContent = SUB_TEXT;
      el.sub.classList.remove('typing');
    }
    api.phase = 'switch';
    if (el.first) el.first.classList.remove('show');
    setTimer(showSecondScreen, SWITCH_MS);
  }

  // Второй тёмный экран с надписью «Друзья»: с этого момента начинает
  // звучать зацикленный «Pixel Morning» (loop — в js/audio.js).
  function showSecondScreen() {
    if (api.phase !== 'switch') return;
    clearTimers();
    const el = api.els;
    if (N.audio && typeof N.audio.syncTrack === 'function') N.audio.syncTrack(TRACK);
    api.phase = 'intro2';
    if (el.second) el.second.classList.add('show');
    typeText(el.title, TITLE_TEXT, DATE_SPEED, function () {
      if (api.phase !== 'intro2') return;
      api.typed = true;
      api.phase = 'hold2';
      setTimer(finish, HOLD);
    });
  }

  // Печать «Друзья» закончена (или пропущена в фазе hold2): чёрный экран
  // тает, под ним — карта «Дом», затем стартует сцена 1.
  function finish() {
    if (api.phase !== 'hold2') return;
    clearTimers();
    const el = api.els;
    if (el.title) {
      el.title.textContent = TITLE_TEXT;
      el.title.classList.remove('typing');
    }
    api.phase = 'leaving';

    // 1) Под чёрным экраном — карта (комната с медалями).
    showMap();
    // 2) Чёрный экран уходит тем же классом и таймингом, что интро эпизода 1.
    if (el.overlay) el.overlay.classList.add('intro-out');
    // 3) Через BOOT_DELAY стартует сцена 1 (диалог проявляется под тающим экраном).
    setTimer(startScene, BOOT_DELAY);
    // 4) Через INTRO_OUT чёрный экран снимается совсем.
    setTimer(hideOverlay, INTRO_OUT);
  }

  function hideOverlay() {
    const el = api.els;
    if (!el.overlay) return;
    el.overlay.classList.remove('show', 'intro-out');
    el.overlay.setAttribute('aria-hidden', 'true');
    if (el.first) el.first.classList.remove('show');
    if (el.second) el.second.classList.remove('show');
  }

  // ----- Переход к сцене 2 «Встреча у метро»: чёрный экран без надписей -----
  // После подписи «Дом» карта уходит под чёрный экран (#ep3-intro-overlay),
  // на котором нет ни одной надписи: он нужен только для смены саундтрека.
  // Когда экран стал чёрным (FADE_IN), включается зацикленный «Sunny Stroll»
  // (assets/audio/sunny_stroll.mp3, N.audio.syncTrack), экран держится
  // BLACK_HOLD, затем тает (INTRO_OUT): под ним остановка (#ep3-metro) и
  // сцена 2 (ep3_scene2).

  // Гасит оба текстовых экрана заставки (после интро эпизода в них остаются
  // строки «26.07.2026» / «Лето жара и...» / «Друзья»): на переходе к сцене 2
  // чёрный экран должен быть пустым.
  function clearIntroScreens() {
    const el = api.els;
    if (el.first) el.first.classList.remove('show');
    if (el.second) el.second.classList.remove('show');
    if (el.date) { el.date.textContent = ''; el.date.classList.remove('typing'); }
    if (el.sub) { el.sub.textContent = ''; el.sub.classList.remove('typing'); }
    if (el.title) { el.title.textContent = ''; el.title.classList.remove('typing'); }
  }

  function beginMetroBlack() {
    if (api.phase !== 'done') return;
    clearTimers();
    const el = api.els;
    if (!el.overlay) { metroDone(); return; }
    clearIntroScreens();
    el.overlay.classList.remove('intro-out');
    el.overlay.classList.add('show');
    el.overlay.setAttribute('aria-hidden', 'false');
    api.phase = 'metroFade';
    setTimer(enterMetroBlack, FADE_IN);
  }

  // Экран стал чёрным: карта «Дом» с подписью уходит из-под него, включается
  // «Sunny Stroll»; чёрный экран без надписей держится BLACK_HOLD.
  function enterMetroBlack() {
    if (api.phase !== 'metroFade') return;
    clearTimers();
    const el = api.els;
    if (el.caption) el.caption.classList.remove('show');
    if (el.map) {
      el.map.classList.add('instant');
      el.map.classList.remove('show', 'done');
      el.map.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('ep3-done');
    map.shown = false;
    if (N.audio && typeof N.audio.syncTrack === 'function') N.audio.syncTrack(TRACK2);
    api.phase = 'metroBlack';
    setTimer(finishMetroBlack, BLACK_HOLD);
  }

  // Чёрный экран закончился (или пропущен кликом/Enter/Space/Escape): экран
  // тает, под ним — остановка у метро, затем стартует сцена 2.
  function finishMetroBlack() {
    if (api.phase !== 'metroBlack') return;
    clearTimers();
    const el = api.els;
    api.phase = 'metroLeaving';

    // 1) Под чёрным экраном — остановка (карта скрывается).
    showMetro();
    // 2) Чёрный экран уходит тем же классом и таймингом, что интро эпизода.
    if (el.overlay) el.overlay.classList.add('intro-out');
    // 3) Через BOOT_DELAY стартует сцена 2.
    setTimer(startMetroScene, BOOT_DELAY);
    // 4) Через INTRO_OUT экран снимается совсем.
    setTimer(hideOverlay, INTRO_OUT);
  }

  // ----- Сцена 1 «Дом» (летний VN на карте) --------------------------------

  function startScene() {
    if (api.phase !== 'leaving') return false;
    const vn = N.vn;
    const story = N.dialogStory3;
    if (!vn || !story || typeof vn.start !== 'function') {
      mapDone();
      return false;
    }
    // Сцена уже пройдена (сохранение): не повторяем — сразу подпись на карте
    // и переход к сцене 2.
    if (typeof vn.hasDone === 'function' && vn.hasDone(SCENE_ID)) {
      mapDone();
      return false;
    }
    const ok = vn.start(SCENE_ID, story, onSceneDone);
    if (!ok) {
      mapDone();
      return false;
    }
    api.phase = 'scene';
    return true;
  }

  function onSceneDone(id) {
    if (id === SCENE_ID) mapDone();
  }

  // ----- Сцена 2 «Встреча у метро» (летний VN на остановке) -----------------

  function startMetroScene() {
    if (api.phase !== 'metroLeaving') return false;
    const vn = N.vn;
    const story = N.dialogStory3;
    if (!vn || !story || typeof vn.start !== 'function') {
      metroDone();
      return false;
    }
    // Сцена уже пройдена (сохранение): не повторяем — сразу подпись на остановке.
    if (typeof vn.hasDone === 'function' && vn.hasDone(SCENE2_ID)) {
      metroDone();
      return false;
    }
    const ok = vn.start(SCENE2_ID, story, onSceneDone2);
    if (!ok) {
      metroDone();
      return false;
    }
    api.phase = 'metroScene';
    return true;
  }

  function onSceneDone2(id) {
    if (id === SCENE2_ID) metroDone();
  }

  // ----- Фото-момент сцены 1: вспышка затвора по хукам реплик --------------

  // Хук VN (N.dialogStory3.onLine):
  //   fx: snap1 — «Улыбочку!» (реплика 17 сцены 1),
  //   fx: snap2 — «Хорошо, фотографируемся ещё раз!» (реплика 19 сцены 1) —
  //     вспышка затвора;
  //   fx: carLeave — «Ребята выгружают вещи из машины…» (реплика 5 сцены 6) —
  //     такси уезжает влево.
  function triggerSummerFlash() {
    const f = api.els.summerFlash;
    if (!f) return;
    f.classList.remove('go');
    void f.offsetWidth;
    f.classList.add('go');
  }

  function onStoryLine(line) {
    if (!line) return;
    if (line.fx === 'snap1' || line.fx === 'snap2') triggerSummerFlash();
    else if (line.fx === 'carLeave') leaveStopCar();
  }

  function clearSummerFlash() {
    if (api.els.summerFlash) api.els.summerFlash.classList.remove('go');
  }

  // ----- Ввод: пропуск заставки/чёрного экрана кликом или клавишами в фазе hold --

  function onKey(e) {
    if (e.repeat) return;
    const code = e.code;
    if (code !== 'Enter' && code !== 'Space' && code !== 'Escape') return;
    if (api.phase === 'hold1') {
      e.preventDefault();
      e.stopPropagation();
      nextScreen();
    } else if (api.phase === 'hold2') {
      e.preventDefault();
      e.stopPropagation();
      finish();
    } else if (api.phase === 'metroBlack') {
      e.preventDefault();
      e.stopPropagation();
      finishMetroBlack();
    }
  }

  function onClick() {
    if (api.phase === 'hold1') nextScreen();
    else if (api.phase === 'hold2') finish();
    else if (api.phase === 'metroBlack') finishMetroBlack();
  }

  function init() {
    if (api.inited) return;
    const overlay = byId('ep3-intro-overlay');
    if (!overlay) return;
    api.inited = true;
    const el = api.els;
    el.overlay = overlay;
    el.first = byId('ep3-intro-first');
    el.second = byId('ep3-intro-second');
    el.date = byId('ep3-intro-date');
    el.sub = byId('ep3-intro-sub');
    el.title = byId('ep3-intro-title');
    el.map = byId('ep3-map');
    el.mapFrame = byId('ep3-map-frame');
    el.mapBg = byId('ep3-map-bg');
    el.mapVanya = byId('ep3-map-vanya');
    el.mapIra = byId('ep3-map-ira');
    el.caption = byId('ep3-caption');
    el.metro = byId('ep3-metro');
    el.metroFrame = byId('ep3-metro-frame');
    el.metroBg = byId('ep3-metro-bg');
    el.metroCaption = byId('ep3-metro-caption');
    el.taxi = byId('ep3-taxi');
    el.taxiFrame = byId('ep3-taxi-frame');
    el.taxiBg = byId('ep3-taxi-bg');
    el.ride = byId('ep3-ride');
    el.rideFrame = byId('ep3-ride-frame');
    el.rideBg = byId('ep3-ride-bg');
    el.rideCaption = byId('ep3-ride-caption');
    el.stop = byId('ep3-stop');
    el.stopFrame = byId('ep3-stop-frame');
    el.stopBg = byId('ep3-stop-bg');
    el.stopCaption = byId('ep3-stop-caption');
    el.vnOverlay = byId('vn-overlay');
    el.fade = byId('ep3-fade');
    el.summerFlash = byId('vn-summer-flash');
    overlay.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey, true);
    // Хук реплик: вспышка затвора сцены 1, отъезд такси в сцене 6 — как у
    // эпизода 2.
    if (N.dialogStory3) N.dialogStory3.onLine = onStoryLine;
    resetMap();
    resetMetro();
    resetTaxi();
    resetRide();
    resetStop();
    resetFade();
  }

  // Запуск эпизода 3 из зала эпизода 2: первый чёрный экран и печать даты.
  // Саундтрек «Pixel Morning» пока НЕ включается — трек зала продолжает
  // звучать до появления второго экрана с надписью «Друзья».
  function start() {
    if (api.active) return true;
    init();
    if (!api.els.overlay) return false;

    api.active = true;
    api.typed = false;
    clearTimers();
    resetMap();
    resetMetro();
    resetTaxi();
    resetRide();
    resetStop();
    resetFade();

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
    if (el.sub) {
      el.sub.textContent = '';
      el.sub.classList.remove('typing');
    }
    if (el.title) {
      el.title.textContent = '';
      el.title.classList.remove('typing');
    }
    el.overlay.classList.remove('intro-out');
    el.overlay.classList.add('show');
    el.overlay.setAttribute('aria-hidden', 'false');
    if (el.first) el.first.classList.add('instant', 'show');
    if (el.second) el.second.classList.add('instant');
    if (el.second) el.second.classList.remove('show');
    void el.overlay.offsetWidth;
    if (el.first) el.first.classList.remove('instant');
    if (el.second) el.second.classList.remove('instant');
    api.phase = 'intro1';

    setTimer(runFirstScreen, FADE_IN);
    return true;
  }

  api.init = init;
  api.start = start;
  api.nextScreen = nextScreen;
  api.finish = finish;
  api.finishMetroBlack = finishMetroBlack;
  api.beginWaiting = beginWaiting;
  api.cutToTaxi = cutToTaxi;
  api.cutToRide = cutToRide;
  api.rideDone = rideDone;
  api.cutToStop = cutToStop;
  api.stopDone = stopDone;
  api.beginStore = beginStore;
  api.afterStoreFade = afterStoreFade;
  api.leaveStopCar = leaveStopCar;
  api.isActive = function () { return api.active; };
  api.isMapShown = function () { return map.shown; };
  api.isMetroShown = function () { return metro.shown; };
  api.isTaxiShown = function () { return taxi.shown; };
  api.isRideShown = function () { return ride.shown; };
  api.isStopShown = function () { return stop.shown; };

  N.episode3 = api;
  init();
})();
