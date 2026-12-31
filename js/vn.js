(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // Визуально-новеллический диалог (эпизоды 1 и 2): оверлей поверх живого мира.
  // Мир под оверлеем не останавливается: камера наводится на локацию сцены
  // (каток, палатка «Пицца», «Розыгрыш», вход у катка), падают снежинки,
  // катаются люди. Текст печатается плавно (CPS символов в секунду), первое
  // нажатие/клик показывает реплику целиком, следующее — переводит дальше.
  // Оформление — по присланному референсу: тёмная фактурная панель, имя
  // серым по центру, реплика героя розовым в кавычках по центру; кнопки
  // «далее» и полосы-напоминания об управлении нет (внизу панели — шеврон).
  const CPS = 48;          // символов в секунду: плавная печать, но не медленно
  const FADE_MS = 260;     // длительность CSS-затухания оверлея
  const SWITCH_MS = 360;   // пауза перед финалом после сцены 5
  const BOOT_DELAY = 380;  // пауза после запуска, чтобы мир успел отрисоваться

  const vn = {
    active: false,
    transitioning: false,
    sceneId: null,
    scene: null,
    lineIndex: 0,
    reveal: 0,
    revealed: 0,
    lineLen: 0,
    lineChars: [],
    lineDone: false,
    friendsOn: false,
    iraImg: '',
    vanyaImg: '',
    andreyImg: '',
    nastyaImg: '',
    // Эпизод 5 «Встреча ребят»: уже ждущие на месте встречи (статичные
    // одиночные спрайты из assets/dialog/ep4/, см. dialog5.js meetFrames).
    maksimImg: '',
    danilImg: '',
    veraImg: '',
    albinaImg: '',
    els: null,
    story: null,
    doneCb: null,
    closeTimer: null,
    switchTimer: null,
    bootTimer: null,
    onClose: null,
    _inited: false,

    hasDone: function (id) {
      const list = (N.save && N.save.data && N.save.data.story) || [];
      return list.indexOf(id) !== -1;
    },

    markDone: function (id) {
      if (!N.save || !N.save.data) return;
      if (!Array.isArray(N.save.data.story)) N.save.data.story = [];
      if (N.save.data.story.indexOf(id) === -1) {
        N.save.data.story.push(id);
        if (N.save.persist) N.save.persist();
      }
    },

    init: function () {
      if (this._inited) return;
      this._inited = true;

      const self = this;
      const byId = function (id) { return document.getElementById(id); };
      const els = this.els = {
        overlay: byId('vn-overlay'),
        stage: byId('vn-stage'),
        actorIra: byId('vn-actor-ira'),
        actorVanya: byId('vn-actor-vanya'),
        actorAndrey: byId('vn-actor-andrey'),
        actorNastya: byId('vn-actor-nastya'),
        // Эпизод 5 «Встреча ребят»: ещё четверо героев (Максим, Вера, Данил,
        // Альбина) — слоты .vn-actor-maksim / -vera / -danil / -albina.
        actorMaksim: byId('vn-actor-maksim'),
        actorVera: byId('vn-actor-vera'),
        actorDanil: byId('vn-actor-danil'),
        actorAlbina: byId('vn-actor-albina'),
        actorAction: byId('vn-actor-action'),
        iraImg: byId('vn-img-ira'),
        vanyaImg: byId('vn-img-vanya'),
        andreyImg: byId('vn-img-andrey'),
        nastyaImg: byId('vn-img-nastya'),
        maksimImg: byId('vn-img-maksim'),
        veraImg: byId('vn-img-vera'),
        danilImg: byId('vn-img-danil'),
        albinaImg: byId('vn-img-albina'),
        actionImg: byId('vn-img-action'),
        // Эпизод 3, сцена 1: полароид фото-момента (#vn-summer-photo) —
        // показывается классом photo-mode на оверлее (поле snapshot реплики).
        summerPhoto: byId('vn-summer-photo'),
        summerPhotoImg: byId('vn-img-summer-photo'),
        // Эпизод 3, сцена 4 «Погрузка вещей»: вырезанное такси (#vn-car поверх
        // спрайтов, под окном диалога) — показывается классом vn-car по
        // scene.carMode.
        car: byId('vn-car'),
        carImg: byId('vn-img-car'),
        box: byId('vn-box'),
        name: byId('vn-name'),
        text: byId('vn-text'),
        // Скрытый слой с полным текстом реплики — это #vn-text (класс vn-text-ghost):
        // он резервирует высоту панели, чтобы строки не прыгали при печати.
        textGhost: byId('vn-text'),
        textLive: byId('vn-text-live')
        // Кнопки «далее» больше нет: внизу панели — шеврон (::after), который
        // проявляется классом .line-done, когда реплика напечатана целиком.
      };
      if (!els.overlay) return;

      [els.iraImg, els.vanyaImg, els.andreyImg, els.nastyaImg,
        els.maksimImg, els.veraImg, els.danilImg, els.albinaImg,
        els.actionImg, els.summerPhotoImg].forEach(function (img) {
        if (!img) return;
        img.addEventListener('load', function () { img.style.visibility = 'visible'; });
        img.addEventListener('error', function () { img.style.visibility = 'hidden'; });
      });

      // Клик/тап в любом месте оверлея (панель, сцена) — шаг диалога.
      els.overlay.addEventListener('click', function (e) {
        e.preventDefault();
        self.advance();
      });
      els.overlay.addEventListener('contextmenu', function (e) { e.preventDefault(); });

      // Клавиатура: Пробел / Enter / E / X / →. Ловим в capture-фазе, чтобы
      // ввод мира (input.js) не копил нажатия, пока открыт диалог.
      window.addEventListener('keydown', function (e) {
        if (!self.active) return;
        const code = e.code;
        const step = code === 'Space' || code === 'Enter' || code === 'KeyE' ||
          code === 'KeyX' || code === 'ArrowRight';
        const move = code === 'ArrowLeft' || code === 'ArrowUp' || code === 'ArrowDown' ||
          code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD';
        if (!step && !move) return;
        e.preventDefault();
        e.stopPropagation();
        if (step && !e.repeat) self.advance();
      }, true);
    },

    // Заранее подгружаем картинки сцены (локальные файлы, ~8–10 МБ на сцену).
    preload: function (scene) {
      if (!scene || scene._preloaded) return;
      scene._preloaded = true;
      const story = this.story || N.dialogStory;
      const base = (story && story.assetBase) || 'assets/dialog/';
      const seen = {};
      const load = function (src) {
        if (!src || seen[src]) return;
        seen[src] = true;
        const img = new Image();
        img.src = src;
      };
      (scene.lines || []).forEach(function (line) {
        if (line.img) load(base + line.img);
        // Эпизод 3, сцена 1: фото-момент — пара одной картинкой (pose)
        // и полароид (snapshot).
        if (line.pose) load(base + line.pose);
        if (line.snapshot) load(base + line.snapshot);
        // Эпизод 3, сцена 1: Ваня с телефоном на звонках (vanya: "vanya_phone.png").
        if (line.vanya) load(base + line.vanya);
      });
      // Летние сцены (эпизод 3): кадры обоих героев по mood (moodFrames).
      const moods = story && story.moodFrames;
      if (moods) {
        Object.keys(moods).forEach(function (k) {
          const mf = moods[k] || {};
          if (mf.ira) load(base + mf.ira);
          if (mf.vanya) load(base + mf.vanya);
        });
      }
      // Эпизод 3, сцена 2: позы Андрея и Насти (friendsFrames, 0..5).
      const ff = story && story.friendsFrames;
      if (ff) {
        ['andrey', 'nastya'].forEach(function (k) {
          (ff[k] || []).forEach(function (f) { load(base + f); });
        });
      }
      // Эпизод 5: статичные фигуры уже ждущих (meetFrames) и возможные
      // пофильмовые переопределения полей maksim/danil/vera/albina.
      const mf5 = story && story.meetFrames;
      if (mf5) {
        ['maksim', 'vera', 'danil', 'albina'].forEach(function (k) {
          if (mf5[k]) load(base + mf5[k]);
        });
      }
      (scene.lines || []).forEach(function (line) {
        ['maksim', 'vera', 'danil', 'albina'].forEach(function (k) {
          if (line[k]) load(base + line[k]);
        });
      });
    },

    firstSolo: function (scene, who) {
      const lines = (scene && scene.lines) || [];
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].kind === 'talk' && lines[i].who === who && lines[i].img) return lines[i].img;
      }
      return '';
    },

    setImage: function (img, src) {
      if (!img || !src) return;
      if (img.getAttribute('data-src') === src) return;
      img.setAttribute('data-src', src);
      img.style.visibility = 'visible';
      img.src = src;
      // Мягкое проявление только сменившейся картинки: без сдвига и
      // масштабирования, чтобы спрайт не перерисовывался «рывочками».
      img.classList.remove('vn-fade');
      void img.offsetWidth;
      img.classList.add('vn-fade');
    },

    clearTimers: function () {
      if (this.closeTimer) { clearTimeout(this.closeTimer); this.closeTimer = null; }
      if (this.switchTimer) { clearTimeout(this.switchTimer); this.switchTimer = null; }
      if (this.bootTimer) { clearTimeout(this.bootTimer); this.bootTimer = null; }
    },

    // Запуск сцены по id ('scene1'…'scene5' или 'final' — эпизод 1;
    // 'ep2_scene1'…'ep2_scene3' — эпизод 2). story — необязательный стори-объект
    // (по умолчанию N.dialogStory), onDone — колбэк после закрытия сцены.
    start: function (id, story, onDone) {
      story = story || N.dialogStory;
      const scene = story && story.get ? story.get(id) : null;
      if (!scene || !this.els || !this.els.overlay) return false;

      this.clearTimers();
      this.story = story;
      this.doneCb = typeof onDone === 'function' ? onDone : null;
      this.sceneId = id;
      this.scene = scene;
      this.active = true;
      this.transitioning = false;
      this.friendsOn = false;

      this.iraImg = this.firstSolo(scene, 'ira') || '';
      this.vanyaImg = this.firstSolo(scene, 'vanya') || '';
      this.andreyImg = '';
      this.nastyaImg = '';
      // Эпизод 5 «Встреча ребят»: статичные фигуры уже ждущих (meetFrames).
      const mf5 = story && story.meetFrames ? story.meetFrames : null;
      this.maksimImg = (mf5 && mf5.maksim) || '';
      this.veraImg = (mf5 && mf5.vera) || '';
      this.danilImg = (mf5 && mf5.danil) || '';
      this.albinaImg = (mf5 && mf5.albina) || '';
      this.preload(scene);

      // Мир за оверлеем: камера на локацию сцены, пара замирает, ввод очищен.
      if (N.world) {
        if (typeof N.world.setFocus === 'function' && scene.focus) {
          N.world.setFocus(scene.focus[0], scene.focus[1]);
        }
        if (typeof N.world.freezePair === 'function') N.world.freezePair();
        N.world.storyCooldown = 0.5;
      }
      if (N.input) {
        if (N.input.clearHeld) N.input.clearHeld();
        if (N.input.clearPresses) N.input.clearPresses();
      }
      if (N.game && N.game.closePairMenu) N.game.closePairMenu();

      const el = this.els;
      el.overlay.classList.toggle('vn-evening', !!scene.evening);
      // Эпизод 2: вместо полноростовых спрайтов — бюсты-эмоции (portraits).
      el.overlay.classList.toggle('vn-portraits', !!(scene.portraits || story.portraits));
      // Эпизод 2, сцена 3: фото-сцена с анимированными стикерами (photoMode) —
      // бюсты скрыты, на сцене #vn-photo-stage (см. css/style.css).
      el.overlay.classList.toggle('vn-photo', !!scene.photoMode);
      // Эпизод 3: летние фигурки на фоне карты (summerMode / story.summerMode) —
      // Ваня слева, Ира справа над окном диалога, лицом друг к другу.
      // Сцена 2 «Встреча у метро» (scene.quartetMode): четыре героя по краям
      // экрана — слева Ваня и Ира, справа Андрей и Настя (класс vn-quartet).
      el.overlay.classList.toggle('vn-summer', !!(scene.summerMode || story.summerMode));
      el.overlay.classList.toggle('vn-quartet', !!scene.quartetMode);
      // Эпизод 3, сцена 5 «Поездка» (scene.rideMode): вид из салона такси
      // (анимированный фон #ep3-ride-bg), спрайты героев скрыты (класс vn-ride,
      // CSS #vn-overlay.vn-summer.vn-ride .vn-actor { display: none }).
      el.overlay.classList.toggle('vn-ride', !!scene.rideMode);
      // Эпизод 3, сцена 4 «Погрузка вещей» (scene.carMode): вырезанное такси
      // #vn-car (#vn-img-car, assets/bg/ep3_taxi_car.png) лежит поверх спрайтов
      // героев, но под окном диалога (#vn-box) — Андрей стоит за машиной.
      el.overlay.classList.toggle('vn-car', !!scene.carMode);
      // Эпизод 3, сцена 6 «Остановка» (scene.stopCarMode): вырезанное такси
      // #vn-stop-car (#vn-img-stop-car, assets/bg/ep3_taxi_car.png) стоит за
      // героями (класс vn-stopcar; .vn-pair получает z-index 2); класс
      // car-leaving добавляет js/episode3.js по хуку fx: "carLeave" — машина
      // уезжает влево (CSS vnStopCarOut).
      el.overlay.classList.toggle('vn-stopcar', !!scene.stopCarMode);
      // Эпизод 4 «Поход в «Пятёрочку»» (scene.storeMode / story.storeMode,
      // поле loc у сцены): персонажи стоят на полу своей локации, а не по
      // краям экрана, — класс ep4-mode и ep4-loc-<loc> (entrance | hall | veg |
      // coal | cash | road) включают раскладку и видимый состав сцены из
      // css/style.css (на входе, в общем зале, у касс и на дороге — все
      // четверо, в овощном отделе — Ира и Настя, у угля — Ваня и Андрей; ноги
      // на проходе/полу/дороге, не на стендах). На дороге (road) к группе
      // применяются лёгкие анимации шага, а ремарка с fx: "nudge" получает
      // класс vn-nudge (js/episode4.js, onStoryLine).
      const store = !!(scene.storeMode || story.storeMode);
      el.overlay.classList.toggle('ep4-mode', store);
      el.overlay.classList.toggle('ep4-loc-entrance', store && scene.loc === 'entrance');
      el.overlay.classList.toggle('ep4-loc-hall', store && scene.loc === 'hall');
      el.overlay.classList.toggle('ep4-loc-veg', store && scene.loc === 'veg');
      el.overlay.classList.toggle('ep4-loc-coal', store && scene.loc === 'coal');
      el.overlay.classList.toggle('ep4-loc-cash', store && scene.loc === 'cash');
      el.overlay.classList.toggle('ep4-loc-road', store && scene.loc === 'road');
      // Эпизод 5 «Встреча ребят» (scene.meetMode / story.meetMode, поле loc
      // у сцены): восемь фигур в кадре 1672×941 локации «место встречи возле
      // берега» — класс ep5-mode и ep5-loc-meet (см. css/style.css): Ваня,
      // Ира, Андрей и Настя впереди слева, Максим, Вера, Данил и Альбина
      // правее и чуть позади. В других сценах новые слоты скрыты (CSS).
      const meet = !!(scene.meetMode || story.meetMode);
      el.overlay.classList.toggle('ep5-mode', meet);
      el.overlay.classList.toggle('ep5-loc-meet', meet && scene.loc === 'meet');
      // Эпизод 5, сцена 2 «Переправа»: три локации (sup — сапы на воде,
      // trail — тропинка к берегу, shore — новый участок берега) и состав
      // сцены (cast: "girls" — только девушки, "guys" — только парни).
      // ep5-cast-* скрывает лишних четверых (CSS), сцена 1 идёт без cast —
      // видны все восемь.
      el.overlay.classList.toggle('ep5-loc-sup', meet && scene.loc === 'sup');
      el.overlay.classList.toggle('ep5-loc-trail', meet && scene.loc === 'trail');
      el.overlay.classList.toggle('ep5-loc-shore', meet && scene.loc === 'shore');
      // Эпизод 5, сцена 3 «Отдых у озера»: локации prep / table / music /
      // water / evening и состав water-сцены: pairs — три пары на сапах,
      // transfer — Андрей и Настя на переднем сапе (переключает
      // js/episode5.js по хуку fx: "transfer").
      el.overlay.classList.toggle('ep5-loc-prep', meet && scene.loc === 'prep');
      el.overlay.classList.toggle('ep5-loc-table', meet && scene.loc === 'table');
      el.overlay.classList.toggle('ep5-loc-music', meet && scene.loc === 'music');
      el.overlay.classList.toggle('ep5-loc-water', meet && scene.loc === 'water');
      el.overlay.classList.toggle('ep5-loc-evening', meet && scene.loc === 'evening');
      el.overlay.classList.toggle('ep5-cast-girls', meet && scene.cast === 'girls');
      el.overlay.classList.toggle('ep5-cast-guys', meet && scene.cast === 'guys');
      el.overlay.classList.toggle('ep5-cast-pairs', meet && scene.cast === 'pairs');
      el.overlay.classList.toggle('ep5-cast-transfer', meet && scene.cast === 'transfer');
      el.overlay.classList.remove('vn-switching', 'action-mode', 'photo-mode', 'who-ira', 'who-vanya',
        'who-andrey', 'who-nastya', 'who-maksim', 'who-danil', 'who-vera', 'who-albina',
        'friends-on', 'car-leaving', 'vn-nudge');
      // Полароид фото-момента эпизода 3: сбрасываем прошлую картинку, чтобы
      // при повторном прохождении снова сработало мягкое проявление.
      if (el.summerPhotoImg) {
        el.summerPhotoImg.removeAttribute('data-src');
        el.summerPhotoImg.removeAttribute('src');
      }
      if (el.box) el.box.classList.remove('narration', 'speaker-ira', 'speaker-vanya', 'speaker-andrey', 'speaker-nastya', 'line-done');
      el.overlay.classList.add('show');
      el.overlay.setAttribute('aria-hidden', 'false');
      document.body.classList.add('vn-active');
      document.body.classList.toggle('vn-evening', !!scene.evening);

      this.setLine(0);
      return true;
    },

    // Текст реплики для показа: слова героев — в кавычках, как в референсе;
    // ремарки-действия (kind: 'action') печатаются без кавычек.
    displayText: function (line) {
      if (!line) return '';
      return line.kind === 'action' ? line.text : '"' + line.text + '"';
    },

    // Показывает реплику lineIndex и запускает печать с начала.
    setLine: function (index) {
      const scene = this.scene;
      if (!scene) return;
      const line = scene.lines[index];
      if (!line) return;
      const el = this.els;
      const story = this.story || N.dialogStory;
      const base = (story && story.assetBase) || 'assets/dialog/';
      const fullText = this.displayText(line);
      const summer = !!(story && story.summerMode);
      const isAction = line.kind === 'action';
      // В эпизодах 1–2 ремарка — совместная поза по центру (action-mode).
      // В летнем VN эпизода 3 (summerMode) ремарки идут с теми же героями на
      // сцене: курсив без имени, актёры и их позы остаются на месте.
      const legacyAction = isAction && !summer;
      // Ключ andrey_phone («Андрей (по телефону)») — это тот же Андрей.
      const who = line.who === 'andrey_phone' ? 'andrey' : line.who;

      this.lineIndex = index;
      this.reveal = 0;
      this.revealed = 0;
      this.lineChars = Array.from(fullText);
      this.lineLen = this.lineChars.length;
      this.lineDone = false;

      // --- Позы и картинки героев (общие для реплик и летних ремарок) ---
      // Эпизод 3 (moodFrames): кадр меняется у обоих героев сразу по mood
      // реплики, в том числе когда говорят новые герои (Максим, Андрей, Настя).
      // Эпизоды 1–2 (без moodFrames): картинку меняет только её говорящий.
      const moods = story && story.moodFrames;
      if (line.mood != null && moods && moods[line.mood]) {
        const mf = moods[line.mood];
        if (mf.ira) this.iraImg = mf.ira;
        if (mf.vanya) this.vanyaImg = mf.vanya;
      } else if (!moods && !isAction) {
        if (who === 'ira' && line.img) this.iraImg = line.img;
        else if (who === 'vanya' && line.img) this.vanyaImg = line.img;
      }
      // Эпизод 3: поле vanya у реплики переопределяет кадр Вани (vanya_phone.png
      // на телефонных звонках, в т.ч. на репликах собеседника — Ваня слушает).
      if (line.vanya) this.vanyaImg = line.vanya;
      // Эпизод 3, сцена 2: позы Андрея и Насти 0..5 (лист 2×6, нарезка
      // tools/ep3_friends.py); поза держится, пока следующая реплика не задаст новую.
      const fp = story && story.friendsFrames;
      if (fp) {
        if (line.andrey != null && fp.andrey && fp.andrey[line.andrey]) {
          this.andreyImg = fp.andrey[line.andrey];
        }
        if (line.nastya != null && fp.nastya && fp.nastya[line.nastya]) {
          this.nastyaImg = fp.nastya[line.nastya];
        }
      }
      // Эпизод 5: статичные фигуры уже ждущих (meetFrames из start()) и
      // необязательные переопределения кадра у отдельной реплики.
      if (line.maksim) this.maksimImg = line.maksim;
      if (line.vera) this.veraImg = line.vera;
      if (line.danil) this.danilImg = line.danil;
      if (line.albina) this.albinaImg = line.albina;

      // --- Режим сцены и активный говорящий ---
      if (legacyAction) {
        // Эпизоды 1–2: совместная поза (пара на одной картинке) по центру,
        // сольные спрайты прячем, панель — без имени (рассказчик).
        el.overlay.classList.remove('photo-mode', 'who-ira', 'who-vanya', 'who-andrey', 'who-nastya',
          'who-maksim', 'who-danil', 'who-vera', 'who-albina', 'friends-on');
        el.overlay.classList.add('action-mode');
        this.setImage(el.actionImg, base + line.img);
      } else {
        el.overlay.classList.remove('action-mode', 'photo-mode');
        const talk = !isAction;
        el.overlay.classList.toggle('who-ira', talk && who === 'ira');
        el.overlay.classList.toggle('who-vanya', talk && who === 'vanya');
        el.overlay.classList.toggle('who-andrey', talk && who === 'andrey');
        el.overlay.classList.toggle('who-nastya', talk && who === 'nastya');
        // Эпизод 5 «Встреча ребят»: ещё четверо говорящих — Максим, Данил,
        // Вера, Альбина (классы who-* для подсветки активного на ep5-mode).
        el.overlay.classList.toggle('who-maksim', talk && who === 'maksim');
        el.overlay.classList.toggle('who-danil', talk && who === 'danil');
        el.overlay.classList.toggle('who-vera', talk && who === 'vera');
        el.overlay.classList.toggle('who-albina', talk && who === 'albina');
        // Эпизод 3, сцена 2: Андрей и Настя появляются в кадре по полю friends
        // (с ремарки «Через некоторое время в кадре появляются Андрей и Настя.»)
        // и остаются на сцене до конца сцены.
        if (scene.quartetMode) {
          if (line.friends) this.friendsOn = true;
          el.overlay.classList.toggle('friends-on', !!this.friendsOn);
        }
        this.setImage(el.iraImg, base + this.iraImg);
        this.setImage(el.vanyaImg, base + this.vanyaImg);
        if (el.andreyImg && this.andreyImg) this.setImage(el.andreyImg, base + this.andreyImg);
        if (el.nastyaImg && this.nastyaImg) this.setImage(el.nastyaImg, base + this.nastyaImg);
        // Эпизод 5: статичные фигуры уже ждущих (видны только в ep5-mode).
        if (el.maksimImg && this.maksimImg) this.setImage(el.maksimImg, base + this.maksimImg);
        if (el.veraImg && this.veraImg) this.setImage(el.veraImg, base + this.veraImg);
        if (el.danilImg && this.danilImg) this.setImage(el.danilImg, base + this.danilImg);
        if (el.albinaImg && this.albinaImg) this.setImage(el.albinaImg, base + this.albinaImg);

        // Эпизод 3, сцена 1: фото-момент. pose — пара одной картинкой БЕЗ ФОНА
        // (pair_kiss.png) вместо двух фигурок (класс action-mode показывает
        // #vn-actor-action по центру, см. CSS #vn-overlay.vn-summer.action-mode);
        // snapshot — полароид (polaroid.png): класс photo-mode прячет фигурки
        // и показывает #vn-summer-photo. Текст, имя и цвет говорящего остаются
        // обычными (реплика — не ремарка).
        if (summer && line.pose) {
          el.overlay.classList.add('action-mode');
          this.setImage(el.actionImg, base + line.pose);
        }
        if (summer && line.snapshot) {
          el.overlay.classList.add('photo-mode');
          this.setImage(el.summerPhotoImg, base + line.snapshot);
        }
      }

      // --- Окно диалога: имя, цвет реплики или ремарка ---
      if (isAction) {
        if (el.box) {
          el.box.classList.add('narration');
          el.box.classList.remove('speaker-ira', 'speaker-vanya', 'speaker-andrey', 'speaker-nastya');
        }
        if (el.name) {
          el.name.textContent = '';
          el.name.style.color = '';
        }
        // Ремарка — серо-бежевый курсив (цвет из CSS .vn-box.narration):
        // снимаем цвет говорящего, выставленный на предыдущей реплике.
        if (el.textGhost) el.textGhost.style.color = '';
        if (el.textLive) el.textLive.style.color = '';
      } else {
        const sp = (story.speakers && story.speakers[line.who]) || { name: '', color: '#ff5fa2' };
        if (el.box) {
          el.box.classList.remove('narration');
          el.box.classList.toggle('speaker-ira', who === 'ira');
          el.box.classList.toggle('speaker-vanya', who === 'vanya');
          el.box.classList.toggle('speaker-andrey', who === 'andrey');
          el.box.classList.toggle('speaker-nastya', who === 'nastya');
        }
        if (el.name) {
          el.name.textContent = sp.name;
          // Имя в окне всегда серое (#b9b5ae из CSS .vn-name), как в референсе.
          el.name.style.color = '';
        }
        // Цвет реплики — по говорящему (js/content/dialog3.js: speakers):
        // Ира розовая, Ваня голубая, Максим янтарный, Андрей мятный, Настя сиреневая.
        if (el.textGhost) el.textGhost.style.color = sp.color;
        if (el.textLive) el.textLive.style.color = sp.color;
      }

      // Полный текст — невидимым слоем (резервирует высоту, строки не прыгают),
      // видимый слой печатается по символам.
      if (el.textGhost) el.textGhost.textContent = fullText;
      if (el.textLive) el.textLive.textContent = '';
      if (el.box) {
        el.box.classList.add('typing');
        el.box.classList.remove('line-done');
      }
      // Хук сцены (например, очередь эпизода 2 реагирует на ремарки).
      if (story && typeof story.onLine === 'function') {
        story.onLine(line, index);
      }
    },

    // Плавная печать: вызывается каждый кадр из engine.loop, пока диалог открыт.
    update: function (dt) {
      if (!this.active || this.transitioning || !this.scene || this.lineDone) return;
      this.reveal += dt * CPS;
      const chars = this.lineChars;
      if (this.reveal >= this.lineLen) {
        this.reveal = this.lineLen;
        this.revealed = this.lineLen;
        this.lineDone = true;
        if (this.els.textLive) this.els.textLive.textContent = chars.join('');
        if (this.els.box) {
          this.els.box.classList.remove('typing');
          this.els.box.classList.add('line-done');
        }
      } else {
        const n = Math.floor(this.reveal);
        if (n !== this.revealed) {
          this.revealed = n;
          if (this.els.textLive) this.els.textLive.textContent = chars.slice(0, n).join('');
        }
      }
    },

    completeLine: function () {
      if (this.lineDone || !this.scene) return;
      this.reveal = this.lineLen;
      this.revealed = this.lineLen;
      this.lineDone = true;
      if (this.els.textLive) this.els.textLive.textContent = this.lineChars.join('');
      if (this.els.box) {
        this.els.box.classList.remove('typing');
        this.els.box.classList.add('line-done');
      }
    },

    // Клик / клавиша: печатающуюся реплику показываем целиком, следующую — открываем.
    advance: function () {
      if (!this.active || this.transitioning || !this.scene) return;
      if (!this.lineDone) {
        this.completeLine();
        return;
      }
      if (this.lineIndex < this.scene.lines.length - 1) {
        this.setLine(this.lineIndex + 1);
      } else {
        this.finishScene();
      }
    },

    finishScene: function () {
      const scene = this.scene;
      if (!scene) return;
      const id = scene.id;

      if (id === 'final') {
        this.markDone('final');
        this.close(scene.nextToast || '');
        return;
      }

      this.markDone(id);

      // После сцены 5 сразу переходим к финальному экрану (без возврата в мир).
      if (id === 'scene5') {
        this.transitioning = true;
        if (this.els.overlay) this.els.overlay.classList.add('vn-switching');
        const self = this;
        this.switchTimer = setTimeout(function () {
          self.switchTimer = null;
          if (self.els.overlay) self.els.overlay.classList.remove('vn-switching');
          self.transitioning = false;
          self.start('final');
        }, SWITCH_MS);
        return;
      }

      this.close(scene.nextToast || '');
    },

    // Плавно закрывает диалог и возвращает камеру к паре.
    close: function (toastText) {
      if (!this.active || !this.els || !this.els.overlay) return;
      const self = this;
      const id = this.sceneId;
      this.transitioning = true;
      this.els.overlay.classList.remove('show');
      this.els.overlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('vn-active', 'vn-evening');

      if (this.closeTimer) clearTimeout(this.closeTimer);
      this.closeTimer = setTimeout(function () {
        self.closeTimer = null;
        self.active = false;
        self.transitioning = false;
        self.scene = null;
        self.sceneId = null;
        self.friendsOn = false;
        const el = self.els;
        el.overlay.classList.remove('vn-evening', 'vn-portraits', 'vn-photo', 'vn-summer', 'who-ira', 'who-vanya', 'who-andrey', 'who-nastya', 'vn-quartet', 'vn-ride', 'vn-car', 'vn-stopcar', 'car-leaving', 'friends-on', 'action-mode', 'photo-mode', 'vn-switching', 'vn-nudge');
        // Эпизод 4: снимаем режим магазина и локацию (ep4-mode / ep4-loc-*).
        el.overlay.classList.remove('ep4-mode', 'ep4-loc-entrance', 'ep4-loc-hall', 'ep4-loc-veg', 'ep4-loc-coal', 'ep4-loc-cash', 'ep4-loc-road');
        // Эпизод 5: снимаем режим встречи возле берега (ep5-mode / ep5-loc-*),
        // состав сцены (ep5-cast-*) и подсветку новых говорящих; картинки уже
        // ждущих героев сбрасываем.
        el.overlay.classList.remove('ep5-mode', 'ep5-loc-meet', 'ep5-loc-sup', 'ep5-loc-trail',
          'ep5-loc-shore', 'ep5-cast-girls', 'ep5-cast-guys',
          'ep5-loc-prep', 'ep5-loc-table', 'ep5-loc-music', 'ep5-loc-water', 'ep5-loc-evening',
          'ep5-cast-pairs', 'ep5-cast-transfer',
          'who-maksim', 'who-danil', 'who-vera', 'who-albina');
        [el.maksimImg, el.veraImg, el.danilImg, el.albinaImg].forEach(function (img) {
          if (!img) return;
          img.removeAttribute('data-src');
          img.removeAttribute('src');
        });
        if (el.summerPhotoImg) {
          el.summerPhotoImg.removeAttribute('data-src');
          el.summerPhotoImg.removeAttribute('src');
        }
        if (el.box) el.box.classList.remove('narration', 'speaker-ira', 'speaker-vanya', 'speaker-andrey', 'speaker-nastya', 'line-done');
        if (N.world) {
          if (N.world.clearFocus) N.world.clearFocus();
          N.world.storyCooldown = 0.45;
        }
        if (N.input) {
          if (N.input.clearHeld) N.input.clearHeld();
          if (N.input.clearPresses) N.input.clearPresses();
        }
        // Трекер сам подтянет следующий субквест по сохранённому сюжету.
        if (N.game && N.game.syncQuest) {
          N.game.syncQuest();
        }
        if (typeof self.onClose === 'function') self.onClose(id);
        const cb = self.doneCb;
        self.doneCb = null;
        if (typeof cb === 'function') cb(id);
      }, FADE_MS);
    },

    // Проверка сюжетных триггеров (вызывается из main.js каждый кадр).
    // Сцены идут строго по порядку и срабатывают только в своей локации:
    //   scene2 — на льду катка, scene3 — у палатки «Пицца»,
    //   scene4 — у палатки «Розыгрыш», scene5 — у входа на каток.
    checkTriggers: function () {
      if (this.active || this.transitioning) return false;
      if (!N.dialogStory || !N.world || !N.world.leader) return false;
      if (N.engine && N.engine.cutscene && N.engine.cutscene.active) return false;
      if (N.world.location !== 'rink') return false;
      const ch = N.world.chapter;
      if (!ch || ch.id !== 'test') return false;
      if (N.world.pose || N.world.lock > 0 || N.world.storyCooldown > 0) return false;

      const order = N.dialogStory.order || [];
      let nextId = null;
      for (let i = 0; i < order.length; i++) {
        if (!this.hasDone(order[i])) { nextId = order[i]; break; }
      }
      if (!nextId) return false;

      const scene = N.dialogStory.get(nextId);
      if (!scene || !this.triggerSatisfied(scene)) return false;
      return this.start(nextId);
    },

    triggerSatisfied: function (scene) {
      const trig = scene.trigger || {};
      const lead = N.world.leader;
      if (!lead) return false;
      const tx = lead.x / 16;
      const ty = lead.y / 16;
      if (trig.type === 'start') return true;
      if (trig.type === 'ice') return N.world.onIce(lead.x, lead.y);
      if (trig.type === 'zone') {
        return tx >= trig.x && tx <= trig.x + trig.w &&
          ty >= trig.y && ty <= trig.y + trig.h;
      }
      return false;
    },

    // Первая сцена запускается в начале игры (после отрисовки первого кадра).
    scheduleBootStart: function () {
      if (!N.dialogStory || this.hasDone('scene1')) return;
      if (!N.world || !N.world.chapter || N.world.chapter.id !== 'test') return;
      const self = this;
      if (this.bootTimer) clearTimeout(this.bootTimer);
      this.bootTimer = setTimeout(function () {
        self.bootTimer = null;
        if (self.active) return;
        if (N.engine && N.engine.cutscene && N.engine.cutscene.active) return;
        self.start('scene1');
      }, BOOT_DELAY);
    }
  };

  N.vn = vn;
})();
