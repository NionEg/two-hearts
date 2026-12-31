(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // ===== Эпизод 5 «Встреча ребят»: сцены 1–3 =====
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
  // Сцена 3 «Отдых у озера» (Диалог/Episode 5/Сцена_3_Отдых_у_озера.txt,
  // 97 строк: 83 реплики + 14 ремарок; служебное «Конец истории.» из
  // исходника в диалог не входит) — пять частей:
  //   ep5_scene3_prep    — «Обустроенный берег»: парни у мангала, девушки с
  //                        овощами (17 строк), тот же обустроенный берег, что
  //                        и в сцене 2, — ep5_shore.png с сапами, мангалом и
  //                        полотенцами, все восемь героев;
  //   ep5_scene3_table   — «Столик с шашлыками»: обед (22 строки), тот же берег
  //                        + пиксельный столик ep5_table_food.png;
  //   ep5_scene3_music   — «Музыка и отдых» (14 строк): тот же берег и столик,
  //                        на ремарке «Начинает играть музыка…» (fx: "musicUp")
  //                        «Sunny Arrival» становится громче;
  //   ep5_scene3_sup     — «Прогулка на сапах» (24 строки): озеро
  //                        ep5_sup_water.png, три доски; Ваня и Ира, Данил и
  //                        Альбина, Вера и Максим; на ремарке «Вера и Максим
  //                        возвращаются к берегу и передают сап Андрею и
  //                        Насте…» (fx: "transfer") — Андрей и Настя на третьем
  //                        сапе;
  //   ep5_scene3_evening — «Вечер на берегу» (20 строк: 17 реплик + 3
  //                        ремарки; «Конец истории.» убран): вечерний берег,
  //                        сборы и прощание; на ремарке «Финальный кадр…»
  //                        (fx: "musicFade") музыка плавно затихает (8 с).
  //                        После закрытия диалога (фаза restDone) финальный
  //                        кадр «Вечер на берегу» стоит THANKS_PAUSE = 2500 мс,
  //                        затем экран плавно темнеет (#ep5-thanks,
  //                        THANKS_FADE = 1200 мс) и на чёрном посимвольно
  //                        печатается THANKS_TEXT = «Спасибо тебе за этот
  //                        год!!!» (THANKS_SPEED = 150 мс/символ, как даты и
  //                        «Друзья» в заставках эпизода 3; фазы thanksFade →
  //                        thanksTyping → thanksDone). Текст остаётся на экране;
  //                        при prefers-reduced-motion — сразу целиком.
  //
  // После сцены 1 подпись «Место встречи возле берега» держится NEXT_PAUSE =
  // 1800 мс → #ep5-fade (CUT_FADE = 380 мс) → ep5_scene2_sup. После каждой
  // следующей под-сцены — пауза SCENE_PAUSE = 1600 мс на подписи локации,
  // затем то же затемнение и следующая под-сцена. Финал — фаза restDone
  // (подпись «Вечер на берегу», группа на вечернем берегу, музыка затихла)
  // и финальный экран «Спасибо тебе за этот год!!!» (thanksDone).
  //
  // В сохранении (save.data.story) — id всех девяти под-сцен. Ветка
  // сохранения: start() находит первую непройденную под-сцену и сразу
  // показывает её; если все пройдены — restDone без диалога.
  //
  // Саундтрек один на весь эпизод — зацикленный «Sunny Arrival»
  // (assets/audio/sunny_arrival.mp3): syncTrack вызывается только в start();
  // если трек уже играет, это no-op. Громкость — через N.audio.fadeMusic():
  // в частях 1–2 сцены 3 приглушена (QUIET_SCALE), с ремарки «Начинает играть
  // музыка…» — полная, на финальном кадре — 0 за FINAL_FADE_MS.
  //
  // Весь эпизод идёт поверх замороженного мира: N.episode2.active остаётся
  // true (HUD, кнопки и стик мира скрыты, world.update не двигает пару).

  const SCENE1_ID = 'ep5_scene1';
  const SCENE2_SUP_ID = 'ep5_scene2_sup';
  const SCENE2_TRAIL_ID = 'ep5_scene2_trail';
  const SCENE2_SHORE_ID = 'ep5_scene2_shore';
  const SCENE3_PREP_ID = 'ep5_scene3_prep';
  const SCENE3_TABLE_ID = 'ep5_scene3_table';
  const SCENE3_MUSIC_ID = 'ep5_scene3_music';
  const SCENE3_SUP_ID = 'ep5_scene3_sup';
  const SCENE3_EVENING_ID = 'ep5_scene3_evening';
  const MEET_INDEX = 0;     // сцена 1 «Встреча ребят»
  const SUP_INDEX = 1;      // сцена 2, часть 1 — девушки на сапах
  const TRAIL_INDEX = 2;    // сцена 2, часть 2 — парни на тропинке
  const SHORE_INDEX = 3;    // сцена 2, часть 3 — парни на новом берегу
  const PREP_INDEX = 4;     // сцена 3, часть 1 — подготовка к отдыху
  const TABLE_INDEX = 5;    // сцена 3, часть 2 — шашлыки готовы
  const MUSIC_INDEX = 6;    // сцена 3, часть 3 — музыка и отдых
  const WATER_INDEX = 7;    // сцена 3, часть 4 — прогулка на сапах
  const EVENING_INDEX = 8;  // сцена 3, часть 5 — завершение отдыха
  const TRACK = 'assets/audio/sunny_arrival.mp3'; // тот же трек, что в финале эпизода 4
  const NEXT_PAUSE = 1800;  // мс — пауза после сцены 1 перед сценой 2
  const SCENE_PAUSE = 1600; // мс — пауза между под-сценами
  const CUT_FADE = 380;     // мс — чёрное затемнение #ep5-fade (CSS 0.38s)
  const QUIET_SCALE = 0.35; // доля громкости «Sunny Arrival» в частях 1–2 сцены 3
  const FINAL_FADE_MS = 8000; // мс — затухание музыки на финальном кадре
  const THANKS_TEXT = 'Спасибо тебе за этот год!!!'; // финальный экран эпизода 5
  const THANKS_PAUSE = 2500;  // мс — пауза на финальном кадре до затемнения
  const THANKS_FADE = 1200;   // мс — плавное затемнение #ep5-thanks (CSS 1.2s)
  const THANKS_SPEED = 150;   // мс на символ — как даты и «Друзья» в интро эп. 3

  // Сцены по порядку: id — сцена в N.dialogStory5, loc — слой #ep5-<loc>,
  // caption — подпись локации после сцены (слой .ep2-caption.no-sub),
  // phase — фаза эпизода, пока открыт диалог этой под-сцены.
  const STAGES = [
    { id: SCENE1_ID, loc: 'meet', caption: 'Место встречи возле берега', phase: 'scene1' },
    { id: SCENE2_SUP_ID, loc: 'sup', caption: 'Берег с сапами', phase: 'scene2Sup' },
    { id: SCENE2_TRAIL_ID, loc: 'trail', caption: 'Тропинка к берегу', phase: 'scene2Trail' },
    { id: SCENE2_SHORE_ID, loc: 'shore', caption: 'Новый участок берега', phase: 'scene2Shore' },
    { id: SCENE3_PREP_ID, loc: 'prep', caption: 'Обустроенный берег', phase: 'scene3Prep' },
    { id: SCENE3_TABLE_ID, loc: 'table', caption: 'Столик с шашлыками', phase: 'scene3Table' },
    { id: SCENE3_MUSIC_ID, loc: 'music', caption: 'Музыка и отдых', phase: 'scene3Music' },
    { id: SCENE3_SUP_ID, loc: 'water', caption: 'Прогулка на сапах', phase: 'scene3Sup' },
    { id: SCENE3_EVENING_ID, loc: 'evening', caption: 'Вечер на берегу', phase: 'scene3Evening' }
  ];
  const LOCS = ['meet', 'sup', 'trail', 'shore', 'prep', 'table', 'music', 'water', 'evening'];
  const CAPTION_DEFAULT = {
    meet: 'Место встречи возле берега',
    sup: 'Берег с сапами',
    trail: 'Тропинка к берегу',
    shore: 'Новый участок берега',
    prep: 'Обустроенный берег',
    table: 'Столик с шашлыками',
    music: 'Музыка и отдых',
    water: 'Прогулка на сапах',
    evening: 'Вечер на берегу'
  };

  const api = {
    SCENE1_ID: SCENE1_ID,
    SCENE2_SUP_ID: SCENE2_SUP_ID,
    SCENE2_TRAIL_ID: SCENE2_TRAIL_ID,
    SCENE2_SHORE_ID: SCENE2_SHORE_ID,
    SCENE3_PREP_ID: SCENE3_PREP_ID,
    SCENE3_TABLE_ID: SCENE3_TABLE_ID,
    SCENE3_MUSIC_ID: SCENE3_MUSIC_ID,
    SCENE3_SUP_ID: SCENE3_SUP_ID,
    SCENE3_EVENING_ID: SCENE3_EVENING_ID,
    MEET_INDEX: MEET_INDEX,
    SUP_INDEX: SUP_INDEX,
    TRAIL_INDEX: TRAIL_INDEX,
    SHORE_INDEX: SHORE_INDEX,
    PREP_INDEX: PREP_INDEX,
    TABLE_INDEX: TABLE_INDEX,
    MUSIC_INDEX: MUSIC_INDEX,
    WATER_INDEX: WATER_INDEX,
    EVENING_INDEX: EVENING_INDEX,
    TRACK: TRACK,
    NEXT_PAUSE: NEXT_PAUSE,
    SCENE_PAUSE: SCENE_PAUSE,
    CUT_FADE: CUT_FADE,
    QUIET_SCALE: QUIET_SCALE,
    FINAL_FADE_MS: FINAL_FADE_MS,
    THANKS_TEXT: THANKS_TEXT,
    THANKS_PAUSE: THANKS_PAUSE,
    THANKS_FADE: THANKS_FADE,
    THANKS_SPEED: THANKS_SPEED,
    STAGES: STAGES,
    LOCS: LOCS,
    active: false,
    transferred: false,
    fadeFromShot: false,
    // idle | leaving / leavingNext (под чёрным экраном показана локация,
    // открывается первая непройденная под-сцена) | scene1 | scene2Sup |
    // scene2Trail | scene2Shore | scene3Prep | scene3Table | scene3Music |
    // scene3Sup | scene3Evening | stageDone1..stageDone8 (подпись и группа на
    // локации, идёт пауза) | nextFade (экран темнеет) | nextLeaving (под
    // чёрным показана следующая локация) | restDone (финал сцены 3: подпись
    // «Вечер на берегу», группа на вечернем берегу, музыка затихла, идёт
    // пауза THANKS_PAUSE перед финальным экраном) | thanksFade (#ep5-thanks
    // проявляется, экран темнеет) | thanksTyping (на чёрном печатается
    // «Спасибо тебе за этот год!!!») | thanksDone (текст на экране целиком).
    phase: 'idle',
    stageIndex: 0,
    inited: false,
    timers: [],
    els: {}
  };

  // Какая локация показана сейчас (для тестов и отладки).
  const shown = { meet: false, sup: false, trail: false, shore: false, prep: false,
    table: false, music: false, water: false, evening: false };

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

  // Громкость «Sunny Arrival» по под-сцене: части 1–2 сцены 3 — приглушённо,
  // часть 3 стартует так же тихо (громче становится на ремарке fx: "musicUp"),
  // вода и вечер — полная громкость.
  function applyStageMusic(index) {
    const a = N.audio;
    if (!a || typeof a.fadeMusic !== 'function') return;
    if (index <= TABLE_INDEX) a.fadeMusic(QUIET_SCALE, 1200);
    else if (index === MUSIC_INDEX) a.fadeMusic(QUIET_SCALE, 0);
    else if (index <= EVENING_INDEX) a.fadeMusic(1, 600);
  }

  // Посимвольная печать на финальном экране (та же механика, что в
  // js/episode3.js — typeText для заставок «26.07.2026» и «Друзья»).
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

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // Финал эпизода 5: после паузы THANKS_PAUSE на финальном кадре экран плавно
  // темнеет (#ep5-thanks, THANKS_FADE) и на чёрном по центру печатается
  // «Спасибо тебе за этот год!!!» (THANKS_SPEED мс на символ, как в интро
  // эпизода 3). Текст остаётся на экране; при prefers-reduced-motion — сразу.
  function beginThanksFade() {
    if (api.phase !== 'restDone') return;
    const el = api.els;
    api.phase = 'thanksFade';
    if (!el.thanks) {
      api.phase = 'thanksDone';
      return;
    }
    el.thanks.classList.remove('instant');
    el.thanks.classList.add('show');
    el.thanks.setAttribute('aria-hidden', 'false');
    setTimer(beginThanksTyping, prefersReducedMotion() ? 0 : THANKS_FADE);
  }

  function beginThanksTyping() {
    if (api.phase !== 'thanksFade') return;
    const el = api.els;
    api.phase = 'thanksTyping';
    if (!el.thanksLine) {
      api.phase = 'thanksDone';
      return;
    }
    if (prefersReducedMotion()) {
      el.thanksLine.textContent = THANKS_TEXT;
      el.thanksLine.classList.remove('typing');
      api.phase = 'thanksDone';
      return;
    }
    typeText(el.thanksLine, THANKS_TEXT, THANKS_SPEED, function () {
      if (api.phase !== 'thanksTyping') return;
      api.phase = 'thanksDone';
    });
  }

  // Запуск финального экрана: пауза на финальном кадре, затем затемнение и текст.
  function scheduleThanks() {
    api.phase = 'restDone';
    setTimer(beginThanksFade, THANKS_PAUSE);
  }

  // Сброс слоёв и затемнения (в начале эпизода): всё скрыто мгновенно.
  function resetAll() {
    const el = api.els;
    LOCS.forEach(function (name) {
      const layer = el.layers[name];
      if (layer) {
        layer.classList.add('instant');
        layer.classList.remove('show', 'done', 'transfer');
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
    // Финальный экран «Спасибо тебе за этот год!!!» — скрыт, текст очищен.
    if (el.thanks) {
      el.thanks.classList.add('instant');
      el.thanks.classList.remove('show');
      el.thanks.setAttribute('aria-hidden', 'true');
    }
    if (el.thanksLine) {
      el.thanksLine.textContent = '';
      el.thanksLine.classList.remove('typing');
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
        layer.classList.remove('done', 'transfer');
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

  // Передача сапа (сцена 3, часть 4, ремарка «Вера и Максим возвращаются к
  // берегу и передают сап Андрею и Насте…», fx: "transfer"): на воде вместо
  // трёх пар — Андрей и Настя на переднем сапе; в группе на паузе после
  // сцены — тоже они (класс transfer у слоя #ep5-water).
  function applyTransfer() {
    const overlay = byId('vn-overlay');
    if (overlay) {
      overlay.classList.remove('ep5-cast-pairs');
      overlay.classList.add('ep5-cast-transfer');
    }
    const layer = api.els.layers && api.els.layers.water;
    if (layer) layer.classList.add('transfer');
    api.transferred = true;
  }

  // Хук строк диалога (N.dialogStory5.onLine ← vn.setLine): звук и передача сапа.
  function onStoryLine(line) {
    if (!line || !line.fx) return;
    const a = N.audio;
    if (line.fx === 'musicUp') {
      if (a && typeof a.fadeMusic === 'function') a.fadeMusic(1, 900);
    } else if (line.fx === 'musicFade') {
      api.fadeFromShot = true;
      if (a && typeof a.fadeMusic === 'function') a.fadeMusic(0, FINAL_FADE_MS);
    } else if (line.fx === 'transfer') {
      applyTransfer();
    }
  }

    // Под-сцена stageIndex закрылась (или уже пройдена): подпись + группа на
    // слое; после паузы (NEXT_PAUSE после сцены 1, SCENE_PAUSE между остальными)
  // — затемнение и следующая под-сцена; после последней — финал restDone
  // (эпизод остаётся на экране, музыка затихает).
  function stageDone(index) {
    if (api.stageIndex !== index) return;
    clearTimers();
    const st = STAGES[index];
    locDone(st.loc, st.caption);
    clearInput();
    if (index >= STAGES.length - 1) {
      api.phase = 'restDone';
      const a = N.audio;
      // Если затухание уже запущено с «Финального кадра» (fx: "musicFade"),
      // не перезапускаем его — 0 за 8 с отсчитывается от финального кадра.
      if (!api.fadeFromShot && a && typeof a.fadeMusic === 'function') {
        a.fadeMusic(0, FINAL_FADE_MS);
      }
      // Пауза на финальном кадре → затемнение → «Спасибо тебе за этот год!!!».
      scheduleThanks();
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
    applyStageMusic(next);
    if (fade) fade.classList.remove('show');
    if (!startStage(next, st.phase)) stageDone(next);
  }

  // Запуск эпизода 5 из js/episode4.js (afterNextFade(): экран уже чёрный —
  // #ep4-fade поверх, под ним показывается место встречи и открывается
  // первая ещё не пройденная под-сцена). Трек «Sunny Arrival» продолжает
  // звучать без смены (громкость сбрасывается на полную); если все под-сцены
  // уже пройдены (сохранение) — сразу restDone (подпись «Вечер на берегу» и
  // группа на вечернем берегу, музыка затихает).
  function start() {
    if (api.active) return true;
    init();
    const el = api.els;
    if (!el.layers.meet) return false;
    api.active = true;
    api.transferred = false;
    api.fadeFromShot = false;
    clearTimers();
    resetAll();
    clearInput();
    if (N.audio && typeof N.audio.fadeMusic === 'function') N.audio.fadeMusic(1, 0);
    if (N.audio && typeof N.audio.syncTrack === 'function') N.audio.syncTrack(TRACK);

    // Первая непройденная под-сцена (0..8); если все пройдены — финал.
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
    applyStageMusic(first);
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
    el.thanks = byId('ep5-thanks');
    el.thanksLine = byId('ep5-thanks-line');
    if (N.dialogStory5) N.dialogStory5.onLine = onStoryLine;
    resetAll();
  }

  api.init = init;
  api.start = start;
  api.stageDone = stageDone;
  api.beginNext = beginNext;
  api.afterNextFade = afterNextFade;
  api.applyTransfer = applyTransfer;
  api.onStoryLine = onStoryLine;
  api.beginThanksFade = beginThanksFade;
  api.beginThanksTyping = beginThanksTyping;
  api.isActive = function () { return api.active; };
  api.isShown = function (loc) { return loc ? !!shown[loc] : false; };
  api.currentLoc = function () { return STAGES[api.stageIndex] ? STAGES[api.stageIndex].loc : null; };

  N.episode5 = api;
  init();
})();
