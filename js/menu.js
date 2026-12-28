(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // ===== Главное меню (M5) =====
  // Скрапбук-заставка «two hearts» по макету: 6 полароидов с фотографиями
  // (7 фото циклически меняются местами), кнопки «Начать игру», «Настройки»,
  // «Авторы», «Выход». Музыка меню — «Two Hearts» (зациклена в audio.js).
  //
  // «Начать игру» -> тёмный экран, посимвольная печать «14.02.2026» и
  // «Помнишь этот день?», затем запускается первая глава (эпизод 1, каток).
  // Кнопки открывают настоящие панели меню (без alert/dialog-заглушек):
  // настройки (музыка вкл/выкл, скорость смены фото), авторы, подтверждение
  // выхода и экран прощания.

  const MENU_TRACK = 'assets/audio/two_hearts.mp3';
  const PHOTO_DIR = 'assets/menu/photo-';
  const PHOTO_COUNT = 7;
  const PHOTO_POS = ['50% 30%', '55% 50%', '45% 60%', '50% 40%', '50% 40%', '50% 40%', '45% 30%'];
  const SPEEDS = [
    { ms: 3000, label: 'обычная' },
    { ms: 1500, label: 'быстрая' },
    { ms: 6000, label: 'медленная' }
  ];

  // Кнопки меню со звуком наведения и нажатия: 4 пункта скрапбука, кнопки
  // панелей («Назад», «Остаться»/«Выйти», пилюли настроек), крестик панели
  // и «Вернуться в меню» на экране прощания.
  const MENU_BTN_SELECTOR = '.menu-btn, .menu-pill, .menu-dialog-close';

  const INTRO_DATE = '14.02.2026';
  const INTRO_QUESTION = 'Помнишь этот день?';
  const DATE_SPEED = 150;    // мс на символ — дата печатается медленно
  const QUESTION_SPEED = 100; // мс на символ
  const INTRO_FADE_IN = 450; // ждём, пока экран станет чёрным
  const INTRO_PAUSE = 520;   // пауза между датой и вопросом
  const INTRO_HOLD = 1700;   // пауза после последней буквы перед главой
  const INTRO_OUT = 950;     // длительность fade-out интро

  const state = {
    inited: false,
    phase: 'idle', // idle | menu | intro | hold | starting | goodbye | game
    typed: false,
    timers: [],
    photoTimer: null,
    photos: [],
    frames: [],
    shown: [0, 1, 2, 3, 4, 5],
    k: 0,
    next: 6,
    speedIndex: 0,
    dialogType: null,
    opener: null
  };

  const els = {
    screen: null,
    board: null,
    dialog: null,
    dialogCard: null,
    dialogTitle: null,
    dialogBody: null,
    dialogBack: null,
    goodbye: null,
    intro: null,
    introDate: null,
    introQuestion: null
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function setTimer(fn, ms) {
    const id = setTimeout(function () {
      const idx = state.timers.indexOf(id);
      if (idx !== -1) state.timers.splice(idx, 1);
      fn();
    }, ms);
    state.timers.push(id);
    return id;
  }

  function clearTimers() {
    while (state.timers.length) clearTimeout(state.timers.pop());
  }

  function musicOn() {
    const settings = N.save && N.save.data && N.save.data.settings;
    return !settings || settings.music !== false;
  }

  // ===== Фото-полароиды =====
  function buildPhotos() {
    state.photos = [];
    state.frames = [];
    if (!els.board) return;
    const frames = els.board.querySelectorAll('.f .f-inner');
    for (let i = 0; i < frames.length && i < 6; i++) state.frames.push(frames[i]);

    for (let i = 0; i < PHOTO_COUNT; i++) {
      const img = document.createElement('img');
      img.src = PHOTO_DIR + (i + 1) + '.jpg';
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      img.style.objectPosition = PHOTO_POS[i] || '50% 50%';
      state.photos.push(img);
    }

    // Первые шесть фото сразу лежат в рамках, седьмое ждёт своей очереди.
    state.photos.forEach(function (img, i) {
      if (i < state.frames.length) {
        img.className = 'on';
        state.frames[i].appendChild(img);
      }
    });
    state.shown = [0, 1, 2, 3, 4, 5];
    state.k = 0;
    state.next = 6;
  }

  function stepPhoto() {
    if (state.photos.length < 2 || state.frames.length < 6) return;
    const f = state.k++ % 6;
    const frame = state.frames[f];
    const old = frame.querySelector('img.on');
    if (old) old.classList.remove('on');

    // Ищем фото, которого сейчас нет ни в одной рамке.
    let guard = 0;
    while (state.shown.indexOf(state.next) !== -1 && guard < state.photos.length * 2) {
      state.next = (state.next + 1) % state.photos.length;
      guard++;
    }
    const img = state.photos[state.next];
    frame.appendChild(img);
    void img.offsetWidth; // перезапуск CSS-перехода прозрачности
    img.classList.add('on');
    state.shown[f] = state.next;
    state.next = (state.next + 1) % state.photos.length;
  }

  function stopPhotos() {
    if (state.photoTimer) {
      clearInterval(state.photoTimer);
      state.photoTimer = null;
    }
  }

  function startPhotos() {
    stopPhotos();
    if (state.phase !== 'menu') return;
    const speed = SPEEDS[state.speedIndex] || SPEEDS[0];
    state.photoTimer = setInterval(stepPhoto, speed.ms);
  }

  // ===== Музыка меню =====
  function syncMenuMusic() {
    if (!N.audio || typeof N.audio.syncTrack !== 'function') return;
    N.audio.syncTrack(musicOn() ? MENU_TRACK : '');
  }

  function toggleMusic() {
    if (!N.save || !N.save.data) return;
    const settings = N.save.data.settings || (N.save.data.settings = {});
    settings.music = settings.music === false; // true -> false, false -> true
    if (N.save.persist) N.save.persist();
    if (N.audio && typeof N.audio.syncTrack === 'function') {
      N.audio.syncTrack(settings.music ? MENU_TRACK : '');
    }
    renderSettings('menu-music-toggle');
  }

  function cycleSpeed() {
    state.speedIndex = (state.speedIndex + 1) % SPEEDS.length;
    if (N.save && N.save.data) {
      if (!N.save.data.settings) N.save.data.settings = {};
      N.save.data.settings.photoSpeed = state.speedIndex;
      if (N.save.persist) N.save.persist();
    }
    if (state.phase === 'menu') startPhotos();
    renderSettings('menu-photo-speed');
  }

  // ===== Панели меню (настройки / авторы / выход) =====
  function settingsHtml() {
    const on = musicOn();
    const speed = SPEEDS[state.speedIndex] || SPEEDS[0];
    return '' +
      '<div class="menu-row">' +
        '<span class="menu-row-label">Музыка</span>' +
        '<button id="menu-music-toggle" class="menu-pill" type="button" aria-pressed="' +
          (on ? 'true' : 'false') + '">' + (on ? 'Вкл' : 'Выкл') + '</button>' +
      '</div>' +
      '<div class="menu-row">' +
        '<span class="menu-row-label">Смена фото</span>' +
        '<button id="menu-photo-speed" class="menu-pill" type="button" title="Нажмите, чтобы сменить скорость">' +
          speed.label + '</button>' +
      '</div>' +
      '<p class="menu-note">Скорость смены фото: обычная — 3 с, быстрая — 1,5 с, медленная — 6 с. ' +
      'Настройки сохраняются на этом устройстве.</p>';
  }

  function creditsHtml() {
    return '' +
      '<p class="menu-credits-lead">two hearts — игра про нас двоих ♥</p>' +
      '<p class="menu-credits-text">«НАШ 2026» — 12 месяцев, одна история.</p>' +
      '<ul class="menu-credits-list">' +
        '<li>Идея и история — для нас двоих</li>' +
        '<li>Музыка меню — «Two Hearts»</li>' +
        '<li>Шрифты — Caveat и Pixelify Sans</li>' +
        '<li>Сделано на чистом HTML, CSS и Canvas</li>' +
      '</ul>';
  }

  function exitHtml() {
    return '' +
      '<p class="menu-exit-text">Точно выйти из игры?</p>' +
      '<div class="menu-exit-actions">' +
        '<button id="menu-exit-stay" class="menu-btn" type="button">Остаться</button>' +
        '<button id="menu-exit-yes" class="menu-btn menu-btn-go" type="button">Выйти</button>' +
      '</div>';
  }

  const DIALOGS = {
    settings: { title: 'Настройки', html: settingsHtml },
    credits: { title: 'Авторы', html: creditsHtml },
    exit: { title: 'Выход', html: exitHtml }
  };

  function renderSettings(focusId) {
    if (state.dialogType !== 'settings' || !els.dialogBody) return;
    els.dialogBody.innerHTML = settingsHtml();
    if (focusId) {
      const btn = byId(focusId);
      if (btn && btn.focus) btn.focus();
    }
  }

  function openDialog(type, opener) {
    const def = DIALOGS[type];
    if (!def || !els.dialog || state.phase !== 'menu') return;
    state.dialogType = type;
    state.opener = opener || document.activeElement;
    if (els.dialogTitle) els.dialogTitle.textContent = def.title;
    if (els.dialogBody) els.dialogBody.innerHTML = def.html();
    // У подтверждения выхода свои кнопки «Остаться» / «Выйти» — нижняя «Назад» лишняя.
    if (els.dialogBack) els.dialogBack.hidden = type === 'exit';
    els.dialog.hidden = false;
    if (els.board) els.board.inert = true;
    if (els.dialogCard && els.dialogCard.focus) els.dialogCard.focus();
  }

  function closeDialog(restoreFocus) {
    if (!els.dialog || els.dialog.hidden) return;
    const opener = state.opener;
    state.dialogType = null;
    state.opener = null;
    els.dialog.hidden = true;
    if (els.dialogBody) els.dialogBody.innerHTML = '';
    if (els.board) els.board.inert = false;
    if (restoreFocus !== false && opener && opener.focus && document.body.contains(opener)) {
      opener.focus();
    }
  }

  function onDialogKey(e) {
    if (!els.dialog || els.dialog.hidden) return;
    if (e.key === 'Escape' || e.code === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeDialog();
      return;
    }
    if (e.key !== 'Tab' || !els.dialogCard) return;
    // Удерживаем фокус внутри панели (простая ловушка Tab).
    const focusables = els.dialogCard.querySelectorAll(
      'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    const inside = !!active && active !== els.dialogCard && els.dialogCard.contains(active);
    if (!inside) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    } else if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function onDialogClick(e) {
    const target = e.target;
    if (target === els.dialog) {
      closeDialog();
      return;
    }
    const btn = target && target.closest ? target.closest('button') : null;
    if (!btn) return;
    if (btn.id === 'menu-music-toggle') {
      toggleMusic();
    } else if (btn.id === 'menu-photo-speed') {
      cycleSpeed();
    } else if (btn.id === 'menu-exit-stay') {
      closeDialog();
    } else if (btn.id === 'menu-exit-yes') {
      closeDialog(false);
      exitToGoodbye();
    }
  }

  // ===== Выход: экран прощания =====
  function exitToGoodbye() {
    if (state.phase !== 'menu') return;
    state.phase = 'goodbye';
    stopPhotos();
    clearTimers();
    if (els.dialog && !els.dialog.hidden) closeDialog(false);
    if (els.board) els.board.hidden = true;
    if (els.goodbye) els.goodbye.hidden = false;
    if (N.audio && typeof N.audio.stop === 'function') N.audio.stop();
    const ret = byId('menu-return');
    if (ret && ret.focus) ret.focus();
  }

  function returnFromGoodbye() {
    if (state.phase !== 'goodbye') return;
    state.phase = 'menu';
    if (els.goodbye) els.goodbye.hidden = true;
    if (els.board) {
      els.board.hidden = false;
      els.board.inert = false;
    }
    startPhotos();
    syncMenuMusic();
    const go = byId('go');
    if (go && go.focus) go.focus();
  }

  // ===== Интро перед первой главой =====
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

  function startSequence() {
    if (state.phase !== 'menu') return;
    state.phase = 'intro';
    state.typed = false;
    clearTimers();
    stopPhotos();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    closeDialog(false);
    if (els.board) els.board.inert = true;
    if (els.screen) els.screen.setAttribute('aria-hidden', 'true');

    els.screen.classList.add('menu-leaving');
    if (els.introDate) els.introDate.textContent = '';
    if (els.introQuestion) els.introQuestion.textContent = '';
    if (els.introDate) els.introDate.classList.remove('typing');
    if (els.introQuestion) els.introQuestion.classList.remove('typing');
    if (els.intro) {
      els.intro.classList.remove('intro-out');
      els.intro.classList.add('show');
      els.intro.setAttribute('aria-hidden', 'false');
    }

    setTimer(function () {
      // 1) «14.02.2026» — медленно, по символу.
      typeText(els.introDate, INTRO_DATE, DATE_SPEED, function () {
        // 2) Пауза и «Помнишь этот день?».
        setTimer(function () {
          typeText(els.introQuestion, INTRO_QUESTION, QUESTION_SPEED, function () {
            state.typed = true;
            state.phase = 'hold';
            setTimer(finishIntro, INTRO_HOLD);
          });
        }, INTRO_PAUSE);
      });
    }, INTRO_FADE_IN);
  }

  // Завершение интро: запускаем игру (boot в main.js) и плавно убираем чёрный экран.
  function finishIntro() {
    if (state.phase === 'starting' || state.phase === 'game' || state.phase === 'menu') return;
    clearTimers();
    state.phase = 'starting';
    if (els.introDate) {
      els.introDate.textContent = INTRO_DATE;
      els.introDate.classList.remove('typing');
    }
    if (els.introQuestion) {
      els.introQuestion.textContent = INTRO_QUESTION;
      els.introQuestion.classList.remove('typing');
    }

    if (N.game && typeof N.game.startFromMenu === 'function') {
      N.game.startFromMenu();
    }

    if (els.intro) els.intro.classList.add('intro-out');
    setTimer(function () {
      if (els.intro) {
        els.intro.classList.remove('show', 'intro-out');
        els.intro.setAttribute('aria-hidden', 'true');
      }
      if (els.screen) {
        els.screen.hidden = true;
        els.screen.classList.remove('menu-leaving');
      }
      state.phase = 'game';
    }, INTRO_OUT);
  }

  function onIntroClick() {
    if (state.phase === 'hold') finishIntro();
  }

  function onIntroKey(e) {
    if (state.phase !== 'hold') return;
    if (e.repeat) return;
    const code = e.code;
    if (code !== 'Enter' && code !== 'Space' && code !== 'Escape') return;
    e.preventDefault();
    finishIntro();
  }

  // ===== Звуки наведения и нажатия на кнопки меню =====
  // Наведение: короткий «тик» (SFX 'hover' из js/audio.js, assets/audio/menu_hover.mp3)
  // в момент, когда курсор ПЕРЕМЕЩАЕТСЯ на кнопку. Слушаем pointermove (делегирование
  // на #menu-screen), а не pointerover: Chrome шлёт pointerover и без движения мыши,
  // когда под курсором перерисовывается кнопка (renderSettings после клика по пилюле)
  // или закрывается панель и под курсором оказывается кнопка скрапбука — от такого
  // ложного «тика» после клика и защищает отслеживание hoverBtn. Тик звучит один раз
  // при смене кнопки под курсором (вход на кнопку или переход на соседнюю); движение
  // внутри той же кнопки и по не-кнопкам молчит. На тач-экране наведения нет
  // (pointerType === 'touch'). При выключенных музыке/эффектах playSfx молчит.
  let hoverBtn = null;

  function onMenuPointerMove(e) {
    if (state.phase !== 'menu' && state.phase !== 'goodbye') { hoverBtn = null; return; }
    if (e.pointerType === 'touch') { hoverBtn = null; return; }
    const target = e.target;
    const btn = target && target.closest ? target.closest(MENU_BTN_SELECTOR) : null;
    const live = btn && !btn.disabled && btn.getAttribute('aria-disabled') !== 'true' ? btn : null;
    if (live === hoverBtn) return;
    hoverBtn = live;
    if (live && N.audio && typeof N.audio.playSfx === 'function') N.audio.playSfx('hover');
  }

  // Курсор ушёл с экрана меню (за окно) — сбрасываем кнопку, чтобы возврат на неё снова звучал.
  function onMenuPointerLeave() {
    hoverBtn = null;
  }

  // Нажатие: «клик» (SFX 'click', assets/audio/menu_click.mp3) при клике по любой
  // кнопке меню (мышь, тач-тап, Enter/Space с клавиатуры). Слушатель в фазе
  // перехвата (capture) на #menu-screen: срабатывает ДО обработчика самой кнопки,
  // пока state.phase ещё 'menu' (например, «Начать игру» сразу переводит фазу в
  // 'intro'). Клик по фону панели (не по кнопке) звука не даёт.
  function onMenuButtonClick(e) {
    if (state.phase !== 'menu' && state.phase !== 'goodbye') return;
    const target = e.target;
    const btn = target && target.closest ? target.closest(MENU_BTN_SELECTOR) : null;
    if (!btn || btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
    if (N.audio && typeof N.audio.playSfx === 'function') N.audio.playSfx('click');
  }

  // ===== Инициализация =====
  function init() {
    if (state.inited) return true;
    const screen = byId('menu-screen');
    if (!screen) return false;

    state.inited = true;
    els.screen = screen;
    els.board = byId('menu-board');
    els.dialog = byId('menu-dialog');
    els.dialogCard = byId('menu-dialog-card');
    els.dialogTitle = byId('menu-dialog-title');
    els.dialogBody = byId('menu-dialog-body');
    els.dialogBack = byId('menu-dialog-back');
    els.goodbye = byId('menu-goodbye');
    els.intro = byId('intro-overlay');
    els.introDate = byId('intro-date');
    els.introQuestion = byId('intro-question');

    const savedSpeed = Number(
      N.save && N.save.data && N.save.data.settings && N.save.data.settings.photoSpeed
    );
    state.speedIndex = (Number.isInteger(savedSpeed) && savedSpeed >= 0 && savedSpeed < SPEEDS.length)
      ? savedSpeed : 0;

    document.body.classList.add('menu-active');
    screen.hidden = false;
    if (els.dialog) els.dialog.hidden = true;
    if (els.goodbye) els.goodbye.hidden = true;
    if (els.intro) {
      els.intro.classList.remove('show', 'intro-out');
      els.intro.setAttribute('aria-hidden', 'true');
    }

    buildPhotos();
    state.phase = 'menu';
    startPhotos();

    // Музыка меню: зациклена, стартует после первого жеста (политика браузера).
    syncMenuMusic();

    const on = function (id, fn) {
      const el = byId(id);
      if (el) el.addEventListener('click', fn);
    };
    on('go', function (e) { e.preventDefault(); startSequence(); });
    on('set', function (e) { e.preventDefault(); openDialog('settings', e.currentTarget); });
    on('au', function (e) { e.preventDefault(); openDialog('credits', e.currentTarget); });
    on('ex', function (e) { e.preventDefault(); openDialog('exit', e.currentTarget); });
    on('menu-dialog-close', function () { closeDialog(); });
    on('menu-dialog-back', function () { closeDialog(); });
    on('menu-return', function () { returnFromGoodbye(); });

    if (els.dialog) els.dialog.addEventListener('click', onDialogClick);
    if (els.intro) els.intro.addEventListener('click', onIntroClick);
    // Звуки меню: наведение (pointermove по кнопкам, один тик на вход) и нажатие
    // (click в фазе перехвата — до обработчика кнопки). Делегирование на #menu-screen
    // покрывает скрапбук, панели и экран прощания.
    screen.addEventListener('pointermove', onMenuPointerMove, { passive: true });
    screen.addEventListener('pointerleave', onMenuPointerLeave, { passive: true });
    screen.addEventListener('click', onMenuButtonClick, true);
    window.addEventListener('keydown', onIntroKey, true);
    window.addEventListener('keydown', onDialogKey, true);

    return true;
  }

  N.menu = {
    track: MENU_TRACK,
    init: init,
    // Небольшой диагностический доступ для QA (состояние и шаги без кликов).
    getPhase: function () { return state.phase; },
    speeds: SPEEDS,
    photoCount: PHOTO_COUNT
  };
})();
