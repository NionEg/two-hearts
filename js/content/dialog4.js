(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // Сюжетный диалог эпизода 4 «Поход в «Пятёрочку»» + переход «По дороге к месту
  // встречи»: 7 сцен. Сцены 1–6 — по сценарию «Диалог/Episode 4/
  // Сцена_поход_в_Пятёрочку.txt» (копии сцен — scene 1..6.txt):
  //   сцена 1 «Вход в «Пятёрочку»» (ep4_scene1, 6 строк: 4 реплики + 2 ремарки) —
  //     все четверо у входа в магазин (assets/bg/ep4_store_entrance.png);
  //   сцена 2 «Общий зал» (ep4_scene2, 5 строк: 4 реплики + 1 ремарка) —
  //     все четверо в проходе общего зала (assets/bg/ep4_store_hall.png);
  //   сцена 3 «Овощной отдел» (ep4_scene3, 4 строки: 3 реплики + 1 ремарка) —
  //     только Ира и Настя у овощных стеллажей (assets/bg/ep4_store_veg.png);
  //   сцена 4 «Отдел с углём» (ep4_scene4, 4 строки: 2 реплики + 2 ремарки) —
  //     только Ваня и Андрей у угля (assets/bg/ep4_store_coal.png);
  //   сцена 5 «Касса» (ep4_scene5, 4 строки: 3 реплики + 1 ремарка) —
  //     все четверо у касс (assets/bg/ep4_store_cash.png);
  //   сцена 6 «Возле магазина» (ep4_scene6, 6 строк: 4 реплики + 2 ремарки) —
  //     все четверо снова на фоне входа в магазин (assets/bg/ep4_store_entrance.png).
  //   сцена 7 «По дороге к месту встречи» (ep4_scene7, 63 строки: 59 реплик +
  //     4 ремарки) — по «Диалог/Episode 4/Переходная_сцена_по_дороге_к_ребятам.txt»
  //     (копия сцены — scene 7.txt): улица по пути к месту встречи с Максимом,
  //     Данилом, Верой и Альбиной (assets/bg/ep4_road.png, слой #ep4-road);
  //     ремарки — «Все смеются.» (25), «Настя смеётся и слегка толкает Андрея
  //     плечом.» (47, fx: "nudge" — лёгкий наклон Насти к Андрею), «Ребята
  //     продолжают идти по улице.» (55) и финальная ремарка про Максима, Веру,
  //     Альбину и Данила (62); реплики — Андрей 18, Настя 17, Ваня 14, Ира 10.
  //
  // Режим сцен — storeMode: true вместе с summerMode: true (те же летние
  // спрайты, что в эпизоде 3: assets/dialog/ep3/vanya_0..7, ira_0..7,
  // andrey_0..5, nastya_0..5 — наряд и герои те же, день тот же — 26.07.2026).
  // js/vn.js по scene.loc добавляет оверлею класс ep4-mode + ep4-loc-<loc>:
  // вместо общей раскладки по краям экрана персонажи стоят на полу своей
  // локации (проценты кадра 1672×941: --ax — центр по X, --ay — линия ступней
  // по Y, --ah — рост; см. css/style.css): на входе, в общем зале и у касс —
  // все четверо, в овощном отделе — только Ира и Настя, у угля — только Ваня
  // и Андрей, на дороге (road) — все четверо на асфальте. На полу, а не на
  // стендах: ноги каждого персонажа приходятся на проход/тротуар/зону перед
  // кассой/дорогу.
  //
  // Позы: mood 0..7 — кадры Вани и Иры (как в эпизоде 3), andrey/nastya 0..5 —
  // позы Андрея и Насти (общие friendsFrames). Поля накопительные: у каждой
  // строки заданы mood, andrey и nastya.
  // Цвета реплик (имя в окне всегда серое #b9b5ae): Ира — розовая #ff5fa2,
  // Ваня — голубой #7cc4ff, Андрей — мятный #8ee6a2, Настя — сиреневый #c79bff.
  // Слова автора «У овощного отдела», «У касс», «Возле магазина» — заголовки
  // локаций: они стали подписями сцен (nextToast) и названиями слоёв, в текст
  // реплик и ремарок не входят; «Тем временем Ваня и Андрей нашли уголь.» —
  // первая ремарка сцены 4.

  const scenes = [
    {
      id: "ep4_scene1",
      label: "Вход в «Пятёрочку»",
      place: "Вход в «Пятёрочку»",
      loc: "entrance",
      storeMode: true,
      summerMode: true,
      nextToast: "Вход в «Пятёрочку»",
      lines: [
        { kind: "action", text: "После разговора с Максимом ребята направились в сторону магазина.", mood: 0, andrey: 1, nastya: 0 },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Ну что, придётся немного изменить планы. Заодно сходим в магазин." },
        { kind: "talk", who: "andrey", mood: 4, andrey: 2, nastya: 1, text: "Главное, чтобы Максим больше ничего не вспомнил." },
        { kind: "talk", who: "nastya", mood: 4, andrey: 1, nastya: 2, text: "Не переживай. Если вспомнит, отправим его самого." },
        { kind: "talk", who: "ira", mood: 7, andrey: 1, nastya: 1, text: "Ладно, пошли, пока он не придумал ещё список покупок." },
        { kind: "action", text: "Ребята подошли к «Пятёрочке» и зашли внутрь.", mood: 7, andrey: 1, nastya: 1 }
      ]
    },
    {
      id: "ep4_scene2",
      label: "Общий зал",
      place: "Общий зал магазина",
      loc: "hall",
      storeMode: true,
      summerMode: true,
      nextToast: "Общий зал",
      lines: [
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Так, нам нужны уголь и овощи. Давайте разделимся, так быстрее будет." },
        { kind: "talk", who: "ira", mood: 6, andrey: 1, nastya: 1, text: "Мы с Настей тогда посмотрим овощи." },
        { kind: "talk", who: "andrey", mood: 0, andrey: 2, nastya: 1, text: "А мы с Ваней найдём уголь." },
        { kind: "talk", who: "nastya", mood: 0, andrey: 1, nastya: 2, text: "Хорошо. Встретимся возле касс." },
        { kind: "action", text: "Ира и Настя направились к овощному отделу, а Ваня с Андреем пошли искать уголь.", mood: 7, andrey: 1, nastya: 1 }
      ]
    },
    {
      id: "ep4_scene3",
      label: "Овощной отдел",
      place: "Овощной отдел",
      loc: "veg",
      storeMode: true,
      summerMode: true,
      nextToast: "Овощной отдел",
      lines: [
        { kind: "talk", who: "nastya", mood: 0, andrey: 1, nastya: 2, text: "Так, какие овощи будем брать?" },
        { kind: "talk", who: "ira", mood: 1, andrey: 1, nastya: 1, text: "Давай посмотрим, что есть свежего. Нам же к шашлыкам." },
        { kind: "talk", who: "nastya", mood: 4, andrey: 1, nastya: 2, text: "Согласна. Возьмём несколько разных, чтобы всем хватило." },
        { kind: "action", text: "Девушки выбрали овощи и сложили их в пакет.", mood: 4, andrey: 1, nastya: 1 }
      ]
    },
    {
      id: "ep4_scene4",
      label: "Отдел с углём",
      place: "Отдел с углём",
      loc: "coal",
      storeMode: true,
      summerMode: true,
      nextToast: "Отдел с углём",
      lines: [
        { kind: "action", text: "Тем временем Ваня и Андрей нашли уголь.", mood: 0, andrey: 1, nastya: 0 },
        { kind: "talk", who: "andrey", mood: 4, andrey: 2, nastya: 1, text: "Вот, вроде то, что нужно." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Давай берём и идём к кассе. Девчонки, наверное, уже закончили." },
        { kind: "action", text: "Они взяли уголь и направились к кассам.", mood: 7, andrey: 1, nastya: 0 }
      ]
    },
    {
      id: "ep4_scene5",
      label: "Касса",
      place: "Касса",
      loc: "cash",
      storeMode: true,
      summerMode: true,
      nextToast: "Касса",
      lines: [
        { kind: "talk", who: "ira", mood: 6, andrey: 1, nastya: 1, text: "А вот и вы. Нашли уголь?" },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Да, всё на месте. Овощи тоже взяли?" },
        { kind: "talk", who: "nastya", mood: 4, andrey: 1, nastya: 2, text: "Конечно. Можно оплачивать." },
        { kind: "action", text: "Ребята выложили покупки на кассу и рассчитались.", mood: 4, andrey: 1, nastya: 1 }
      ]
    },
    {
      id: "ep4_scene6",
      label: "Возле магазина",
      place: "Возле магазина",
      loc: "entrance",
      storeMode: true,
      summerMode: true,
      nextToast: "Возле магазина",
      lines: [
        { kind: "action", text: "Компания вышла из «Пятёрочки» с покупками.", mood: 4, andrey: 1, nastya: 1 },
        { kind: "talk", who: "andrey", mood: 4, andrey: 2, nastya: 1, text: "Ну всё, теперь вроде ничего не забыли." },
        { kind: "talk", who: "ira", mood: 5, andrey: 1, nastya: 1, text: "Надеюсь, Максим больше ничего не вспомнит." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 5, nastya: 1, text: "Если вспомнит, в следующий раз пусть сам идёт." },
        { kind: "talk", who: "nastya", mood: 4, andrey: 1, nastya: 2, text: "Ладно, пошли обратно. Нас уже, наверное, ждут." },
        { kind: "action", text: "Ребята направились обратно к остановке.", mood: 7, andrey: 1, nastya: 1 }
      ]
    },
    {
      id: "ep4_scene7",
      label: "По дороге к месту встречи",
      place: "По дороге к месту встречи",
      loc: "road",
      storeMode: true,
      summerMode: true,
      nextToast: "По дороге к месту встречи",
      lines: [
        { kind: "talk", who: "andrey", mood: 0, andrey: 2, nastya: 0, text: "Слушайте, а мы вообще давно вот так все вместе не гуляли." },
        { kind: "talk", who: "nastya", mood: 0, andrey: 0, nastya: 2, text: "Да вроде недавно." },
        { kind: "talk", who: "andrey", mood: 0, andrey: 2, nastya: 0, text: "Ну не знаю, мне кажется, уже прилично времени прошло." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 0, nastya: 0, text: "Да ладно тебе, мы же постоянно где-то пересекаемся." },
        { kind: "talk", who: "ira", mood: 1, andrey: 0, nastya: 0, text: "Пересекаться и нормально проводить время вместе — немного разные вещи." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 0, nastya: 2, text: "Вот, кстати, да. А то постоянно у всех какие-то дела." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 1, nastya: 1, text: "Ну сегодня зато собрались. И это главное." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Кстати, мы тут с Ирой недавно одну интересную вещь попробовали." },
        { kind: "talk", who: "ira", mood: 3, andrey: 0, nastya: 1, text: "Ой, только не начинай." },
        { kind: "talk", who: "nastya", mood: 3, andrey: 0, nastya: 2, text: "Так, уже интересно. Что вы натворили?" },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Да мы Бульдак купили. Решили попробовать, что это вообще за лапша такая." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 3, nastya: 1, text: "О-о-о! И как вам?" },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Да нормально, вообще-то. Только я сначала думал, что она не такая уж острая." },
        { kind: "talk", who: "ira", mood: 3, andrey: 1, nastya: 1, text: "Он сначала говорил, что вообще ничего страшного там нет." },
        { kind: "talk", who: "vanya", mood: 3, andrey: 1, nastya: 1, text: "Ну я не знал, что она настолько острая!" },
        { kind: "talk", who: "nastya", mood: 3, andrey: 1, nastya: 5, text: "Ахах, то есть ты сам себя подставил?" },
        { kind: "talk", who: "ira", mood: 3, andrey: 1, nastya: 5, text: "Да он ещё пытался сделать вид, что ему нормально." },
        { kind: "talk", who: "andrey", mood: 3, andrey: 2, nastya: 1, text: "Всё, понятно. В следующий раз берём четыре пачки, будем проверять вашу стойкость." },
        { kind: "talk", who: "vanya", mood: 4, andrey: 1, nastya: 1, text: "Не, ну я бы ещё раз попробовал. Только, наверное, другой вкус." },
        { kind: "talk", who: "nastya", mood: 4, andrey: 1, nastya: 2, text: "Ага, сначала говорил, что не острая, теперь уже другой вкус ему подавай." },
        { kind: "talk", who: "ira", mood: 4, andrey: 1, nastya: 1, text: "Да пусть пробует. Мне, кстати, понравилось." },
        { kind: "talk", who: "andrey", mood: 4, andrey: 1, nastya: 1, text: "Ну всё, значит, надо будет как-нибудь вместе взять." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Только я предупреждаю, без соревнований, кто быстрее съест." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 0, nastya: 3, text: "Да кто вообще собирался устраивать соревнование?" },
        { kind: "talk", who: "andrey", mood: 1, andrey: 1, nastya: 3, text: "Я." },
        { kind: "action", text: "Все смеются.", mood: 3, andrey: 5, nastya: 5 },
        { kind: "talk", who: "nastya", mood: 3, andrey: 1, nastya: 2, text: "Кстати, раз уж мы заговорили про всякие испытания, вспомнила наше выступление." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "А, да! Вы же выступали недавно. Как всё прошло?" },
        { kind: "talk", who: "andrey", mood: 1, andrey: 1, nastya: 1, text: "Да вообще отлично! Нам понравилось." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 4, text: "Ну, если не считать некоторых моментов." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 3, nastya: 0, text: "Каких ещё моментов?" },
        { kind: "talk", who: "nastya", mood: 1, andrey: 0, nastya: 4, text: "Андрей, ну ты прекрасно знаешь." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 4, text: "Да нормально всё было!" },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 0, text: "Так, что-то я уже хочу подробностей." },
        { kind: "talk", who: "ira", mood: 1, andrey: 1, nastya: 1, text: "Да, рассказывайте." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 0, nastya: 2, text: "Ну, короче, перед выступлением мы, конечно, немного волновались. Всё-таки готовились, репетировали, хотелось нормально выступить." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 1, nastya: 1, text: "Да мы вообще много времени потратили на подготовку. Но в итоге всё получилось." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 0, nastya: 2, text: "Сам номер действительно хорошо прошёл. Просто кое-кто после выступления был уверен, что сделал всё идеально." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 3, nastya: 1, text: "А что, не так?" },
        { kind: "talk", who: "nastya", mood: 1, andrey: 0, nastya: 1, text: "Я ничего не говорю." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Вот именно!" },
        { kind: "talk", who: "vanya", mood: 3, andrey: 0, nastya: 5, text: "Ахах, ну всё, Андрей, теперь придётся доказывать." },
        { kind: "talk", who: "ira", mood: 1, andrey: 1, nastya: 1, text: "А видео есть? Я бы посмотрела." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 0, nastya: 2, text: "Да, конечно, есть. Потом покажу." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 0, text: "Только не самое начало, а то там ещё не очень хорошо видно." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 0, nastya: 3, text: "Да почему? Нормально там всё видно!" },
        { kind: "talk", who: "andrey", mood: 1, andrey: 4, nastya: 3, text: "Ну вот, опять начинается." },
        { kind: "action", text: "Настя смеётся и слегка толкает Андрея плечом.", mood: 3, andrey: 1, nastya: 5, fx: "nudge" },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Слушайте, а вы вообще после выступления отмечали как-нибудь?" },
        { kind: "talk", who: "andrey", mood: 1, andrey: 1, nastya: 1, text: "Да особо нет. Просто выдохнули наконец-то." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "Зато потом ещё долго обсуждали, кто где что сделал." },
        { kind: "talk", who: "ira", mood: 1, andrey: 1, nastya: 1, text: "Ну это всегда так. Пока готовишься, думаешь только о том, чтобы всё получилось, а потом уже начинаешь замечать всякие мелочи." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 1, text: "Вот именно!" },
        { kind: "talk", who: "andrey", mood: 1, andrey: 1, nastya: 1, text: "Ладно, зато теперь есть что вспомнить." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Это точно." },
        { kind: "action", text: "Ребята продолжают идти по улице.", mood: 0, andrey: 1, nastya: 1 },
        { kind: "talk", who: "ira", mood: 1, andrey: 1, nastya: 1, text: "Интересно, чем они там уже успели заняться?" },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Да наверняка Максим уже всех организовал." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Ну, зная Максима, вполне возможно." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "Главное, чтобы они без нас ничего интересного не начали." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Да не переживай, мы уже почти пришли." },
        { kind: "talk", who: "ira", mood: 1, andrey: 1, nastya: 1, text: "Надеюсь, они нас там не заждались." },
        { kind: "action", text: "Ребята продолжают идти, постепенно приближаясь к месту встречи. Максим, Вера, Альбина и Данил, которые выехали значительно раньше, уже находятся там и ждут остальных.", mood: 1, andrey: 1, nastya: 1 }
      ]
    }
  ];

  // Кадры летних фигурок по mood (те же файлы, что в эпизоде 3:
  // assets/dialog/ep3/vanya_<0..7>.png и ira_<0..7>.png, холст 220×504).
  const moodFrames = {
    0: { vanya: "vanya_0.png", ira: "ira_0.png" },
    1: { vanya: "vanya_1.png", ira: "ira_1.png" },
    2: { vanya: "vanya_2.png", ira: "ira_0.png" },
    3: { vanya: "vanya_3.png", ira: "ira_3.png" },
    4: { vanya: "vanya_4.png", ira: "ira_4.png" },
    5: { vanya: "vanya_5.png", ira: "ira_5.png" },
    6: { vanya: "vanya_6.png", ira: "ira_6.png" },
    7: { vanya: "vanya_7.png", ira: "ira_7.png" }
  };

  // Позы Андрея и Насти (те же файлы, что в эпизоде 3:
  // assets/dialog/ep3/andrey_<0..5>.png и nastya_<0..5>.png, холст 246×504):
  // 0 — спокойно стоят; 1 — улыбаются; 2 — говорят с открытой ладонью;
  // 3 — удивлены; 4 — руки скрещены; 5 — смеются, рука за головой.
  const friendsFrames = {
    andrey: ["andrey_0.png", "andrey_1.png", "andrey_2.png", "andrey_3.png", "andrey_4.png", "andrey_5.png"],
    nastya: ["nastya_0.png", "nastya_1.png", "nastya_2.png", "nastya_3.png", "nastya_4.png", "nastya_5.png"]
  };

  N.dialogStory4 = {
    id: "ep4",
    episode: 4,
    assetBase: "assets/dialog/ep3/",
    summerMode: true,
    storeMode: true,
    speakers: {
      ira: { name: "Ира", color: "#ff5fa2" },
      vanya: { name: "Ваня", color: "#7cc4ff" },
      andrey: { name: "Андрей", color: "#8ee6a2" },
      nastya: { name: "Настя", color: "#c79bff" }
    },
    order: ["ep4_scene1", "ep4_scene2", "ep4_scene3", "ep4_scene4", "ep4_scene5", "ep4_scene6", "ep4_scene7"],
    scenes: scenes,
    moodFrames: moodFrames,
    friendsFrames: friendsFrames,
    get: function (id) {
      for (let i = 0; i < this.scenes.length; i++) {
        if (this.scenes[i].id === id) return this.scenes[i];
      }
      return null;
    }
  };
})();
