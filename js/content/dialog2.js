(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // Сюжетный диалог эпизода 2: три сцены.
  //   ep2_scene1 — «Очередь у павильона» (17 реплик + 2 ремарки) по scene 1.txt;
  //   ep2_scene2 — «Выставка» (17 реплик + 1 ремарка) по scene 2.txt;
  //   ep2_scene3 — «Фотографируемся» (25 реплик) по scene 3.txt — диалог с
  //                анимациями: фото-стикеры из листа «Пиксельные фотостикеры:
  //                он и она» (assets/dialog/ep2/photo/, tools/ep2_photo.py).
  // Спрайты-бюсты — из листа «Пиксельные эмоции зимних героев» (обычный
  // наряд: бордовый кардиган и тёмная юбка у Иры, чёрный свитер у Вани);
  // нарезаны скриптом tools/ep2_sprites.py в assets/dialog/ep2/.
  // portraits: true — движок (js/vn.js) показывает не полноростовые спрайты
  // 1128×1080, а бюсты-эмоции 180×160 по краям сцены.
  //
  // Хуки сцен (их читает story.onLine в js/episode2.js):
  //   queue у реплики — подсказка локации очереди (сцена 1):
  //     "lookback" — Ира поворачивается и смотрит назад (вид со спины),
  //     "front"    — Ира снова стоит к нам лицом,
  //     "advance"  — очередь движется, пара идёт ко входу павильона.
  //   hall у реплики (сцена 2):
  //     "look"     — камера зала переезжает к огромной конструкции в центре.
  //   photoMode: true (сцена 3) — вместо бюстов на сцене фото-стикеры:
  //     photo — ключ позы из photoPoses (кто с телефоном, кто позирует),
  //     fx    — анимация реплики:
  //       "step"     — модель делает шаг вправо («Чуть-чуть правее...»),
  //       "stepLeft" — Ира делает шаг влево («Вставай сюда»),
  //       "turn"     — Ира поворачивается к свету,
  //       "snap1"    — вспышка затвора («Всё, готов.»),
  //       "snap2"    — вспышка затвора («Именно. Всё, готово!»).
  //   После закрытия сцены 3 js/episode2.js показывает совместное фото
  //   (assets/dialog/ep2/photo/photo_session.png) на 5 секунд.

  const scenes = [
    {
      id: "ep2_scene1",
      label: "Очередь у павильона",
      place: "Очередь у павильона",
      portraits: true,
      nextToast: "Очередь у павильона",
      lines: [
        { img: "portraits/ira_calm.png", kind: "talk", who: "ira", text: "Ну что, Ваня, кажется, мы пришли." },
        { img: "portraits/vanya_calm.png", kind: "talk", who: "vanya", text: "Ага. Только вот я не ожидал, что здесь будет столько людей." },
        { img: "portraits/ira_surprised.png", kind: "talk", who: "ira", text: "Я тоже. Посмотри, сколько народу!" },
        { img: "portraits/vanya_content.png", kind: "talk", who: "vanya", text: "Интересно, долго ещё стоять?" },
        { img: "portraits/ira_attentive.png", kind: "talk", who: "ira", text: "Надеюсь, не очень. А то мы так до закрытия не попадём." },
        { img: "portraits/vanya_attentive.png", kind: "talk", who: "vanya", text: "Да ладно, думаю, очередь движется. Вон, люди понемногу заходят." },
        { img: "portraits/ira_soft.png", kind: "talk", who: "ira", text: "Ну, будем надеяться." },
        { img: "scene1/pair_lookback.png", kind: "action", who: "", queue: "lookback", text: "Ира немного поворачивается и смотрит назад." },
        { img: "portraits/ira_surprised.png", kind: "talk", who: "ira", queue: "lookback", text: "Ваня, ты только посмотри, сколько людей уже за нами!" },
        { img: "portraits/vanya_surprised.png", kind: "talk", who: "vanya", queue: "front", text: "Ого! А ведь когда мы пришли, здесь было гораздо свободнее." },
        { img: "portraits/ira_soft.png", kind: "talk", who: "ira", text: "Хорошо, что мы не опоздали ещё сильнее." },
        { img: "portraits/vanya_warm.png", kind: "talk", who: "vanya", text: "Зато будет время всё обсудить, пока стоим." },
        { img: "portraits/ira_attentive.png", kind: "talk", who: "ira", text: "Например?" },
        { img: "portraits/vanya_content.png", kind: "talk", who: "vanya", text: "Например, что мы будем делать, когда наконец попадём внутрь." },
        { img: "portraits/ira_calm.png", kind: "talk", who: "ira", text: "Для начала осмотримся. А там уже решим." },
        { img: "portraits/vanya_happy.png", kind: "talk", who: "vanya", text: "Звучит как план." },
        { img: "scene1/pair_together.png", kind: "action", who: "", queue: "advance", text: "Очередь постепенно движется вперёд. Спустя некоторое время ребята наконец подходят ко входу." },
        { img: "portraits/ira_happy2.png", kind: "talk", who: "ira", text: "Ну всё, кажется, наша очередь!" },
        { img: "portraits/vanya_warm.png", kind: "talk", who: "vanya", text: "Наконец-то. Пойдём?" }
      ]
    },
    {
      id: "ep2_scene2",
      label: "Выставка",
      place: "Выставка",
      portraits: true,
      nextToast: "Выставка · Идите вглубь зала",
      lines: [
        { img: "portraits/ira_surprised.png", kind: "talk", who: "ira", text: "Вау..." },
        { img: "portraits/vanya_surprised.png", kind: "talk", who: "vanya", text: "Ничего себе. Вот это да!" },
        { img: "portraits/ira_happy.png", kind: "talk", who: "ira", text: "Здесь намного красивее, чем я представляла." },
        { img: "portraits/vanya_happy.png", kind: "talk", who: "vanya", text: "Согласен. Посмотри на потолок! Сколько там всего навешано." },
        { img: "portraits/ira_surprised.png", kind: "talk", who: "ira", text: "А эти конструкции... Они выглядят так необычно. Как будто попали в какой-то другой мир." },
        { img: "portraits/vanya_attentive.png", kind: "talk", who: "vanya", text: "Мне нравится, как здесь сделали освещение. Смотри, вон там всё синее, а чуть дальше уже красное." },
        { img: "portraits/ira_happy2.png", kind: "talk", who: "ira", text: "Да! И оно ещё меняется. Из-за этого всё вокруг выглядит совершенно по-разному." },
        { img: "portraits/vanya_happy.png", kind: "talk", who: "vanya", text: "Такое ощущение, будто находишься не на выставке, а внутри какого-то фантастического фильма." },
        { img: "portraits/ira_soft.png", kind: "talk", who: "ira", text: "Причём очень красивого фильма." },
        { img: "portraits/vanya_content.png", kind: "talk", who: "vanya", text: "И немного загадочного." },
        { img: "portraits/ira_attentive.png", kind: "talk", who: "ira", text: "Мне кажется, здесь можно очень долго ходить и каждый раз замечать что-нибудь новое." },
        { img: "portraits/vanya_warm.png", kind: "talk", who: "vanya", text: "Тогда нам точно не стоит торопиться." },
        { img: "portraits/ira_soft.png", kind: "talk", who: "ira", text: "Конечно. Мы же сюда не просто так пришли." },
        { img: "scene1/pair_together.png", kind: "action", who: "", hall: "look", text: "Ребята немного останавливаются, рассматривая огромную конструкцию в центре зала." },
        { img: "portraits/vanya_warm.png", kind: "talk", who: "vanya", text: "Знаешь, мне нравится это место." },
        { img: "portraits/ira_soft.png", kind: "talk", who: "ira", text: "Мне тоже. Здесь какая-то особенная атмосфера." },
        { img: "portraits/vanya_content.png", kind: "talk", who: "vanya", text: "Хорошо, что мы всё-таки сюда выбрались." },
        { img: "portraits/ira_happy.png", kind: "talk", who: "ira", text: "Ага. Думаю, этот день нам запомнится." }
      ]
    },
    {
      id: "ep2_scene3",
      label: "Фотографируемся",
      place: "Выставка",
      portraits: true,
      photoMode: true,
      nextToast: "Выставка",
      lines: [
        { img: "portraits/ira_attentive.png", kind: "talk", who: "ira", text: "Ваня, подожди!", photo: "talk" },
        { img: "portraits/vanya_attentive.png", kind: "talk", who: "vanya", text: "Что такое?", photo: "talk" },
        { img: "portraits/ira_happy2.png", kind: "talk", who: "ira", text: "Смотри, какое здесь красивое место!", photo: "admire" },
        { img: "portraits/vanya_happy.png", kind: "talk", who: "vanya", text: "О, действительно. Особенно свет красиво падает.", photo: "admire" },
        { img: "portraits/ira_happy.png", kind: "talk", who: "ira", text: "Слушай, а давай сфоткаемся?", photo: "pair" },
        { img: "portraits/vanya_content.png", kind: "talk", who: "vanya", text: "А почему бы и нет?", photo: "pair" },
        { img: "portraits/ira_happy2.png", kind: "talk", who: "ira", text: "Давай сначала тебя сфотографирую. Встань вот сюда, на фоне этой конструкции.", photo: "ira_shoots" },
        { img: "portraits/vanya_attentive.png", kind: "talk", who: "vanya", text: "Так нормально?", photo: "ira_shoots" },
        { img: "portraits/ira_attentive.png", kind: "talk", who: "ira", text: "Чуть-чуть правее... Вот! И не двигайся.", photo: "ira_shoots", fx: "step" },
        { img: "portraits/vanya_content.png", kind: "talk", who: "vanya", text: "Я теперь даже не знаю, куда смотреть.", photo: "ira_shoots2" },
        { img: "portraits/ira_happy.png", kind: "talk", who: "ira", text: "Просто смотри вперёд!", photo: "ira_shoots" },
        { img: "portraits/vanya_happy.png", kind: "talk", who: "vanya", text: "Всё, готов.", photo: "ira_shoots", fx: "snap1" },
        { img: "portraits/ira_happy2.png", kind: "talk", who: "ira", text: "Отлично! Получилось очень красиво.", photo: "ira_shoots" },
        { img: "portraits/vanya_content.png", kind: "talk", who: "vanya", text: "Теперь моя очередь быть фотографом.", photo: "vanya_shoots" },
        { img: "portraits/ira_attentive.png", kind: "talk", who: "ira", text: "Только постарайся сделать хорошее фото!", photo: "vanya_shoots" },
        { img: "portraits/vanya_warm.png", kind: "talk", who: "vanya", text: "Постараюсь. Вставай сюда.", photo: "vanya_shoots", fx: "stepLeft" },
        { img: "portraits/ira_calm.png", kind: "talk", who: "ira", text: "Так?", photo: "vanya_shoots" },
        { img: "portraits/vanya_happy.png", kind: "talk", who: "vanya", text: "Да, отлично. Можешь немного повернуться к свету?", photo: "vanya_shoots", fx: "turn" },
        { img: "portraits/ira_shy.png", kind: "talk", who: "ira", text: "Вот так?", photo: "vanya_shoots" },
        { img: "portraits/vanya_content.png", kind: "talk", who: "vanya", text: "Именно. Всё, готово!", photo: "vanya_shoots", fx: "snap2" },
        { img: "portraits/ira_attentive.png", kind: "talk", who: "ira", text: "Ну как?", photo: "check" },
        { img: "portraits/vanya_happy.png", kind: "talk", who: "vanya", text: "Очень даже хорошо получилось.", photo: "check" },
        { img: "portraits/ira_shy.png", kind: "talk", who: "ira", text: "Надеюсь, ты не врёшь.", photo: "check" },
        { img: "portraits/vanya_warm.png", kind: "talk", who: "vanya", text: "Можешь сама потом проверить.", photo: "talk" },
        { img: "portraits/ira_happy.png", kind: "talk", who: "ira", text: "Обязательно проверю!", photo: "talk" }
      ]
    }
  ];

  // Позы фото-сцены (сцена 3): left — левая фигурка (Ира), right — правая
  // (Ваня), single — одна картинка пары по центру. Ключи — имена PNG в
  // assets/dialog/ep2/photo/ (без расширения).
  //   talk   — пара просто стоит/разговаривает без телефонов (pair_talk.png из
  //            scene1/pair_together.png): реплики 0–1 («Ваня, подожди!» /
  //            «Что такое?») и 23–24 («Можешь сама потом проверить» / «Обязательно
  //            проверю!») — по диалогу ребята просто болтают, а не фотографируются.
  //   admire — оба со спины с телефонами смотрят на зал (исправленный лист
  //            «Чиби-пара со смартфонами со спины»: ira_back_phone + vanya_back_phone).
  //   ira_shoots/ira_shoots2 — Ира ФОТОГРАФИРУЕТ (ira_camera из присланного листа
  //            «Чиби-фотограф и парень со спины»: телефон в двух руках, лучи «!»),
  //            Ваня ПОЗИРУЕТ СПИНОЙ (vanya_pose_back оттуда же).
  //   vanya_shoots — Ваня ФОТОГРАФИРУЕТ лицом к Ире (vanya_camera: телефон направлен
  //            на Иру, а не селфи), Ира ПОЗИРУЕТ СПИНОЙ (ira_pose_back из «Кавайная
  //            фотосъёмка: девушка и парень»).
  //   check  — оба смотрят в телефоны (ira_phone + vanya_phone).
  const photoPoses = {
    talk: { single: "pair_talk" },
    admire: { left: "ira_back_phone", right: "vanya_back_phone" },
    pair: { single: "pair_phone" },
    ira_shoots: { left: "ira_camera", right: "vanya_pose_back" },
    ira_shoots2: { left: "ira_camera", right: "vanya_pose_back" },
    vanya_shoots: { left: "ira_pose_back", right: "vanya_camera" },
    check: { left: "ira_phone", right: "vanya_phone" },
    selfie: { single: "pair_selfie" },
    love: { single: "pair_love" }
  };

  N.dialogStory2 = {
    id: "ep2",
    episode: 2,
    assetBase: "assets/dialog/ep2/",
    portraits: true,
    // color — цвет текста реплики героя (имя в окне всегда серое #b9b5ae):
    // у Иры розовый #ff5fa2 (как на референсе), у Вани голубой #7cc4ff.
    speakers: {
      ira: { name: "Ира", color: "#ff5fa2" },
      vanya: { name: "Ваня", color: "#7cc4ff" }
    },
    order: ["ep2_scene1", "ep2_scene2", "ep2_scene3"],
    scenes: scenes,
    photoPoses: photoPoses,
    get: function (id) {
      for (let i = 0; i < this.scenes.length; i++) {
        if (this.scenes[i].id === id) return this.scenes[i];
      }
      return null;
    }
  };
})();
