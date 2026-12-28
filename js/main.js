(function () {
  'use strict';

  const N = window.NASH2026;

  // M3: текущая глава
  N.game = {
    currentChapterIndex: 0,
    chapters: N.chapters,
    _booted: false
  };

  function boot() {
    if (N.game._booted) return;
    const canvas = document.getElementById('game');
    if (!canvas) return;
    N.game._booted = true;

    // Продолжаем с сохранённой главы, если она валидна.
    const saved = Number(N.save.data.chapter);
    const startIdx = (Number.isInteger(saved) && saved >= 0 && saved < N.chapters.length)
      ? saved
      : 0;
    N.game.currentChapterIndex = startIdx;

    N.sprites.init();
    N.world.init(N.chapters[startIdx]);
    // Фоновая музыка карты: у эпизода 1 это зацикленный саундтрек.
    if (N.audio) N.audio.syncTrack(N.chapters[startIdx] && N.chapters[startIdx].music);
    N.input.init();
    N.engine.init(canvas);
    // Сюжетный диалог эпизода 1: оверлей, ввод и автозапуск первой сцены.
    if (N.vn) {
      N.vn.init();
      N.vn.scheduleBootStart();
    }
    // Постоянный квест: после загрузки сохранения сразу показываем текущую задачу.
    if (typeof N.game.syncQuest === 'function') N.game.syncQuest();
    N.engine.start();

    // M3: функция обновления HUD (месяц и счетчик)
    N.game.updateHUD = function () {
      const ch = N.chapters[N.game.currentChapterIndex];
      const monthEl = document.getElementById('hud-month');
      const counterEl = document.getElementById('hud-counter');

      if (monthEl) {
        monthEl.textContent = ch ? ch.month : '';
      }
      if (counterEl) {
        // Счётчик — только 12 месяцев. Тестовая карта в подсчёт не входит.
        const months = (N.game.chapters || []).filter(function (item) {
          return item && item.id !== 'test';
        });
        const memories = N.save.data.memories || [];
        const collected = months.filter(function (item) {
          return memories.indexOf(item.id) !== -1;
        }).length;
        counterEl.textContent = collected + '/' + months.length;
      }
    };

    // Кадровый хук: движок (engine.js) — единственный игровой цикл,
    // здесь только необязательные обновления интерфейса.
    N.game.onFrame = function () {
      N.game.checkChapterDone();
      // Сюжетные сцены эпизода 1 в своих локациях (каток, палатки, вход);
      // под заставкой перехода в эпизод 2 не запускаются.
      if (!(N.episode2 && N.episode2.active) &&
          N.vn && typeof N.vn.checkTriggers === 'function') N.vn.checkTriggers();
      N.game.updateHUD();
      N.game.syncActionButton();
      // Пробел открывает/закрывает список действий пары.
      if (N.input.consumePress && N.input.consumePress('menu')) N.game.togglePairMenu();
      N.game.syncPairMenu();
    };

    // Контекстная кнопка действия: живёт в DOM поверх канваса.
    const actionBtn = document.getElementById('action-btn');
    const actionToast = document.getElementById('action-toast');
    const actionNote = document.getElementById('action-note');
    const questTitle = document.getElementById('quest-title');
    const questGoal = document.getElementById('quest-goal');
    const questSubs = document.getElementById('quest-subs');
    let noteTimer = null;
    let actionState = null;
    let questState = '';

    N.game.syncActionButton = function () {
      if (!actionBtn) return;
      const zone = N.world.nearInteraction;
      const visible = !!zone && !N.engine.cutscene.active && !(N.world.lock > 0) &&
        !(N.vn && N.vn.active) && !(N.episode2 && N.episode2.active);
      const label = visible && zone ? (zone.label || zone.id) : '';
      const state = (visible ? '1' : '0') + '|' + label;
      if (state === actionState) return;
      actionState = state;

      actionBtn.classList.toggle('show', visible);
      actionBtn.setAttribute('aria-label', label ? 'Действие: ' + label : 'Действие');
      actionBtn.title = label;
    };

    // Постоянный квест в трекере (левый верхний угол): название локации
    // и жёлтая подстрока — что нужно сделать. Разделители: «·», «—» или «:».
    function splitQuestText(text) {
      const raw = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
      const seps = [' · ', ' — ', ': '];
      for (let i = 0; i < seps.length; i++) {
        const sep = seps[i];
        const at = raw.indexOf(sep);
        if (at > 0 && at + sep.length < raw.length) {
          const title = raw.slice(0, at).trim();
          let goal = raw.slice(at + sep.length).trim();
          if (goal) goal = goal.charAt(0).toUpperCase() + goal.slice(1);
          return { title: title, goal: goal };
        }
      }
      return { title: raw, goal: '' };
    }

    // Субквесты под текущей задачей: «✓» — выполнено, «○» — впереди.
    // Текущий шаг показан жёлтой строкой .quest-goal и здесь не повторяется.
    function renderQuestSubs(subs) {
      if (!questSubs) return;
      questSubs.textContent = '';
      for (let i = 0; i < subs.length; i++) {
        const sub = subs[i];
        if (!sub.text) continue;
        const done = sub.state === 'done';
        const row = document.createElement('span');
        row.className = 'quest-sub ' + (done ? 'is-done' : 'is-todo');
        row.setAttribute('role', 'listitem');
        const mark = document.createElement('span');
        mark.className = 'quest-sub-mark';
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = done ? '✓' : '○';
        const label = document.createElement('span');
        label.className = 'quest-sub-text';
        label.textContent = sub.text;
        row.appendChild(mark);
        row.appendChild(label);
        questSubs.appendChild(row);
      }
    }

    function questSignature(data) {
      const subs = data.subquests.map(function (s) {
        return (s.state === 'done' ? '1' : '0') + ':' + s.text;
      }).join('|');
      return data.title + '\u0001' + data.goal + '\u0001' + subs;
    }

    // Квест висит постоянно, пока его не сменит следующий (без таймера).
    // Принимает объект { title, goal, subquests: [{ text, state }] }
    // или строку «Локация · Задача» (тогда список субквестов пуст).
    N.game.showQuest = function (quest) {
      if (!actionToast) return;
      let data;
      if (quest && typeof quest === 'object') {
        data = {
          title: String(quest.title == null ? '' : quest.title).replace(/\s+/g, ' ').trim(),
          goal: String(quest.goal == null ? '' : quest.goal).replace(/\s+/g, ' ').trim(),
          subquests: (Array.isArray(quest.subquests) ? quest.subquests : []).map(function (s) {
            return {
              text: String(s && s.text != null ? s.text : '').replace(/\s+/g, ' ').trim(),
              state: s && s.state === 'done' ? 'done' : 'todo'
            };
          }).filter(function (s) { return !!s.text; })
        };
      } else {
        const raw = String(quest == null ? '' : quest).replace(/\s+/g, ' ').trim();
        const parts = raw ? splitQuestText(raw) : { title: '', goal: '' };
        data = { title: parts.title, goal: parts.goal, subquests: [] };
      }
      if (!data.title) {
        questState = '';
        actionToast.classList.remove('show', 'has-goal', 'has-subs');
        if (questTitle) questTitle.textContent = '';
        if (questGoal) questGoal.textContent = '';
        renderQuestSubs([]);
        return;
      }
      const sig = questSignature(data);
      if (actionToast.classList.contains('show') && sig === questState) return;
      questState = sig;
      if (questTitle) questTitle.textContent = data.title;
      if (questGoal) questGoal.textContent = data.goal;
      renderQuestSubs(data.subquests);
      actionToast.classList.toggle('has-goal', !!data.goal);
      actionToast.classList.toggle('has-subs', data.subquests.length > 0);
      actionToast.classList.remove('show');
      void actionToast.offsetWidth;
      actionToast.classList.add('show');
    };

    // Восстанавливает текущий квест по миру и прогрессу сюжета
    // (старт/загрузка, прокат, выход из проката, финал). Субквесты эпизода 1
    // описаны в js/content/quests.js и вычисляются по состоянию, а не по
    // разовым вызовам showQuest — поэтому трекер не расходится с игрой.
    N.game.syncQuest = function () {
      if (!N.world) return;
      const story = (N.save && N.save.data && N.save.data.story) || [];
      const quest = N.quests && typeof N.quests.quest === 'function'
        ? N.quests.quest(N.world, story)
        : null;
      N.game.showQuest(quest || '');
    };

    // Короткая подсказка о действии (внизу по центру) — не трогает квест.
    N.game.showToast = function (text) {
      if (!actionNote) return;
      const raw = String(text == null ? '' : text).trim();
      if (!raw) return;
      actionNote.textContent = raw;
      actionNote.classList.add('show');
      clearTimeout(noteTimer);
      noteTimer = setTimeout(function () {
        actionNote.classList.remove('show');
      }, 2400);
    };

    // Действия пары: панель над кнопкой «X» (Пробел или сердечко).
    const pairBtn = document.getElementById('pair-btn');
    const pairMenu = document.getElementById('pair-menu');
    let pairMenuOpen = false;

    function pairMenuAllowed() {
      return !N.engine.cutscene.active && !(N.world.lock > 0) && !N.world.pose &&
        !(N.vn && N.vn.active) && !(N.episode2 && N.episode2.active);
    }

    N.game.syncPairMenu = function () {
      if (!pairMenu) return;
      const allowed = pairMenuAllowed();
      if (!allowed) pairMenuOpen = false;

      pairMenu.classList.toggle('show', pairMenuOpen && allowed);
      if (pairBtn) {
        pairBtn.classList.toggle('show', allowed);
        pairBtn.setAttribute('aria-expanded', pairMenuOpen && allowed ? 'true' : 'false');
      }

      const handsBtn = pairMenu.querySelector('[data-pair="hands"]');
      if (handsBtn) {
        const holding = !!N.world.holdingHands;
        const label = holding ? 'Отпустить партнёра' : 'Взяться за ручки';
        if (handsBtn.textContent !== label) handsBtn.textContent = label;
        handsBtn.classList.toggle('active', holding);
      }
    };

    N.game.togglePairMenu = function () {
      if (!pairMenu || !pairMenuAllowed()) return;
      pairMenuOpen = !pairMenuOpen;
      N.game.syncPairMenu();
    };

    N.game.closePairMenu = function () {
      pairMenuOpen = false;
      N.game.syncPairMenu();
    };

    if (pairBtn) {
      pairBtn.addEventListener('click', function (e) {
        e.preventDefault();
        N.game.togglePairMenu();
        // Enter на сфокусированном «♥» не должен заодно запускать действие у объекта.
        if (N.input && N.input.consumePress) N.input.consumePress('action');
      });
    }

    if (pairMenu) {
      pairMenu.addEventListener('click', function (e) {
        const btn = e.target && e.target.closest ? e.target.closest('.pair-action') : null;
        if (!btn) return;
        e.preventDefault();
        if (!pairMenuAllowed()) return;

        const action = btn.getAttribute('data-pair');
        if (action === 'hug') {
          if (N.world.startPose('hug')) N.game.showToast('Обнялись');
        } else if (action === 'kiss') {
          if (N.world.startPose('kiss')) N.game.showToast('Поцеловались');
        } else if (action === 'hands') {
          if (N.world.holdingHands) {
            N.world.releasePartner();
            N.game.showToast('Отпустили руки');
          } else {
            N.world.holdHands();
            N.game.showToast('Держимся за руки');
          }
        }
        // Если меню выбрано с клавиатуры (Enter на кнопке), это нажатие не
        // должно заодно запускать действие у объекта в мире.
        if (N.input && N.input.consumePress) N.input.consumePress('action');
        N.game.closePairMenu();
      });
    }

    // Действия в мире: вход в прокат, аренда коньков у стойки и выход на каток.
    N.game.onInteract = function (zone) {
      if (!zone) return;
      if (zone.id === 'rental') {
        N.world.enterRental();
        return;
      }
      if (zone.id === 'rent-skates') {
        N.world.rentSkates();
        return;
      }
      if (zone.id === 'rental-exit') {
        N.world.exitRental();
        return;
      }
      N.game.showToast(zone.label || 'Действие');
    };

    if (actionBtn) {
      actionBtn.addEventListener('click', function (e) {
        e.preventDefault();
        if (N.engine.cutscene.active || N.world.lock > 0) return;
        if (N.world.nearInteraction) N.world.interact(N.world.nearInteraction);
      });
    }

    N.game.updateHint = function () {
      const hint = document.getElementById('hint');
      if (!hint) return;
      const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
      hint.textContent = coarse
        ? 'Тяни пальцем — идти · ♥ — действия пары'
        : 'WASD / стрелки — идти · Пробел — действия пары';
    };
    N.game.updateHint();
  }

  N.game.checkChapterDone = function () {
    if (N.engine.cutscene.chapterDone) {
      N.engine.cutscene.chapterDone = false;
      N.game.advanceChapter();
    }
  };

  N.game.advanceChapter = function (keepCutscene) {
    const gc = N.game;
    const chapters = gc.chapters;
    const current = chapters[gc.currentChapterIndex];

    // Тестовая площадка — демо-сцена, а не глава сюжета: катсцена на катке
    // не должна переключать карту на следующую (плейсхолдерную) главу.
    // Катсцена сама дойдёт до fade-out и закроется.
    if (current && current.id === 'test') {
      return;
    }

    // Найдем следующую главу, которой еще не было
    let nextIdx = gc.currentChapterIndex + 1;

    // Если глава уже отмечена как пройденная — пропускаем её
    while (nextIdx < chapters.length) {
      const ch = chapters[nextIdx];
      if (N.save.data.memories.includes(ch.id)) {
        // уже проходили — пропускаем катсцену, сразу к следующей
        nextIdx++;
        continue;
      }
      break;
    }

    if (nextIdx >= chapters.length) {
      // все главы пройдены — финал
      N.game.startFinale();
      return;
    }

    gc.currentChapterIndex = nextIdx;
    N.save.data.chapter = nextIdx;
    N.save.persist();
    N.world.init(chapters[gc.currentChapterIndex]);
    // Музыка следует за картой: у новой главы свой трек или тишина.
    if (N.audio) N.audio.syncTrack(chapters[gc.currentChapterIndex] && chapters[gc.currentChapterIndex].music);

    const cs = N.engine.cutscene;
    cs.photos = [];
    cs.narrationLines = [];
    cs.dialogLines = [];
    cs.nextChapterId = null;
    cs.typewriterPos = 0;
    cs.lineTimer = 0;

    // Из катсцены карта меняется под непрозрачным оверлеем: сам fade-out
    // продолжает engine.updateCutscene, поэтому состояние катсцены не сбрасываем.
    if (!keepCutscene) {
      cs.active = false;
      cs.chapterComplete = false;
      cs.waitForNext = false;
      cs.photoIndex = 0;
      cs.photoLoading = false;
      cs.mapAdvanced = false;
      cs.fadeAlpha = 0;
      cs.fadeDir = 'in';
    }

    if (typeof N.game.updateHint === 'function') N.game.updateHint();
  };

  N.game.startFinale = function () {
    // M3: экран благодарности + переход в галерею
    // Пока просто алерт, позже — отдельный экран
    if (N.audio) N.audio.stop();
    setTimeout(() => {
      window.alert('Спасибо, что прошли это время вместе!\nГалерея открыта.');
      // Переходим в галерею — пока просто возвращаемся в меню
      N.game.showGallery();
    }, 1500);
  };

  N.game.showGallery = function () {
    // M3: Galerie view — пока переходим на новую "экран"
    // В реальности здесь будет рендеринг галереи
    setTimeout(() => {
      // просто перезагружаем или переходим куда-то
      window.location.hash = 'gallery';
    }, 500);
  };

  N.game.boot = boot;

  // M5: запуск игры из главного меню. «Начать игру» начинает историю заново:
  // сбрасываем прогресс (глава, сцены, воспоминания), настройки сохраняем,
  // убираем меню и запускаем boot() с первой главой (эпизод 1, каток).
  N.game.startFromMenu = function () {
    if (N.save && typeof N.save.newGame === 'function') N.save.newGame();
    document.body.classList.remove('menu-active');
    const menu = document.getElementById('menu-screen');
    if (menu) menu.hidden = true;
    boot();
  };

  // Точка входа. Сначала показываем главное меню (js/menu.js): оно держит
  // музыку меню и по «Начать игру» через интро вызывает startFromMenu().
  // Если разметки меню нет — сразу boot(), чтобы игра не осталась чёрным экраном.
  function entry() {
    const menuStarted = !!(N.menu && typeof N.menu.init === 'function' && N.menu.init());
    if (!menuStarted) boot();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', entry);
  } else {
    entry();
  }
})();