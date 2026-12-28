(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // Сюжетный диалог эпизода 1 «Зимний каток»: 5 сцен + финал.
  // Тексты и порядок реплик — по «Диалог/spisok.txt»; картинки диалога —
  // сглаженные производные из assets/dialog/ (собираются tools/smooth_dialog.py
  // из исходников «Диалог/», чтобы спрайты не рябили на высоком DPR).
  // Каждая сцена привязана к своей локации карты:
  //   scene1 — старт у катка, scene2 — на льду, scene3 — палатка «Пицца»,
  //   scene4 — палатка «Розыгрыш», scene5 — у катка вечером, final — финал.
  // focus: [tx, ty] — центр камеры в тайлах, чтобы за спиной героев был вид
  // именно той локации, где идёт сцена (мир продолжает жить под оверлеем).
  // trigger: start | ice (на льду катка) | zone {x,y,w,h} — прямоугольник в тайлах.

  const scenes = [
    {
      id: "scene1",
      label: "Каток",
      place: "Каток",
      focus: [20, 10.6],
      evening: false,
      trigger: {"type": "start"},
      nextToast: "Каток · Выйдите на лёд катка",
      lines: [
        { img: "scene1/01_Ira.png", kind: "talk", who: "ira", text: "Ваняяя! Смотри, сколько здесь людей!" },
        { img: "scene1/02_Vanya.png", kind: "talk", who: "vanya", text: "Да, сегодня, похоже, все решили покататься." },
        { img: "scene1/03_Ira.png", kind: "talk", who: "ira", text: "Надеюсь, я не буду постоянно падать..." },
        { img: "scene1/04_Vanya.png", kind: "talk", who: "vanya", text: "Не переживай. Если что, я тебя поймаю." },
        { img: "scene1/05_Ira.png", kind: "talk", who: "ira", text: "Хах, ну тогда ладно. Только обещай, что не отпустишь мою руку!" },
        { img: "scene1/06_Vanya.png", kind: "talk", who: "vanya", text: "Обещаю ❤️" },
        { img: "scene1/07_action.png", kind: "action", who: "", text: "Ваня и Ира выходят на лёд. Первые минуты Ира немного неуверенно держится на коньках." },
        { img: "scene1/08_Ira.png", kind: "talk", who: "ira", text: "Ваня, подожди! Не так быстро!" },
        { img: "scene1/09_Vanya.png", kind: "talk", who: "vanya", text: "Хорошо, хорошо. Давай потихоньку." },
        { img: "scene1/10_Ira.png", kind: "talk", who: "ira", text: "Вот так гораздо лучше!" },
        { img: "scene1/11_action.png", kind: "action", who: "", text: "Они берутся за руки и начинают кататься вместе." },
        { img: "scene1/12_Ira.png", kind: "talk", who: "ira", text: "Знаешь, а ведь это очень здорово!" },
        { img: "scene1/13_Vanya.png", kind: "talk", who: "vanya", text: "А я тебе говорил." },
        { img: "scene1/14_Ira.png", kind: "talk", who: "ira", text: "Главное, что мы вместе." },
        { img: "scene1/15_Vanya.png", kind: "talk", who: "vanya", text: "И это самое главное." }
      ]
    },
    {
      id: "scene2",
      label: "На льду катка",
      place: "На льду катка",
      focus: [20, 10.5],
      evening: false,
      trigger: {"type": "ice"},
      nextToast: "На льду катка · Загляните к палатке «Пицца»",
      lines: [
        { img: "scene2/01_action.png", kind: "action", who: "", text: "Время незаметно пролетает. Ваня и Ира продолжают кататься, смеяться и держаться за руки." },
        { img: "scene2/02_Ira.png", kind: "talk", who: "ira", text: "Ваня, а сколько мы уже катаемся?" },
        { img: "scene2/03_Vanya.png", kind: "talk", who: "vanya", text: "Кажется, уже два часа!" },
        { img: "scene2/04_Ira.png", kind: "talk", who: "ira", text: "ДВА ЧАСА?! Вот это мы увлеклись!" },
        { img: "scene2/05_Vanya.png", kind: "talk", who: "vanya", text: "Зато как весело!" },
        { img: "scene2/06_Ira.png", kind: "talk", who: "ira", text: "Дааа! Я даже не заметила, как время пролетело." },
        { img: "scene2/07_Vanya.png", kind: "talk", who: "vanya", text: "Зато теперь у нас есть ещё одно замечательное воспоминание." },
        { img: "scene2/08_Ira.png", kind: "talk", who: "ira", text: "И оно точно останется со мной надолго ❤️" }
      ]
    },
    {
      id: "scene3",
      label: "Палатка «Пицца»",
      place: "Палатка «Пицца»",
      focus: [16.5, 21.3],
      evening: false,
      trigger: {"type": "zone", "x": 13.4, "y": 17.2, "w": 5.9, "h": 8.0},
      nextToast: "Палатка «Пицца» · Загляните к палатке «Розыгрыш»",
      lines: [
        { img: "scene3/01_action.png", kind: "action", who: "", text: "После катания ребята замечают небольшой ларёк с пиццей." },
        { img: "scene3/02_Ira.png", kind: "talk", who: "ira", text: "Ваня, смотри! Там пиццу продают!" },
        { img: "scene3/03_Vanya.png", kind: "talk", who: "vanya", text: "О, действительно. Пойдём посмотрим?" },
        { img: "scene3/04_action.png", kind: "action", who: "", text: "Они подходят к ларьку и замечают объявление о бесплатном кусочке пиццы за подписку." },
        { img: "scene3/05_Ira.png", kind: "talk", who: "ira", text: "Подожди, тут написано, что за подписку дают бесплатный кусочек!" },
        { img: "scene3/06_Vanya.png", kind: "talk", who: "vanya", text: "Хм, звучит как выгодное предложение." },
        { img: "scene3/07_Ira.png", kind: "talk", who: "ira", text: "Ну что, подписываемся?" },
        { img: "scene3/08_Vanya.png", kind: "talk", who: "vanya", text: "Конечно!" },
        { img: "scene3/09_action.png", kind: "action", who: "", text: "Ребята подписываются и получают свой кусочек пиццы." },
        { img: "scene3/10_Ira.png", kind: "talk", who: "ira", text: "Урааа! Мы получили пиццу!" },
        { img: "scene3/11_Vanya.png", kind: "talk", who: "vanya", text: "Вот это удачно мы зашли." },
        { img: "scene3/12_Ira.png", kind: "talk", who: "ira", text: "Теперь у нашего свидания есть ещё и пицца!" },
        { img: "scene3/13_Vanya.png", kind: "talk", who: "vanya", text: "А чего ещё желать?" },
        { img: "scene3/14_Ira.png", kind: "talk", who: "ira", text: "Ну... чтобы таких дней было побольше." }
      ]
    },
    {
      id: "scene4",
      label: "Палатка «Розыгрыш»",
      place: "Палатка «Розыгрыш»",
      focus: [24.5, 21.3],
      evening: false,
      trigger: {"type": "zone", "x": 21.6, "y": 17.2, "w": 6.4, "h": 8.0},
      nextToast: "Палатка «Розыгрыш» · Вернитесь к катку",
      lines: [
        { img: "scene4/01_action.png", kind: "action", who: "", text: "Немного дальше ребята замечают ещё один интересный ларёк. Там проводят розыгрыш, для участия в котором нужно заполнить открытку на имя любимого человека." },
        { img: "scene4/02_Ira.png", kind: "talk", who: "ira", text: "Ваня, смотри! Там розыгрыш!" },
        { img: "scene4/03_Vanya.png", kind: "talk", who: "vanya", text: "И что нужно делать?" },
        { img: "scene4/04_Ira.png", kind: "talk", who: "ira", text: "Написано, что надо заполнить открытку на имя любимого человека." },
        { img: "scene4/05_Vanya.png", kind: "talk", who: "vanya", text: "Ну, кажется, мы знаем, кому её заполнять." },
        { img: "scene4/06_Ira.png", kind: "talk", who: "ira", text: "Хихи. Конечно знаем!" },
        { img: "scene4/07_action.png", kind: "action", who: "", text: "Ира берёт открытку и ручку." },
        { img: "scene4/08_Ira.png", kind: "talk", who: "ira", text: "Так... А что же мне написать?" },
        { img: "scene4/09_Vanya.png", kind: "talk", who: "vanya", text: "Напиши то, что чувствуешь." },
        { img: "scene4/10_Ira.png", kind: "talk", who: "ira", text: "Тогда это будет самая милая открытка!" },
        { img: "scene4/11_action.png", kind: "action", who: "", text: "Ира аккуратно заполняет открытку, вписывая имя Вани." },
        { img: "scene4/12_Vanya.png", kind: "talk", who: "vanya", text: "Ну что, готово?" },
        { img: "scene4/13_Ira.png", kind: "talk", who: "ira", text: "Да! Теперь она участвует в розыгрыше!" },
        { img: "scene4/14_Vanya.png", kind: "talk", who: "vanya", text: "Даже если ничего не выиграем, у нас останется ещё одно воспоминание." },
        { img: "scene4/15_Ira.png", kind: "talk", who: "ira", text: "Согласна. Только открытку я бы хотела сохранить." }
      ]
    },
    {
      id: "scene5",
      label: "У катка · вечер",
      place: "У катка · вечер",
      focus: [20, 16.6],
      evening: true,
      trigger: {"type": "zone", "x": 17.4, "y": 14.6, "w": 7.2, "h": 3.0},
      nextToast: "",
      lines: [
        { img: "scene5/01_action.png", kind: "action", who: "", text: "Вечер постепенно подходит к концу. Ваня и Ира стоят рядом с катком, вспоминая, как провели этот день." },
        { img: "scene5/02_Ira.png", kind: "talk", who: "ira", text: "Знаешь, Ваня..." },
        { img: "scene5/03_Vanya.png", kind: "talk", who: "vanya", text: "Что такое?" },
        { img: "scene5/04_Ira.png", kind: "talk", who: "ira", text: "Мне сегодня очень понравилось." },
        { img: "scene5/05_Vanya.png", kind: "talk", who: "vanya", text: "Мне тоже. Два часа на коньках, пицца, розыгрыш..." },
        { img: "scene5/06_Ira.png", kind: "talk", who: "ira", text: "И самое главное — мы были вместе." },
        { img: "scene5/07_Vanya.png", kind: "talk", who: "vanya", text: "Я бы с удовольствием повторил этот день." },
        { img: "scene5/08_Ira.png", kind: "talk", who: "ira", text: "Тогда давай обязательно ещё раз сюда придём!" },
        { img: "scene5/09_Vanya.png", kind: "talk", who: "vanya", text: "Обязательно." },
        { img: "scene5/10_Ira.png", kind: "talk", who: "ira", text: "Спасибо тебе за этот день ❤️" },
        { img: "scene5/11_Vanya.png", kind: "talk", who: "vanya", text: "И тебе спасибо, Ириш." },
        { img: "scene5/12_action.png", kind: "action", who: "", text: "Ира крепче берёт Ваню за руку." },
        { img: "scene5/13_Ira.png", kind: "talk", who: "ira", text: "Пойдём? А то уже холодно." },
        { img: "scene5/14_Vanya.png", kind: "talk", who: "vanya", text: "Пойдём." },
        { img: "scene5/15_action.png", kind: "action", who: "", text: "Они уходят, держась за руки. Камера постепенно отдаляется, оставляя на экране огни катка." }
      ]
    },
  ];

  const final = {
    id: 'final',
    label: "Финал",
    place: "Зимний каток · вечер",
    focus: [20, 11.4],
    evening: true,
    nextToast: 'Вечер у катка · Катайтесь вместе ❤️',
    lines: [
      { img: "final/01_final.png", kind: "action", who: "", text: "Два часа на льду. Один кусочек пиццы. Одна открытка. И два человека, которым хорошо вместе." }
    ]
  };

  N.dialogStory = {
    assetBase: 'assets/dialog/',
    order: ['scene1', 'scene2', 'scene3', 'scene4', 'scene5'],
    // color — цвет текста реплики героя (имя в окне всегда серое #b9b5ae):
    // у Иры розовый #ff5fa2 (как на референсе), у Вани голубой #7cc4ff.
    speakers: {
      ira: { name: 'Ира', color: '#ff5fa2' },
      vanya: { name: 'Ваня', color: '#7cc4ff' }
    },
    scenes: scenes,
    final: final,
    get: function (id) {
      if (id === 'final') return this.final;
      for (let i = 0; i < this.scenes.length; i++) {
        if (this.scenes[i].id === id) return this.scenes[i];
      }
      return null;
    }
  };
})();
