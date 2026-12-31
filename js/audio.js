(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // Громкость фоновой музыки (0..1). Композиция играет тихо фоном под игру.
  const MUSIC_VOLUME = 0.6;
  // Короткие звуковые эффекты интерфейса (не музыка, не зацикливаются).
  // hover — «тик» при наведении на кнопки главного меню (присланный
  // assets/audio/menu_hover.mp3, ~0.49 с; сам клип тихий — пик −12.9 дБ, поэтому
  // громкость 0.9: слышно поверх музыки меню 0.6, но без перекрытия).
  // click — «клик» при нажатии на кнопку меню (присланный assets/audio/menu_click.mp3,
  // 1.0 с; пик −3.2 дБ, громкость 0.7 — на уровне музыки меню, без перекрытия).
  // voices — сколько копий в пуле: быстрое движение/клики не обрезают предыдущий звук.
  const SFX_DEFS = {
    hover: { src: 'assets/audio/menu_hover.mp3', volume: 0.9, voices: 3 },
    click: { src: 'assets/audio/menu_click.mp3', volume: 0.7, voices: 3 }
  };
  // События, после первого из которых браузер разрешает звук (политика автоплея).
  const UNLOCK_EVENTS = ['pointerdown', 'touchstart', 'keydown', 'click'];

  // Фоновая музыка карты. У главы может быть поле music (путь к аудиофайлу):
  // трек зацикливается и играет всё время, пока герои находятся на карте этой
  // главы (включая под-сцены вроде павильона проката и катсцены). Когда глава
  // меняется на другую (без music), музыка останавливается.
  N.audio = {
    el: null,           // HTMLAudioElement с текущим треком
    wanted: '',         // трек, который должен звучать на текущей карте
    track: '',          // трек, уже загруженный в el
    unlocked: false,    // было ли уже взаимодействие пользователя со страницей
    blocked: false,     // последний play() отклонён политикой автоплея
    loadFailed: false,  // файл трека не загрузился (игра продолжает работать без звука)
    error: null,
    sfx: null,          // пулы коротких звуков по именам (hover и т. д.)
    _inited: false,
    _sfxInited: false,
    _hiddenPause: false,
    // Плавная громкость (эпизод 5, сцена 3 «Отдых у озера»): множитель 0..1
    // к MUSIC_VOLUME и таймер перехода; fadeMusic(scale, ms).
    musicScale: 1,
    _fadeTimer: null,

    init: function () {
      if (this._inited) return;
      this._inited = true;
      this._initSfx();

      const self = this;

      const onGesture = function () {
        self.unlocked = true;
        // Браузер не дал запустить звук до первого жеста — пробуем снова.
        if (self.wanted && self.musicEnabled()) self._tryPlay();
      };
      UNLOCK_EVENTS.forEach(function (name) {
        window.addEventListener(name, onGesture, { capture: true, passive: true });
      });

      // Свёрнутая вкладка — звук на паузе; вернулись — продолжаем с того же места.
      document.addEventListener('visibilitychange', function () {
        if (!self.el || !self.wanted) return;
        if (document.hidden) {
          self._hiddenPause = !self.el.paused;
          if (self._hiddenPause) self.el.pause();
        } else if (self._hiddenPause) {
          self._hiddenPause = false;
          if (self.musicEnabled()) self._tryPlay();
        }
      });
    },

    musicEnabled: function () {
      const settings = N.save && N.save.data && N.save.data.settings;
      return !settings || settings.music !== false;
    },

    sfxEnabled: function () {
      const settings = N.save && N.save.data && N.save.data.settings;
      return !settings || settings.sfx !== false;
    },

    _ensureElement: function () {
      if (this.el) return this.el;
      const el = new Audio();
      el.loop = true;
      el.preload = 'auto';
      el.volume = MUSIC_VOLUME;
      el.setAttribute('playsinline', '');
      el.setAttribute('aria-hidden', 'true');

      const self = this;
      // Страховка на случай, если браузер не зациклил трек сам.
      el.addEventListener('ended', function () {
        if (!self.wanted || !self.musicEnabled()) return;
        try { el.currentTime = 0; } catch (e) {}
        self._tryPlay();
      });
      // Ошибка загрузки не должна ломать игру: просто играем без музыки.
      el.addEventListener('error', function () {
        self.loadFailed = true;
        self.error = 'load';
        // Сбрасываем загруженный путь: следующий syncTrack попробует загрузить трек заново.
        self.track = '';
      });
      el.addEventListener('playing', function () {
        self.blocked = false;
        self.error = null;
      });

      this.el = el;
      return el;
    },

    _load: function (src) {
      const el = this._ensureElement();
      this.track = src;
      this.loadFailed = false;
      this.error = null;
      this.blocked = false;
      el.loop = true;
      el.volume = MUSIC_VOLUME * this.musicScale;
      el.src = src;
      try { el.currentTime = 0; } catch (e) {}
      try { el.load(); } catch (e) {}
    },

    _tryPlay: function () {
      const el = this.el;
      if (!el || !this.wanted || this.loadFailed || !this.musicEnabled()) return;
      if (!el.paused) {
        this.blocked = false;
        return;
      }
      let p;
      try {
        p = el.play();
      } catch (e) {
        this.blocked = true;
        this.error = e && e.name ? e.name : String(e);
        return;
      }
      if (p && typeof p.then === 'function') {
        const self = this;
        p.then(function () {
          self.blocked = false;
          self.unlocked = true;
        }).catch(function (err) {
          // Обычно NotAllowedError: звук включится после первого жеста.
          self.blocked = true;
          self.error = err && err.name ? err.name : String(err);
        });
      }
    },

    // Заранее готовим пул коротких звуков: наведение на кнопку должно звучать
    // мгновенно, без задержки на загрузку файла.
    _initSfx: function () {
      if (this._sfxInited) return;
      this._sfxInited = true;
      const sfx = {};
      Object.keys(SFX_DEFS).forEach(function (name) {
        const def = SFX_DEFS[name];
        const pool = [];
        for (let i = 0; i < (def.voices || 1); i++) {
          const a = new Audio();
          a.preload = 'auto';
          a.src = def.src;
          a.volume = def.volume;
          a.setAttribute('playsinline', '');
          a.setAttribute('aria-hidden', 'true');
          pool.push(a);
        }
        sfx[name] = {
          name: name,
          src: def.src,
          volume: def.volume,
          pool: pool,
          index: 0,
          plays: 0,      // попыток воспроизведения
          started: 0,    // успешно стартовало
          errors: 0,     // отклонено (например, автоплей до первого жеста)
          lastError: null
        };
      });
      this.sfx = sfx;
    },

    // Короткий звуковой эффект по имени ('hover' — наведение на кнопки меню).
    // Возвращает true, если play() удалось запустить. Уважает настройки звука:
    // при выключенной музыке (settings.music === false) или выключенных эффектах
    // (settings.sfx === false) эффекты молчат. До первого жеста пользователя
    // браузер может отклонить play() (политика автоплея) — это не ошибка консоли,
    // просто тишина до первого клика/клавиши.
    playSfx: function (name) {
      this.init();
      const sfx = this.sfx && this.sfx[name];
      if (!sfx) return false;
      if (!this.musicEnabled() || !this.sfxEnabled()) return false;
      const el = sfx.pool[sfx.index];
      sfx.index = (sfx.index + 1) % sfx.pool.length;
      sfx.plays++;
      sfx.lastError = null;
      try { el.currentTime = 0; } catch (e) {}
      let p;
      try {
        p = el.play();
      } catch (e) {
        sfx.errors++;
        sfx.lastError = e && e.name ? e.name : String(e);
        return false;
      }
      if (p && typeof p.then === 'function') {
        p.then(function () {
          sfx.started++;
        }).catch(function (err) {
          sfx.errors++;
          sfx.lastError = err && err.name ? err.name : String(err);
        });
      } else {
        sfx.started++;
      }
      return true;
    },

    // Главная точка входа: какой трек должен играть на текущей карте.
    // Пустой путь (или глава без music) останавливает музыку.
    syncTrack: function (src) {
      this.init();
      const next = src || '';
      this.wanted = next;

      if (!next || !this.musicEnabled()) {
        this._pauseAndReset();
        return;
      }

      // Новый трек всегда начинается с полной громкости (musicScale = 1):
      // приглушение/затухание сцены 3 эпизода 5 не наследуется следующим треком.
      if (this.track !== next || !this.el) {
        if (this._fadeTimer) { clearInterval(this._fadeTimer); this._fadeTimer = null; }
        this.musicScale = 1;
        this._load(next);
      }
      this._tryPlay();
    },

    _pauseAndReset: function () {
      const el = this.el;
      this._hiddenPause = false;
      this.blocked = false;
      if (!el) return;
      if (!el.paused) el.pause();
      try { el.currentTime = 0; } catch (e) {}
    },

    // Полная остановка (например, перед финальным экраном).
    stop: function () {
      this.wanted = '';
      if (this._fadeTimer) { clearInterval(this._fadeTimer); this._fadeTimer = null; }
      this.musicScale = 1;
      this._pauseAndReset();
    },

    // Плавно меняет громкость музыки: scale 0..1 — доля от MUSIC_VOLUME (0.6),
    // ms — длительность перехода. Предыдущий переход отменяется; scale = 0
    // оставляет трек играть беззвучно (финальный кадр «Отдыха у озера»).
    fadeMusic: function (scale, ms, done) {
      this.init();
      const target = Math.max(0, Math.min(1, Number(scale)));
      if (!isFinite(target)) return;
      this.musicScale = target;
      if (this._fadeTimer) { clearInterval(this._fadeTimer); this._fadeTimer = null; }
      const el = this.el;
      const goal = MUSIC_VOLUME * target;
      if (!el || !(ms > 0)) {
        if (el) el.volume = goal;
        if (typeof done === 'function') done();
        return;
      }
      const self = this;
      const start = el.volume;
      const nowFn = function () {
        return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      };
      const t0 = nowFn();
      this._fadeTimer = setInterval(function () {
        const k = Math.min(1, (nowFn() - t0) / ms);
        el.volume = Math.max(0, Math.min(1, start + (goal - start) * k));
        if (k >= 1) {
          clearInterval(self._fadeTimer);
          self._fadeTimer = null;
          if (typeof done === 'function') done();
        }
      }, 40);
    },

    isPlaying: function () {
      return !!(this.el && !this.el.paused && !this.el.ended);
    }
  };
})();
