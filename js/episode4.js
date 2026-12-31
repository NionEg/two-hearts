(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // ===== Эпизод 4 «Поход в «Пятёрочку»» + переход «По дороге к месту встречи»: 7 сцен, 6 локаций =====
  // Продолжение эпизода 3: после сцены 6 «Остановка» (подпись «Остановка» и
  // квартет на фоне остановки, js/episode3.js) экран держит подпись
  // STOP_PAUSE = 1800 мс, затем #ep3-fade темнеет (CUT_FADE = 380 мс) и в
  // момент, когда экран стал чёрным, episode3.afterStoreFade() передаёт
  // управление сюда — N.episode4.start().
  //
  // Сценарий сцен 1–6 — «Диалог/Episode 4/Сцена_поход_в_Пятёрочку.txt» (копии
  // сцен — scene 1..6.txt), тексты — в js/content/dialog4.js (N.dialogStory4,
  // порядок order: ep4_scene1..ep4_scene7). Локации — присланные фоны 1672×941
  // (assets/bg/ep4_store_*.png, копии в assets/bg/src/) и дорога после магазина
  // (assets/bg/ep4_road.png):
  //   сцена 1 «Вход в «Пятёрочку»»  → #ep4-entrance (ep4_store_entrance.png),
  //     все четверо на тротуаре перед входом;
  //   сцена 2 «Общий зал»           → #ep4-hall     (ep4_store_hall.png),
  //     все четверо в проходе между стеллажами;
  //   сцена 3 «Овощной отдел»       → #ep4-veg      (ep4_store_veg.png),
  //     только Ира и Настя на полу перед стеллажом «Овощи и фрукты»;
  //   сцена 4 «Отдел с углём»       → #ep4-coal     (ep4_store_coal.png),
  //     только Ваня и Андрей на полу перед паллетами угля;
  //   сцена 5 «Касса»               → #ep4-cash     (ep4_store_cash.png),
  //     все четверо на полу перед кассами;
  //   сцена 6 «Возле магазина»      → снова #ep4-entrance (фон входа),
  //     все четверо вышли из магазина;
  //   сцена 7 «По дороге к месту встречи» → #ep4-road (ep4_road.png),
  //     все четверо на асфальте; сценарий — «Диалог/Episode 4/
  //     Переходная_сцена_по_дороге_к_ребятам.txt» (копия сцены — scene 7.txt):
  //     63 строки — 59 реплик (Андрей 18, Настя 17, Ваня 14, Ира 10) + 4 ремарки.
  //     Ремарка 47 «Настя смеётся и слегка толкает Андрея плечом.» (fx: "nudge")
  //     включает у #vn-overlay класс vn-nudge (хук onStoryLine) — Настя слегка
  //     наклоняется к Андрею (CSS-анимация, в reduced-motion отключена).
  //     Фон дороги медленно плывёт, фигурки чуть покачиваются в такт шагам
  //     (.ep4-loc-road, CSS-анимации; в reduced-motion отключены).
  // Персонажи на слоях (.ep4-group) и в диалоге (js/vn.js: класс ep4-mode +
  // ep4-loc-<loc> у #vn-overlay) стоят в одних и тех же точках кадра 1672×941
  // (проценты: --ax — центр по X, --ay — линия ступней по Y, --ah — рост;
  // см. css/style.css) — ноги на полу/проходе/дороге, а не на стендах. После
  // сцены на слое остаются группа и подпись локации (.done + .ep2-caption.no-sub).
  //
  // Саундтреки: в сценах 1–6 — зацикленный «Convenience Store Run»
  // (assets/audio/convenience_store_run.mp3, TRACK): N.audio.syncTrack(track)
  // вызывается один раз в start() — под чёрным экраном перехода от остановки
  // (сменяет «Sunny Arrival»). Перед сценой 7 «По дороге к месту встречи» под
  // чёрным экраном #ep4-fade в afterFade() включается зацикленный «Sunny
  // Arrival» (assets/audio/sunny_arrival.mp3, TRACK_ARRIVAL — тот же трек, что
  // звучал в сцене 6 «Остановка» эпизода 3), сменяя «Convenience Store Run»;
  // он звучит всю сцену 7 и финальную подпись «По дороге к месту встречи».
  //
  // Переходы между сценами: после каждой сцены — пауза на подписи локации
  // (.done), затем чёрное затемнение #ep4-fade (CUT_FADE = 380 мс, CSS 0.38s) →
  // под чёрным экраном показывается следующая локация, затемнение тает и
  // открывается следующая сцена (afterFade()). Пауза после сцен 1–5 —
  // SCENE_PAUSE = 1600 мс, после сцены 6 «Возле магазина» перед дорогой —
  // ROAD_PAUSE = 1800 мс. После сцены 7 — финальная подпись «По дороге к месту
  // встречи» и квартет на дороге, фаза walkDone (эпизод остаётся на экране).
  //
  // Ветка сохранения: start() ищет первую ещё не пройденную сцену
  // (vn.hasDone(id)); если все семь уже в save.data.story — сразу финальная
  // подпись «По дороге к месту встречи» (walkDone) и «Sunny Arrival»; если
  // пройдены сцены 1–6, а сцена 7 нет — эпизод начинается сразу с дороги
  // (под чёрным переходом от остановки) и «Sunny Arrival» (без «Convenience
  // Store Run»); если первая непройденная — среди сцен 1–6, старт с её локации
  // под «Convenience Store Run».
  //
  // Весь эпизод идёт поверх замороженного мира: N.episode2.active остаётся
  // true (HUD, кнопки и стик мира скрыты, world.update не двигает пару).

  const SCENE1_ID = 'ep4_scene1';
  const SCENE2_ID = 'ep4_scene2';
  const SCENE3_ID = 'ep4_scene3';
  const SCENE4_ID = 'ep4_scene4';
  const SCENE5_ID = 'ep4_scene5';
  const SCENE6_ID = 'ep4_scene6';
  const SCENE7_ID = 'ep4_scene7';
  const ROAD_INDEX = 6;     // индекс сцены 7 «По дороге к месту встречи» в STAGES
  const TRACK = 'assets/audio/convenience_store_run.mp3';
  const TRACK_ARRIVAL = 'assets/audio/sunny_arrival.mp3'; // тот же трек, что в сцене 6 «Остановка» эп. 3
  const SCENE_PAUSE = 1600; // мс — пауза на подписи локации после сцен 1–5
  const ROAD_PAUSE = 1800;  // мс — пауза на подписи «Возле магазина» перед дорогой (сцена 7)
  const NEXT_PAUSE = 1800;  // мс — пауза на финальной подписи «По дороге к месту встречи» перед эпизодом 5
  const CUT_FADE = 380;     // мс — чёрное затемнение #ep4-fade между локациями (CSS 0.38s)
  const NUDGE_LINE = 47;    // строка 47 сцены 7: «Настя смеётся и слегка толкает Андрея плечом.»

  // Сцены по порядку: id — сцена в N.dialogStory4, loc — слой #ep4-<loc>,
  // caption — подпись локации после сцены (слой .ep2-caption.no-sub).
  const STAGES = [
    { id: SCENE1_ID, loc: 'entrance', caption: 'Вход в «Пятёрочку»' },
    { id: SCENE2_ID, loc: 'hall', caption: 'Общий зал' },
    { id: SCENE3_ID, loc: 'veg', caption: 'Овощной отдел' },
    { id: SCENE4_ID, loc: 'coal', caption: 'Отдел с углём' },
    { id: SCENE5_ID, loc: 'cash', caption: 'Касса' },
    { id: SCENE6_ID, loc: 'entrance', caption: 'Возле магазина' },
    { id: SCENE7_ID, loc: 'road', caption: 'По дороге к месту встречи' }
  ];
  const LOCS = ['entrance', 'hall', 'veg', 'coal', 'cash', 'road'];
  // Начальные подписи слоёв (до первой сцены; затем текст ставит locDone()).
  const CAPTION_DEFAULT = {
    entrance: 'Вход в «Пятёрочку»',
    hall: 'Общий зал',
    veg: 'Овощной отдел',
    coal: 'Отдел с углём',
    cash: 'Касса',
    road: 'По дороге к месту встречи'
  };

  const api = {
    SCENE1_ID: SCENE1_ID,
    SCENE2_ID: SCENE2_ID,
    SCENE3_ID: SCENE3_ID,
    SCENE4_ID: SCENE4_ID,
    SCENE5_ID: SCENE5_ID,
    SCENE6_ID: SCENE6_ID,
    SCENE7_ID: SCENE7_ID,
    ROAD_INDEX: ROAD_INDEX,
    NUDGE_LINE: NUDGE_LINE,
    TRACK: TRACK,
    TRACK_ARRIVAL: TRACK_ARRIVAL,
    SCENE_PAUSE: SCENE_PAUSE,
    ROAD_PAUSE: ROAD_PAUSE,
    NEXT_PAUSE: NEXT_PAUSE,
    CUT_FADE: CUT_FADE,
    STAGES: STAGES,
    LOCS: LOCS,
    active: false,
    // idle | scene1..scene7 (открыт диалог сцены) | done1..done6 (на слое
    // подпись и группа, идёт пауза SCENE_PAUSE / ROAD_PAUSE) | fade (чёрное
    // затемнение #ep4-fade перед следующей локацией) | leaving (затемнение
    // тает, под ним следующая локация и сцена) | walkDone (финальная подпись
    // «По дороге к месту встречи» и квартет на дороге, пауза NEXT_PAUSE) |
    // nextFade (чёрное затемнение #ep4-fade перед эпизодом 5) | nextLeaving
    // (экран стал чёрным: дорога уступила место эпизоду 5 — N.episode5.start())
    phase: 'idle',
    stageIndex: 0,
    nextIndex: -1,
    inited: false,
    timers: [],
    els: {}
  };

  // Какая локация показана сейчас (для тестов и отладки).
  const shown = { entrance: false, hall: false, veg: false, coal: false, cash: false, road: false };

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

  function clearInput() {
    if (!N.input) return;
    if (typeof N.input.clearHeld === 'function') N.input.clearHeld();
    if (typeof N.input.clearPresses === 'function') N.input.clearPresses();
  }

  // Хук реплики (N.dialogStory4.onLine → vn.setLine): на ремарке 47 сцены 7
  // «Настя смеётся и слегка толкает Андрея плечом.» (fx: "nudge") включает у
  // #vn-overlay класс vn-nudge — CSS-анимация vnNudgeNastya на спрайте Насти;
  // на следующей строке и при закрытии сцены класс снимается (js/vn.js).
  function onStoryLine(line, index) {
    const ov = byId('vn-overlay');
    if (!ov) return;
    ov.classList.toggle('vn-nudge', !!(line && line.fx === 'nudge' && index === NUDGE_LINE));
  }

  function setCaption(loc, text) {
    const t = api.els.captionTitles[loc];
    if (t) t.textContent = text || '';
  }

  // Сброс всех слоёв и затемнения (в начале эпизода): всё скрыто мгновенно.
  function resetAll() {
    const el = api.els;
    LOCS.forEach(function (name) {
      const layer = el.layers[name];
      if (layer) {
        layer.classList.add('instant');
        layer.classList.remove('show', 'done');
        layer.setAttribute('aria-hidden', 'true');
      }
      if (el.captions[name]) el.captions[name].classList.remove('show');
      setCaption(name, CAPTION_DEFAULT[name]);
      shown[name] = false;
    });
    if (el.fade) {
      el.fade.classList.add('instant');
      el.fade.classList.remove('show');
    }
  }

  // Показ локации под чёрным занавесом (без плавного проявления): остальные
  // слои скрываются мгновенно, подпись и группа (.done) сбрасываются.
  function showLoc(loc) {
    const el = api.els;
    LOCS.forEach(function (name) {
      const layer = el.layers[name];
      const on = name === loc;
      if (layer) {
        layer.classList.add('instant');
        layer.classList.remove('done');
        layer.classList.toggle('show', on);
        layer.setAttribute('aria-hidden', on ? 'false' : 'true');
      }
      if (el.captions[name]) el.captions[name].classList.remove('show');
      shown[name] = on;
    });
    const onLayer = el.layers[loc];
    if (onLayer) {
      void onLayer.offsetWidth;
      onLayer.classList.remove('instant');
    }
  }

  // Сцена закрылась: на слое остаются группа (.done) и подпись локации
  // (#ep4-<loc>-caption.no-sub) на паузу (SCENE_PAUSE / ROAD_PAUSE), затем — переход.
  function locDone(loc, caption) {
    const el = api.els;
    const layer = el.layers[loc];
    setCaption(loc, caption);
    if (layer) {
      layer.classList.add('show', 'done');
      layer.setAttribute('aria-hidden', 'false');
      layer.classList.remove('instant');
    }
    if (el.captions[loc]) el.captions[loc].classList.add('show');
    shown[loc] = true;
  }

  // Запуск сцены истории по индексу STAGES; onDone → stageDone(index).
  // true — диалог открыт (фаза phase), false — сцена уже пройдена (сохранение)
  // или движок диалога недоступен.
  function startStage(index, phase, cb) {
    const vn = N.vn;
    const story = N.dialogStory4;
    const st = STAGES[index];
    if (!st || !vn || !story || typeof vn.start !== 'function') return false;
    if (typeof vn.hasDone === 'function' && vn.hasDone(st.id)) return false;
    const ok = vn.start(st.id, story, cb || function (id) {
      if (id === st.id) stageDone(index);
    });
    if (!ok) return false;
    api.stageIndex = index;
    api.phase = phase || ('scene' + (index + 1));
    return true;
  }

  // Сцена stageIndex закрылась (или уже пройдена): подпись + группа на слое,
  // пауза SCENE_PAUSE (после сцены 6 — ROAD_PAUSE) и затемнение к следующей
  // сцене; после сцены 7 — финальная подпись «По дороге к месту встречи»
  // (walkDone).
  function stageDone(index) {
    if (api.stageIndex !== index) return;
    clearTimers();
    const st = STAGES[index];
    locDone(st.loc, st.caption);
    clearInput();
    if (index >= STAGES.length - 1) {
      api.phase = 'walkDone';
      // Финальная подпись «По дороге к месту встречи» держится NEXT_PAUSE,
      // затем beginNext() → #ep4-fade → afterNextFade() → N.episode5.start().
      setTimer(beginNext, NEXT_PAUSE);
      return;
    }
    api.phase = 'done' + (index + 1);
    const pause = (index + 1 === ROAD_INDEX) ? ROAD_PAUSE : SCENE_PAUSE;
    setTimer(function () { cutToStage(index + 1); }, pause);
  }

  // [Смена кадра] после паузы на подписи: подпись гаснет, экран темнеет
  // (#ep4-fade.show за CUT_FADE), затем under black — следующая локация
  // (afterFade).
  function cutToStage(nextIndex) {
    const cur = api.stageIndex;
    if (api.phase !== 'done' + (cur + 1)) return;
    if (nextIndex !== cur + 1 || nextIndex >= STAGES.length) return;
    clearTimers();
    const el = api.els;
    const curLoc = STAGES[cur].loc;
    if (el.captions[curLoc]) el.captions[curLoc].classList.remove('show');
    api.phase = 'fade';
    api.nextIndex = nextIndex;
    if (!el.fade) { afterFade(); return; }
    el.fade.classList.remove('instant');
    el.fade.classList.add('show');
    setTimer(afterFade, CUT_FADE);
  }

  // Экран стал чёрным: показываем локацию следующей сцены, снимаем затемнение
  // и сразу открываем сцену (диалог проявляется под тающим затемнением).
  // Перед сценой 7 «По дороге к месту встречи» (ROAD_INDEX) здесь же, под
  // чёрным экраном, включается зацикленный «Sunny Arrival» (TRACK_ARRIVAL),
  // сменяя «Convenience Store Run». Если сцена уже пройдена — сразу stageDone.
  function afterFade() {
    if (api.phase !== 'fade') return;
    clearTimers();
    const el = api.els;
    const nextIndex = api.nextIndex;
    const st = STAGES[nextIndex];
    if (!st) return;
    showLoc(st.loc);
    if (nextIndex === ROAD_INDEX && N.audio && typeof N.audio.syncTrack === 'function') {
      N.audio.syncTrack(TRACK_ARRIVAL);
    }
    api.stageIndex = nextIndex;
    api.phase = 'leaving';
    if (el.fade) el.fade.classList.remove('show');
    if (!startStage(nextIndex, 'scene' + (nextIndex + 1))) stageDone(nextIndex);
  }

  // Переход из эпизода 4 в эпизод 5: после паузы NEXT_PAUSE на подписи «По
  // дороге к месту встречи» (фаза walkDone) экран темнеет (#ep4-fade.show за
  // CUT_FADE), затем под чёрным экраном afterNextFade() запускает эпизод 5
  // (N.episode5.start(): дорога уступает место «Месту встречи возле берега»,
  // «Sunny Arrival» продолжает звучать) и снимает затемнение.
  function beginNext() {
    if (api.phase !== 'walkDone') return;
    const el = api.els;
    api.phase = 'nextFade';
    if (!el.fade) { afterNextFade(); return; }
    el.fade.classList.remove('instant');
    el.fade.classList.add('show');
    setTimer(afterNextFade, CUT_FADE);
  }

  function afterNextFade() {
    if (api.phase !== 'nextFade') return;
    clearTimers();
    const el = api.els;
    api.phase = 'nextLeaving';
    const started = !!(N.episode5 && typeof N.episode5.start === 'function' && N.episode5.start());
    if (el.fade) el.fade.classList.remove('show');
    if (!started) api.phase = 'walkDone';
  }

  // Запуск эпизода 4 из js/episode3.js (afterStoreFade(): экран уже чёрный —
  // #ep3-fade поверх, под ним показывается вход в «Пятёрочку»). Включает
  // зацикленный «Convenience Store Run» (N.audio.syncTrack(TRACK)) и открывает
  // первую ещё не пройденную сцену; если все семь пройдены — финальную подпись
  // «По дороге к месту встречи» (walkDone). Если сцены 1–6 пройдены, а сцена 7
  // нет — сразу показывает дорогу и включает «Sunny Arrival» (TRACK_ARRIVAL),
  // не включая «Convenience Store Run».
  function start() {
    if (api.active) return true;
    init();
    const el = api.els;
    if (!el.layers.entrance) return false;
    api.active = true;
    clearTimers();
    resetAll();
    clearInput();
    let first = -1;
    for (let i = 0; i < STAGES.length; i++) {
      const done = N.vn && typeof N.vn.hasDone === 'function' && N.vn.hasDone(STAGES[i].id);
      if (!done) { first = i; break; }
    }
    const onRoad = first === -1 || first === ROAD_INDEX;
    const track = onRoad ? TRACK_ARRIVAL : TRACK;
    if (N.audio && typeof N.audio.syncTrack === 'function') N.audio.syncTrack(track);
    if (first === -1) {
      // Все сцены уже пройдены (сохранение): сразу «По дороге к месту встречи».
      api.stageIndex = ROAD_INDEX;
      stageDone(ROAD_INDEX);
      return true;
    }
    if (first === ROAD_INDEX) {
      // Сцены 1–6 пройдены, осталась сцена 7: сразу дорога и «Sunny Arrival».
      showLoc(STAGES[ROAD_INDEX].loc);
      api.stageIndex = ROAD_INDEX;
      api.phase = 'leaving';
      if (!startStage(ROAD_INDEX, 'scene' + (ROAD_INDEX + 1))) stageDone(ROAD_INDEX);
      return true;
    }
    const st = STAGES[first];
    showLoc(st.loc);
    api.stageIndex = first;
    api.phase = 'leaving';
    if (!startStage(first, 'scene' + (first + 1))) stageDone(first);
    return true;
  }

  function init() {
    if (N.dialogStory4) N.dialogStory4.onLine = onStoryLine;
    if (api.inited) return;
    const entrance = byId('ep4-entrance');
    if (!entrance) return;
    api.inited = true;
    const el = api.els;
    el.layers = {};
    el.captions = {};
    el.captionTitles = {};
    LOCS.forEach(function (name) {
      el.layers[name] = byId('ep4-' + name);
      el.captions[name] = byId('ep4-' + name + '-caption');
      el.captionTitles[name] = byId('ep4-' + name + '-caption-title');
    });
    el.fade = byId('ep4-fade');
    resetAll();
  }

  api.init = init;
  api.start = start;
  api.cutToStage = cutToStage;
  api.afterFade = afterFade;
  api.stageDone = stageDone;
  api.beginNext = beginNext;
  api.afterNextFade = afterNextFade;
  api.onStoryLine = onStoryLine;
  api.isActive = function () { return api.active; };
  api.isShown = function (loc) { return loc ? !!shown[loc] : false; };
  api.currentLoc = function () { return STAGES[api.stageIndex] ? STAGES[api.stageIndex].loc : null; };

  N.episode4 = api;
  init();
})();
