(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});
  const KEY = 'nash2026.save.v1';
  const VERSION = 2;

  function defaults() {
    return {
      version: VERSION,
      chapter: 0,
      memories: [],
      story: [],
      settings: { music: true, sfx: true },
      finished: false
    };
  }

  N.save = {
    data: defaults(),

    load: function () {
      try {
        const raw = localStorage.getItem(KEY);
        const data = raw ? JSON.parse(raw) : null;
        this.data = Object.assign(defaults(), data || {});
        this.data.settings = Object.assign(defaults().settings, (data && data.settings) || {});
        if (!Array.isArray(this.data.memories)) this.data.memories = [];
        // Пройденные сюжетные сцены эпизода 1 (scene1…scene5, final): список id.
        if (!Array.isArray(this.data.story)) this.data.story = [];
        this.data.story = this.data.story.filter(function (id) { return typeof id === 'string'; });

        // Миграция v1 -> v2: в старых сборках вход на каток уводил с тестовой
        // площадки на ch01 и сохранял chapter:1 + memory 'test'. Сбрасываем на
        // стартовую сцену только такой испорченный сейв; обычный прогресс
        // сохраняет chapter и memories, получая лишь новую версию схемы.
        if (data && (Number(data.version) || 1) < VERSION) {
          const corrupted = this.data.memories.indexOf('test') !== -1 ||
            (this.data.chapter === 1 && this.data.memories.length <= 1);
          this.data.memories = this.data.memories.filter(function (id) { return id !== 'test'; });
          if (corrupted) this.data.chapter = 0;
          this.data.version = VERSION;
          this.persist();
        }
      } catch (e) {
        this.data = defaults();
      }
      return this.data;
    },

    persist: function () {
      try {
        localStorage.setItem(KEY, JSON.stringify(this.data));
      } catch (e) {
        // на file:// localStorage может быть недоступен — играем без сохранения
      }
    },

    reset: function () {
      this.data = defaults();
      this.persist();
    },

    // M5: новая игра из главного меню — сбрасываем прогресс (номер главы,
    // пройденные сцены, воспоминания, финал), но оставляем настройки
    // (музыка, скорость смены фото и т.п.).
    newGame: function () {
      const prev = this.data && this.data.settings ? Object.assign({}, this.data.settings) : {};
      this.data = defaults();
      this.data.settings = Object.assign(defaults().settings, prev);
      this.persist();
    }
  };

  N.save.load();
})();
