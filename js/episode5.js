(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // ===== Эпизод 5 «Встреча ребят»: сцена 1 и сцена 2 «Переправа» =====
  // Сцена 1 «Встреча ребят» (ep5_scene1, фон ep5_meeting.png) — без изменений:
  // после финала эпизода 4 (walkDone) под чёрным #ep4-fade показывается место
  // встречи возле берега, «Sunny Arrival» продолжает звучать без смены.
  //
  // Сцена 2 «Переправа» (Диалог/Episode 5/Сцена_2_Переправа.txt, 78 строк:
  // 71 реплика + 7 ремарок) состоит из трёх под-сцен:
  //   ep5_scene2_sup   — «Берег с сапами»: Вера, Альбина, Настя и Ира на трёх
  //                      сапах (10 строк), фон ep5_sup_water.png + три копии
  //                      вырезанной доски ep5_sup_board.png;
  //   ep5_scene2_trail — «Тропинка к берегу»: Ваня, Андрей, Максим и Данил идут
  //                      с вещами (62 строки), присланный фон ep5_trail.png;
  //   ep5_scene2_shore — «Новый участок берега»: парни выходят к воде (6 строк),
  //                      присланный фон ep5_shore.png.
  //
  // После сцены 1 подпись «Место встречи возле берега» держится NEXT_PAUSE =
  // 1800 мс → #ep5-fade (CUT_FADE = 380 мс) → ep5_scene2_sup. После каждой
  // под-сцены 2 — пауза SCENE_PAUSE = 1600 мс на подписи локации, затем то же
  // затемнение и следующая под-сцена. Финал — фаза crossingDone: подпись
  // «Новый участок берега» и четверо парней на новом берегу (девушки
  // приплывают уже в следующей сцене).
  //
  // В сохранении (save.data.story) — четыре id: ep5_scene1, ep5_scene2_sup,
  // ep5_scene2_trail, ep5_scene2_shore. Ветка сохранения: start() находит
  // первую непройденную под-сцену и сразу показывает её; если все пройдены —
  // crossingDone без диалога. Старые сохранения, где пройдена только сцена 1,
  // продолжают со сцены 2.
  //
  // Саундтрек один на весь эпизод — зацикленный «Sunny Arrival»
  // (assets/audio/sunny_arrival.mp3): syncTrack вызывается только в start();
  // если трек уже играет, это no-op.
  //
  // Весь эпизод идёт поверх замороженного мира: N.episode2.active остаётся
  // true (HUD, кнопки и стик мира скрыты, world.update не двигает пару).

  const SCENE1_ID = 'ep5_scene1';
  const SCENE2_SUP_ID = 'ep5_scene2_sup';
  const SCENE2_TRAIL_ID = 'ep5_scene2_trail';
  const SCENE2_SHORE_ID = 'ep5_scene2_shore';
  const MEET_INDEX = 0;     // сцена 1 «Встреча ребят»
  const SUP_INDEX = 1;      // сцена 2, часть 1 — девушки на сапах
  const TRAIL_INDEX = 2;    // сцена 2, часть 2 — парни на тропинке
  const SHORE_INDEX = 3;    // сцена 2, часть 3 — парни на новом берегу
  const TRACK = 'assets/audio/sunny_arrival.mp3'; // тот же трек, что в финале эпизода 4
  const NEXT_PAUSE = 1800;  // мс — пауза после сцены 1 перед сценой 2
  const SCENE_PAUSE = 1600; // мс — пауза между под-сценами сцены 2
  const CUT_FADE = 380;     // мс — чёрное затемнение #ep5-fade (CSS 0.38s)

  // Сцены по порядку: id — сцена в N.dialogStory5, loc — слой #ep5-<loc>,
  // caption — подпись локации после сцены (слой .ep2-caption.no-sub),
  // phase — фаза эпизода, пока открыт диалог этой под-сцены.
  const STAGES = [
    { id: SCENE1_ID, loc: 'meet', caption: 'Место встречи возле берега', phase: 'scene1' },
    { id: SCENE2_SUP_ID, loc: 'sup', caption: 'Берег с сапами', phase: 'scene2Sup' },
    { id: SCENE2_TRAIL_ID, loc: 'trail', caption: 'Тропинка к берегу', phase: 'scene2Trail' },
    { id: SCENE2_SHORE_ID, loc: 'shore', caption: 'Новый участок берега', phase: 'scene2Shore' }
  ];
  const LOCS = ['meet', 'sup', 'trail', 'shore'];
  const CAPTION_DEFAULT = {
    meet: 'Место встречи возле берега',
    sup: 'Берег с сапами',
    trail: 'Тропинка к берегу',
    shore: 'Новый участок берега'
  };

  const api = {
    SCENE1_ID: SCENE1_ID,
    SCENE2_SUP_ID: SCENE2_SUP_ID,
    SCENE2_TRAIL_ID: SCENE2_TRAIL_ID,
    SCENE2_SHORE_ID: SCENE2_SHORE_ID,
    MEET_INDEX: MEET_INDEX,
    SUP_INDEX: SUP_INDEX,
    TRAIL_INDEX: TRAIL_INDEX,
    SHORE_INDEX: SHORE_INDEX,
    TRACK: TRACK,
    NEXT_PAUSE: NEXT_PAUSE,
    SCENE_PAUSE: SCENE_PAUSE,
    CUT_FADE: CUT_FADE,
    STAGES: STAGES,
    LOCS: LOCS,
    active: false,
    // idle | leaving / leavingNext (под чёрным экраном показана локация,
    // открывается первая непройденная под-сцена) | scene1 | scene2Sup |
    // scene2Trail | scene2Shore | stageDone1..stageDone3 (подпись и группа на
    // локации, идёт пауза) | nextFade (экран темнеет) | nextLeaving (под
    // чёрным показана следующая локация) | crossingDone (финал сцены 2:
    // подпись «Новый участок берега» и четверо парней на берегу).
    phase: 'idle',
    stageIndex: 0,
    inited: false,
    timers: [],
    els: {}
  };

  // Какая локация показана сейчас (для тестов и отладки).
  const shown = { meet: false, sup: false, trail: false, shore: false };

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

  function setCaption(loc, text) {
    const t = api.els.captionTitles[loc];
    if (t) t.textContent = text || '';
  }

  // Сброс слоёв и затемнения (в начале эпизода): всё скрыто мгновенно.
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

  // Показ локации без плавного проявления (под чёрным занавесом): остальные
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

  // Под-сцена закрылась: на слое остаются группа (.done) и подпись локации
  // (#ep5-<loc>-caption.no-sub).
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

  // Запуск под-сцены истории по индексу STAGES; onDone → stageDone(index).
  // true — диалог открыт (фаза phase), false — сцена уже пройдена (сохранение)
  // или движок диалога недоступен.
  function startStage(index, phase, cb) {
    const vn = N.vn;
    const story = N.dialogStory5;
    const st = STAGES[index];
    if (!st || !vn || !story || typeof vn.start !== 'function') return false;
    if (typeof vn.hasDone === 'function' && vn.hasDone(st.id)) return false;
    const ok = vn.start(st.id, story, cb || function (id) {
      if (id === st.id) stageDone(index);
    });
    if (!ok) return false;
    api.stageIndex = index;
    api.phase = phase || st.phase;
    return true;
  }

  // Под-сцена stageIndex закрылась (или уже пройдена): подпись + группа на
  // слое; после паузы (NEXT_PAUSE после сцены 1, SCENE_PAUSE между частями
  // сцены 2) — затемнение и следующая под-сцена; после последней — финал
  // crossingDone (эпизод остаётся на экране).
  function stageDone(index) {
    if (api.stageIndex !== index) return;
    clearTimers();
    const st = STAGES[index];
    locDone(st.loc, st.caption);
    clearInput();
    if (index >= STAGES.length - 1) {
      api.phase = 'crossingDone';
      return;
    }
    api.phase = 'stageDone' + (index + 1);
    const pause = index === MEET_INDEX ? NEXT_PAUSE : SCENE_PAUSE;
    setTimer(function () { beginNext(index); }, pause);
  }

  // Пауза на подписи закончилась: включаем чёрное затемнение #ep5-fade.
  function beginNext(index) {
    if (api.stageIndex !== index || api.phase !== 'stageDone' + (index + 1)) return;
    api.phase = 'nextFade';
    const fade = api.els.fade;
    if (fade) {
      fade.classList.remove('instant');
      fade.classList.add('show');
    }
    setTimer(function () { afterNextFade(index); }, CUT_FADE);
  }

  // Экран стал чёрным: под ним показываем следующую локацию, снимаем
  // затемнение и открываем следующую ещё не пройденную под-сцену.
  function afterNextFade(index) {
    if (api.stageIndex !== index || api.phase !== 'nextFade') return;
    const next = index + 1;
    const st = STAGES[next];
    if (!st) return;
    const fade = api.els.fade;
    api.stageIndex = next;
    api.phase = 'nextLeaving';
    showLoc(st.loc);
    if (fade) fade.classList.remove('show');
    if (!startStage(next, st.phase)) stageDone(next);
  }

  // Запуск эпизода 5 из js/episode4.js (afterNextFade(): экран уже чёрный —
  // #ep4-fade поверх, под ним показывается место встречи и открывается
  // первая ещё не пройденная под-сцена). Трек «Sunny Arrival» продолжает
  // звучать без смены; если все под-сцены уже пройдены (сохранение) — сразу
  // crossingDone (подпись «Новый участок берега» и четверо парней на берегу).
  function start() {
    if (api.active) return true;
    init();
    const el = api.els;
    if (!el.layers.meet) return false;
    api.active = true;
    clearTimers();
    resetAll();
    clearInput();
    if (N.audio && typeof N.audio.syncTrack === 'function') N.audio.syncTrack(TRACK);

    // Первая непройденная под-сцена (0..3); если все пройдены — финал.
    let first = 0;
    while (first < STAGES.length && N.vn && typeof N.vn.hasDone === 'function' &&
           N.vn.hasDone(STAGES[first].id)) {
      first++;
    }
    if (first >= STAGES.length) {
      api.stageIndex = STAGES.length - 1;
      showLoc(STAGES[api.stageIndex].loc);
      stageDone(api.stageIndex);
      return true;
    }
    const st = STAGES[first];
    api.stageIndex = first;
    showLoc(st.loc);
    api.phase = first === MEET_INDEX ? 'leaving' : 'leavingNext';
    if (!startStage(first, st.phase)) stageDone(first);
    return true;
  }

  function init() {
    if (api.inited) return;
    const meet = byId('ep5-meet');
    if (!meet) return;
    api.inited = true;
    const el = api.els;
    el.layers = {};
    el.captions = {};
    el.captionTitles = {};
    LOCS.forEach(function (name) {
      el.layers[name] = byId('ep5-' + name);
      el.captions[name] = byId('ep5-' + name + '-caption');
      el.captionTitles[name] = byId('ep5-' + name + '-caption-title');
    });
    el.fade = byId('ep5-fade');
    resetAll();
  }

  api.init = init;
  api.start = start;
  api.stageDone = stageDone;
  api.beginNext = beginNext;
  api.afterNextFade = afterNextFade;
  api.isActive = function () { return api.active; };
  api.isShown = function (loc) { return loc ? !!shown[loc] : false; };
  api.currentLoc = function () { return STAGES[api.stageIndex] ? STAGES[api.stageIndex].loc : null; };

  N.episode5 = api;
  init();
})();
