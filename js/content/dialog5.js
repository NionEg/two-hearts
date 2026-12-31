(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // Сюжетный диалог эпизода 5 «Встреча ребят»: сцена 1 — место встречи возле
  // берега (после дороги из эпизода 4). Сценарий — «Диалог/Episode 5/
  // Сцена_1_Встреча_ребят.txt» (копия присланного файла заказчика, 5 985 байт,
  // MD5 834004841D24D5737C5C9D871D268957), нормализованная копия — scene 1.txt.
  //
  // Сцена 1 «Встреча ребят» (ep5_scene1, 49 строк: 47 реплик + 2 ремарки):
  //   • вступительная ремарка 0 — «Ребята наконец-то собираются вместе.
  //     После приветствий и короткого обмена впечатлениями разговор
  //     постепенно переходит к тому, кто что купил и привёз с собой.»
  //     (описание из сценария перед первой репликой);
  //   • 47 реплик: Настя 10, Ваня 8, Данил 7, Максим 7, Андрей 6, Ира 6,
  //     Альбина 2, Вера 1 — дословно по scene 1.txt;
  //   • финальная ремарка 48 — «Ребята начинают собирать вещи. Парни готовятся
  //     отправиться пешком к новому месту вместе со всеми покупками и
  //     снаряжением, а девчонки собирают несколько небольших сумок, чтобы
  //     переправиться по воде на сапах.»
  //   Служебные строки исходника («Сцена 1. Встреча ребят», «Участники: …»,
  //   «Место действия: …», «Конец первой сцены.», «Начало второй сцены: …»)
  //   в сцену не входят.
  //
  // Героев восемь: Ваня, Ира, Андрей, Настя (летние спрайты эпизода 3 —
  // assets/dialog/ep3/) и уже ждущие на месте встречи Максим, Вера, Данил,
  // Альбина (заготовки спрайтов эпизода 4 — assets/dialog/ep4/). Поэтому
  // assetBase = "assets/dialog/", а кадры в moodFrames/friendsFrames/meetFrames
  // заданы с папкой: "ep3/…" или "ep4/…" (js/vn.js склеивает base + кадр).
  //
  // Режим сцены — meetMode: true вместе с summerMode: true (класс ep5-mode +
  // ep5-loc-meet у #vn-overlay, см. js/vn.js и css/style.css): восемь фигур
  // стоят в кадре 1672×941 своей локации (проценты кадра: --ax — центр по X,
  // --ay — линия ступней, --ah — рост), активный говорящий яркий, остальные
  // семеро приглушены. На десктопе/альбоме — две читаемые группы (не куча):
  // центры групп разведены на ~10% кадра (видимый просвет ≈1,5% ширины,
  // ≈17 px на 1280): слева впереди пришедшие четверо (Ваня 17, Ира 26.5,
  // Андрей 36, Настя 45.5; рост 39%, z-index 2), правее уже ждущие четверо
  // (Максим 56, Вера 65, Данил 74, Альбина 83; рост 33%, ступни чуть выше,
  // z-index 1); в портрете — два ряда по четыре (те же передние и задние),
  // в низком альбоме — та же схема со сдвигом кадра вверх.
  //
  // Позы: mood 0..7 — кадры Вани и Иры (как в эпизоде 3), andrey/nastya 0..5 —
  // позы Андрея и Насти (общие friendsFrames). Поля накопительные: у каждой
  // строки заданы mood, andrey и nastya. У Максима, Веры, Данила и Альбины
  // статичные одиночные спрайты (meetFrames): одна поза на всю сцену. Позы
  // разные: Максим — рука за головой и открытая улыбка (ep4/maxim_talk.png),
  // Данил — улыбка с закрытыми глазами и большой палец вверх
  // (ep4/danil_talk.png), поэтому они не выглядят зеркальной парой. Вера
  // стоит спокойно (ep4/vera_stand.png — без
  // застывшего шага), Альбина стоит нейтрально (ep4/albina_stand.png: белый
  // топ, чёрные джинсовые шорты, длинные волнистые волосы — новый лист от
  // 31.12.2026), чтобы их не путать.
  //
  // Цвета реплик (имя в окне всегда серое #b9b5ae): Ира — розовая #ff5fa2,
  // Ваня — голубой #7cc4ff, Андрей — мятный #8ee6a2, Настя — сиреневый
  // #c79bff, Максим — янтарный #ffc857 (как в эпизоде 3), новые: Данил —
  // коралловый #ff8f5a, Вера — бирюзовый #5fe0c8, Альбина — орхидейный #f58cff.
  //
  // Сцена 2 «Переправа» — три под-сцены (Диалог/Episode 5/Сцена_2_Переправа.txt,
  // 78 строк: 71 реплика + 7 ремарок; нормализованная копия — scene 2.txt):
  //   • ep5_scene2_sup (loc sup, cast girls, 10 строк: 8 реплик + 2 ремарки) —
  //     девушки на сапах: Настя 3, Ира 3, Вера 1, Альбина 1; в кадре только
  //     Вера, Альбина, Настя и Ира (Вера и Альбина — статичные ep4/vera_stand
  //     и ep4/albina_stand, Настя — позы nastya 0..5, Ира — mood-кадры);
  //   • ep5_scene2_trail (loc trail, cast guys, 62 строки: 59 реплик + 3
  //     ремарки) — парни идут по тропинке: Ваня 19, Данил 14, Максим 14,
  //     Андрей 12; в кадре только Ваня (mood), Андрей (andrey 0..5), Максим и
  //     Данил (статичные ep4/maxim_talk и ep4/danil_talk);
  //   • ep5_scene2_shore (loc shore, cast guys, 6 строк: 4 реплики + 2
  //     ремарки) — парни выходят к новому участку берега; те же четверо.
  // Заголовки «Разговор о фильме / работе / шашлыках / планах», «Фон:»,
  // «Переход сцены», «Конец сцены» и список локаций в диалог не входят.
  // Во всех трёх под-сценах meetMode + summerMode; ep5-cast-* скрывает лишних
  // четверых, ep5-loc-* ставит героев в точки своей локации (см. CSS).

  const scenes = [
    {
      id: "ep5_scene1",
      label: "Встреча ребят",
      place: "Место встречи возле берега",
      loc: "meet",
      meetMode: true,
      summerMode: true,
      nextToast: "Место встречи возле берега",
      lines: [
        { kind: "action", text: "Ребята наконец-то собираются вместе. После приветствий и короткого обмена впечатлениями разговор постепенно переходит к тому, кто что купил и привёз с собой.", mood: 4, andrey: 1, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Ну что, вроде всё собрали. Ничего не забыли?" },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Надеюсь, что нет. Хотя, зная нас, что-нибудь точно забыли." },
        { kind: "talk", who: "ira", mood: 1, andrey: 1, nastya: 1, text: "Главное, что уголь и овощи купили. А то без этого весь отдых насмарку." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "Да, мы в магазине вроде всё необходимое взяли." },
        { kind: "talk", who: "maksim", mood: 0, andrey: 1, nastya: 0, text: "Кстати, сколько угля в итоге купили?" },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 0, text: "Два мешка. Думаю, должно хватить." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Два мешка? Ну, тогда шашлыков будет много." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Если вы, конечно, не сожжёте всё в первый же час." },
        { kind: "talk", who: "vanya", mood: 2, andrey: 1, nastya: 3, text: "Это ещё кто из нас умеет шашлыки готовить?" },
        { kind: "talk", who: "maksim", mood: 0, andrey: 1, nastya: 1, text: "Ладно, разберёмся. А овощи какие взяли?" },
        { kind: "talk", who: "ira", mood: 1, andrey: 1, nastya: 1, text: "Помидоры, огурцы, перец. Ещё зелень купили." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "И кое-что к столу. Не только же мясом питаться." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Кстати, а сколько вы мяса купили?" },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Да мы с Максимом взяли несколько упаковок. Думаю, всем хватит." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Вроде должно хватить на всю компанию." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 1, nastya: 1, text: "Ну вот, теперь вроде всё необходимое есть." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "Главное, чтобы ничего больше не забыли." },
        { kind: "talk", who: "danil", mood: 0, andrey: 1, nastya: 1, text: "Кстати, мы с Максимом ещё кое-что захватили. Два сапа арендовали, решили, что пригодятся." },
        { kind: "talk", who: "nastya", mood: 0, andrey: 3, nastya: 3, text: "Два сапа? Вы серьёзно?" },
        { kind: "talk", who: "danil", mood: 0, andrey: 1, nastya: 1, text: "Ага. Подумали, что на воде тоже можно будет немного развлечься." },
        { kind: "talk", who: "maksim", mood: 0, andrey: 1, nastya: 1, text: "Да и просто покататься можно. Погода вроде подходящая." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "О, кстати, я тоже сап взял." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 3, nastya: 1, text: "Так у нас уже три?" },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Получается, да." },
        { kind: "talk", who: "albina", mood: 4, andrey: 1, nastya: 1, text: "Неплохо. Можно будет покататься." },
        { kind: "talk", who: "nastya", mood: 4, andrey: 1, nastya: 2, text: "А вы уже успели попробовать?" },
        { kind: "talk", who: "danil", mood: 4, andrey: 1, nastya: 1, text: "Да, мы с Максимом немного покатались, пока вас ждали." },
        { kind: "talk", who: "maksim", mood: 4, andrey: 1, nastya: 1, text: "Вполне нормально. Главное — равновесие держать." },
        { kind: "talk", who: "ira", mood: 6, andrey: 1, nastya: 1, text: "Звучит так, будто это очень просто." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Ну, если что, можно сначала попробовать на мелководье." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Главное, чтобы никто не решил сразу устроить соревнования." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 4, text: "А что, было бы интересно." },
        { kind: "talk", who: "nastya", mood: 0, andrey: 0, nastya: 2, text: "Слушайте, а может, нам вообще в другое место перебраться?" },
        { kind: "talk", who: "ira", mood: 1, andrey: 0, nastya: 1, text: "Да, я тоже об этом подумала. Здесь как-то неудобно к воде подходить. Вон там возвышенность, спуск не очень удобный." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 0, nastya: 2, text: "Вот именно. Может, найдём место, где берег поровнее и к воде будет проще подойти?" },
        { kind: "talk", who: "vera", mood: 1, andrey: 1, nastya: 1, text: "А что, идея неплохая." },
        { kind: "talk", who: "albina", mood: 1, andrey: 1, nastya: 1, text: "Да, там, наверное, и расположиться будет удобнее." },
        { kind: "talk", who: "maksim", mood: 0, andrey: 0, nastya: 0, text: "Давайте сначала нормально расположимся, а потом уже будем думать, чем заняться." },
        { kind: "talk", who: "nastya", mood: 0, andrey: 0, nastya: 2, text: "Да мы не предлагаем далеко уходить. Просто можно поискать место получше." },
        { kind: "talk", who: "ira", mood: 1, andrey: 1, nastya: 1, text: "Тем более у нас теперь три сапа. Можно было бы перебраться на другое место по воде." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "О, вот это уже интереснее." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "Мы с Ирой можем на одном сапе вместе переправиться. Вера и Альбина возьмут остальные два." },
        { kind: "talk", who: "ira", mood: 4, andrey: 1, nastya: 1, text: "Да, давайте! Мы возьмём с собой пару сумок, а вы пока пешком с остальными вещами дойдёте." },
        { kind: "talk", who: "danil", mood: 4, andrey: 1, nastya: 1, text: "Только смотрите там, не заблудитесь на воде." },
        { kind: "talk", who: "nastya", mood: 3, andrey: 5, nastya: 4, text: "Очень смешно!" },
        { kind: "talk", who: "maksim", mood: 4, andrey: 1, nastya: 1, text: "Ладно, тогда договорились. Мы собираем вещи и идём пешком, а вы добирайтесь на сапах." },
        { kind: "talk", who: "andrey", mood: 7, andrey: 1, nastya: 1, text: "Ну что, тогда собираемся и выдвигаемся." },
        { kind: "action", text: "Ребята начинают собирать вещи. Парни готовятся отправиться пешком к новому месту вместе со всеми покупками и снаряжением, а девчонки собирают несколько небольших сумок, чтобы переправиться по воде на сапах.", mood: 7, andrey: 1, nastya: 1 }
      ]
    },
    {
      id: "ep5_scene2_sup",
      label: "Переправа. Девушки на сапах",
      place: "Берег с сапами",
      loc: "sup",
      cast: "girls",
      meetMode: true,
      summerMode: true,
      nextToast: "Берег с сапами",
      lines: [
        { kind: "action", mood: 4, andrey: 1, nastya: 1, text: "После того как ребята собрали вещи, девушки распределяются по сапам. Вера занимает первый сап, Альбина — второй, а Настя и Ира решают плыть вместе на третьем." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "Ну что, Ира, готова?" },
        { kind: "talk", who: "ira", mood: 6, andrey: 1, nastya: 1, text: "Вроде да. Только надеюсь, мы не перевернёмся." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "Да не переживай. Главное — держать равновесие." },
        { kind: "talk", who: "ira", mood: 6, andrey: 1, nastya: 0, text: "Легко сказать. Мы с тобой вообще первый раз на этом стоим." },
        { kind: "talk", who: "vera", mood: 1, andrey: 1, nastya: 1, text: "Ничего страшного, главное, не торопитесь." },
        { kind: "talk", who: "albina", mood: 1, andrey: 1, nastya: 1, text: "Да, потихоньку привыкнете." },
        { kind: "talk", who: "nastya", mood: 4, andrey: 1, nastya: 2, text: "Ладно, тогда поехали. А то парни нас ещё ждать будут." },
        { kind: "talk", who: "ira", mood: 6, andrey: 1, nastya: 1, text: "Давай только без резких движений." },
        { kind: "action", mood: 4, andrey: 1, nastya: 1, text: "Девушки начинают переправляться на другой берег. Вера и Альбина уверенно управляют своими сапами, а Настя и Ира постепенно привыкают к совместной поездке." },
      ]
    },
    {
      id: "ep5_scene2_trail",
      label: "Переправа. Тропинка к берегу",
      place: "Тропинка к берегу",
      loc: "trail",
      cast: "guys",
      meetMode: true,
      summerMode: true,
      nextToast: "Тропинка к берегу",
      lines: [
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "Парни неспешно идут по тропинке, неся с собой все вещи: уголь, мясо, овощи, сумки и остальное снаряжение." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Ну и сколько нам ещё идти?" },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Да вроде недалеко. Главное, чтобы место действительно оказалось лучше." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Ну, девчонки же не просто так предложили туда перебраться. Здесь и правда не очень удобно." },
        { kind: "talk", who: "vanya", mood: 2, andrey: 1, nastya: 1, text: "Зато они сейчас на сапах отдыхают, а мы тут грузчиками работаем." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Ну так кто-то же должен был все вещи донести." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 1, nastya: 1, text: "Зато потом можно будет сказать, что мы тоже активно участвовали в переправе." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 2, nastya: 1, text: "Особенно ты. Ты же почти ничего не несёшь?" },
        { kind: "talk", who: "andrey", mood: 1, andrey: 5, nastya: 1, text: "Я морально поддерживаю." },
        { kind: "talk", who: "danil", mood: 1, andrey: 5, nastya: 1, text: "Очень полезная работа." },
        { kind: "action", mood: 4, andrey: 5, nastya: 1, text: "Парни немного смеются и продолжают идти." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Кстати, я тут недавно один фильм посмотрел." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Какой?" },
        { kind: "talk", who: "vanya", mood: 0, andrey: 3, nastya: 1, text: "«Груз 200»." },
        { kind: "talk", who: "danil", mood: 0, andrey: 3, nastya: 1, text: "Чего?!" },
        { kind: "talk", who: "maksim", mood: 0, andrey: 3, nastya: 1, text: "Ты серьёзно решил такое смотреть?" },
        { kind: "talk", who: "vanya", mood: 2, andrey: 2, nastya: 1, text: "А что такого? Просто стало интересно, что за фильм." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 4, nastya: 1, text: "Ну ты и выбрал себе кино для вечера." },
        { kind: "talk", who: "danil", mood: 0, andrey: 1, nastya: 1, text: "И как тебе вообще?" },
        { kind: "talk", who: "vanya", mood: 0, andrey: 1, nastya: 1, text: "Ну... своеобразный фильм. Не скажу, что понравился, но впечатление оставил." },
        { kind: "talk", who: "maksim", mood: 0, andrey: 4, nastya: 1, text: "Я бы после такого точно не захотел ничего смотреть." },
        { kind: "talk", who: "vanya", mood: 0, andrey: 1, nastya: 1, text: "Да там сама атмосфера довольно тяжёлая. Но в целом фильм запоминающийся." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 1, nastya: 1, text: "Ну, у каждого свои предпочтения в кино." },
        { kind: "talk", who: "danil", mood: 4, andrey: 5, nastya: 1, text: "Главное, чтобы ты теперь не начал нам советовать его на вечер." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Да не, я бы не стал." },
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "Парни продолжают идти по тропинке. Через некоторое время Ваня обращается к Максиму." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Кстати, Максим, а ты сейчас всё ещё на заводе работаешь?" },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Да, всё там же." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "И как вообще? Не надоело ещё?" },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Да нормально. Работа как работа. Иногда, конечно, устаёшь, особенно когда смена загруженная." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Понимаю. У меня на стройке примерно так же. Бывает, весь день на ногах, домой приходишь и уже ничего не хочется." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Ну, на стройке, наверное, ещё тяжелее. Особенно летом, когда жара." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Есть такое. Но постепенно привыкаешь. Да и работа есть работа." },
        { kind: "talk", who: "maksim", mood: 4, andrey: 1, nastya: 1, text: "Главное, чтобы платили нормально." },
        { kind: "talk", who: "vanya", mood: 4, andrey: 1, nastya: 1, text: "Вот с этим полностью согласен." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "А так, в целом, не думал пока ничего менять?" },
        { kind: "talk", who: "vanya", mood: 0, andrey: 1, nastya: 1, text: "Пока нет. Посмотрим, как дальше будет." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Ладно, хватит о работе. Мы вообще-то отдыхать приехали." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 4, nastya: 1, text: "Вот именно. Лучше бы подумали, кто у нас шашлыки готовить будет." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "А что, желающих нет?" },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Ну, мясо мы с Максимом купили. Уголь вы взяли. Осталось только найти человека, который всё это приготовит." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 5, nastya: 1, text: "А ты, Данил, почему сразу от обязанностей открещиваешься?" },
        { kind: "talk", who: "danil", mood: 0, andrey: 1, nastya: 1, text: "Я не открещиваюсь. Я просто хочу понять, какие у нас планы." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 4, nastya: 1, text: "Звучит так, будто ты уже заранее ищешь себе оправдание." },
        { kind: "talk", who: "danil", mood: 2, andrey: 5, nastya: 1, text: "Да я просто уточняю!" },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Ладно, разберёмся на месте. Может, кто-нибудь сам вызовется." },
        { kind: "talk", who: "maksim", mood: 4, andrey: 5, nastya: 1, text: "Главное, чтобы потом не оказалось, что все умеют только есть." },
        { kind: "talk", who: "andrey", mood: 4, andrey: 5, nastya: 1, text: "Вот это, кстати, самое вероятное развитие событий." },
        { kind: "talk", who: "danil", mood: 4, andrey: 5, nastya: 1, text: "Ну, лично я готов активно участвовать в дегустации." },
        { kind: "talk", who: "vanya", mood: 4, andrey: 5, nastya: 1, text: "Тут я даже не сомневаюсь." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "А вообще, надеюсь, в этот раз нормально отдохнём. А то приехали, и сразу столько дел." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Да мы ещё даже не расположились нормально. Сейчас дойдём, разложим вещи — и можно будет спокойно отдыхать." },
        { kind: "talk", who: "andrey", mood: 4, andrey: 1, nastya: 1, text: "Я, например, вообще не против просто посидеть у воды. Погода хорошая, никуда спешить не надо." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "А я бы хотел на сапе ещё покататься. Раз уж три штуки взяли, надо пользоваться." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Я тоже рассчитываю побольше времени на воде провести." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Ну, думаю, времени всем хватит. Главное, чтобы место оказалось удобным." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 1, nastya: 1, text: "А там уже можно будет решить, чем заняться." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Сначала шашлыки, потом сапы?" },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Или сначала сапы, потом шашлыки. Главное, чтобы никто не забыл про мясо." },
        { kind: "talk", who: "maksim", mood: 4, andrey: 1, nastya: 1, text: "За мясо можешь не переживать. Оно у нас." },
        { kind: "talk", who: "andrey", mood: 4, andrey: 1, nastya: 1, text: "Вот и отлично. Значит, план на отдых практически составлен." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Осталось только добраться." },
      ]
    },
    {
      id: "ep5_scene2_shore",
      label: "Переправа. Новый участок берега",
      place: "Новый участок берега",
      loc: "shore",
      cast: "guys",
      meetMode: true,
      summerMode: true,
      nextToast: "Новый участок берега",
      lines: [
        { kind: "action", mood: 4, andrey: 1, nastya: 1, text: "Парни выходят из лесной тропинки к новому участку берега. Впереди уже виднеется более ровное и удобное место у воды." },
        { kind: "talk", who: "andrey", mood: 4, andrey: 2, nastya: 1, text: "О, кажется, мы уже пришли." },
        { kind: "talk", who: "vanya", mood: 0, andrey: 1, nastya: 1, text: "Ну наконец-то. А то я уже начал уставать." },
        { kind: "talk", who: "danil", mood: 1, andrey: 5, nastya: 1, text: "Да ладно тебе, не так уж и много прошли." },
        { kind: "talk", who: "maksim", mood: 4, andrey: 1, nastya: 1, text: "Зато теперь можно будет нормально расположиться." },
        { kind: "action", mood: 4, andrey: 1, nastya: 1, text: "Парни подходят ближе к берегу и начинают искать удобное место для вещей." },
      ]
    },
    {
      id: "ep5_scene3_prep",
      label: "Отдых у озера. Подготовка к отдыху",
      place: "Обустроенный берег",
      loc: "prep",
      meetMode: true,
      summerMode: true,
      nextToast: "Обустроенный берег",
      lines: [
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "Ребята наконец добрались до выбранного места и начали раскладывать вещи. Парни занялись мангалом, а девушки принялись готовить всё остальное." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Ну что, наконец-то добрались. Теперь можно и отдохнуть." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Вот теперь совсем другое дело. Тут хотя бы нормально к воде подойти можно." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Ладно, давайте тогда мангал готовить. А то пока мы тут разговариваем, уже проголодаться успели." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Я, кстати, давно готов. Могу даже помочь." },
        { kind: "talk", who: "danil", mood: 1, andrey: 3, nastya: 1, text: "О, неожиданно. А я думал, ты только морально поддерживать умеешь." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 4, nastya: 1, text: "Ну всё, теперь буду следить, чтобы ты вообще ничего не получил." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Так, давайте без ссор. Ваня, помоги мне с мангалом." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Давай. Данил, ты мясо доставай." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Уже достаю." },
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "Тем временем девушки раскладывают продукты и начинают готовить овощи." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "Так, девочки, давайте овощи нарежем, пока парни с мангалом разбираются." },
        { kind: "talk", who: "ira", mood: 1, andrey: 1, nastya: 1, text: "Хорошо. Я тогда помидоры и огурцы возьму." },
        { kind: "talk", who: "vera", mood: 1, andrey: 1, nastya: 1, text: "А я перец нарежу." },
        { kind: "talk", who: "albina", mood: 1, andrey: 1, nastya: 1, text: "Тогда я пока чипсы открою и всё разложу." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "Отлично. Хоть кто-то у нас занимается самой приятной частью подготовки." },
        { kind: "talk", who: "albina", mood: 1, andrey: 1, nastya: 1, text: "Ну а что? Кто-то же должен!" }
      ]
    },
    {
      id: "ep5_scene3_table",
      label: "Отдых у озера. Шашлыки готовы",
      place: "Столик с шашлыками",
      loc: "table",
      meetMode: true,
      summerMode: true,
      nextToast: "Столик с шашлыками",
      lines: [
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "Через некоторое время мясо приготовилось, овощи были нарезаны, а всё необходимое уже лежало на столе." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Ну всё, вроде готово." },
        { kind: "talk", who: "danil", mood: 1, andrey: 3, nastya: 1, text: "Наконец-то! Я уже думал, что мы до вечера готовить будем." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Зато шашлыки получились хорошие." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Так, давайте скорее пробовать. А то я уже не могу ждать." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "Подождать пять минут было так сложно?" },
        { kind: "talk", who: "andrey", mood: 1, andrey: 4, nastya: 0, text: "Очень." },
        { kind: "talk", who: "ira", mood: 1, andrey: 1, nastya: 1, text: "Ну всё, тогда садимся. Пока всё горячее." },
        { kind: "talk", who: "albina", mood: 1, andrey: 1, nastya: 1, text: "Только чипсы не забывайте. А то вы сейчас всё мясо съедите и про остальное даже не вспомните." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Да мы ничего не забудем." },
        { kind: "talk", who: "vera", mood: 1, andrey: 1, nastya: 1, text: "Конечно. Особенно если это еда." },
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "Все рассаживаются возле стола и начинают обедать." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Ну что, как вам?" },
        { kind: "talk", who: "vanya", mood: 4, andrey: 1, nastya: 1, text: "Отлично получилось." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Вот теперь я понимаю, ради чего мы сюда ехали." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Ради шашлыков?" },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "В том числе." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "А я вообще не против так каждый раз отдыхать." },
        { kind: "talk", who: "ira", mood: 4, andrey: 1, nastya: 1, text: "Да, здесь очень хорошо." },
        { kind: "talk", who: "vera", mood: 1, andrey: 1, nastya: 1, text: "Главное, что погода не подвела." },
        { kind: "talk", who: "albina", mood: 1, andrey: 1, nastya: 1, text: "И место хорошее нашли." },
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "Ребята продолжают есть, разговаривать и шутить. На фоне играет музыка." }
      ]
    },
    {
      id: "ep5_scene3_music",
      label: "Отдых у озера. Музыка и отдых",
      place: "Музыка и отдых",
      loc: "music",
      meetMode: true,
      summerMode: true,
      nextToast: "Музыка и отдых",
      lines: [
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "После еды ребята немного отдыхают. Кто-то продолжает разговаривать, кто-то слушает музыку, а кто-то просто наслаждается видом на озеро." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Слушайте, а давайте музыку включим погромче?" },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Давай. Только не ставь что-нибудь совсем странное." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "А что, у тебя есть варианты получше?" },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Главное, чтобы всем нравилось. А то сейчас начнётся спор на полчаса." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Да включайте уже что-нибудь." },
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "Начинает играть музыка. Ребята продолжают общаться, смеяться и отдыхать.", fx: "musicUp" },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "Вот теперь вообще идеально." },
        { kind: "talk", who: "ira", mood: 1, andrey: 1, nastya: 1, text: "Согласна. Даже уходить отсюда не хочется." },
        { kind: "talk", who: "albina", mood: 1, andrey: 1, nastya: 1, text: "Так мы вроде и не собираемся пока." },
        { kind: "talk", who: "vera", mood: 1, andrey: 1, nastya: 1, text: "Да, у нас ещё сапы есть. Можно потом покататься." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "О, точно! Я уже хотел предложить." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Ну что, тогда после небольшого отдыха можно на воду?" },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Я не против." }
      ]
    },
    {
      id: "ep5_scene3_sup",
      label: "Отдых у озера. Прогулка на сапах",
      place: "Прогулка на сапах",
      loc: "water",
      cast: "pairs",
      meetMode: true,
      summerMode: true,
      nextToast: "Прогулка на сапах",
      lines: [
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "После небольшого отдыха ребята решают покататься на сапах. Ваня вместе с Ирой берёт свой сап, Данил и Альбина занимают второй, а Вера и Максим — третий." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Ну что, Ира, готова?" },
        { kind: "talk", who: "ira", mood: 6, andrey: 1, nastya: 1, text: "Вроде да. Только давай аккуратно, ладно?" },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Конечно. Главное — не мешать друг другу." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Альбина, ты только держись покрепче. А то я не хочу потом один возвращаться." },
        { kind: "talk", who: "albina", mood: 1, andrey: 1, nastya: 1, text: "Это ещё посмотрим, кто из нас первым окажется в воде." },
        { kind: "talk", who: "vera", mood: 1, andrey: 1, nastya: 1, text: "Максим, давай немного в сторону отплывём." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Давай. Только не слишком далеко." },
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "Ребята отправляются кататься по озеру. Постепенно все привыкают к движению и начинают чувствовать себя увереннее." },
        { kind: "talk", who: "ira", mood: 4, andrey: 1, nastya: 1, text: "Слушай, а это даже интереснее, чем я думала!" },
        { kind: "talk", who: "vanya", mood: 4, andrey: 1, nastya: 1, text: "Я же говорил, что понравится." },
        { kind: "talk", who: "albina", mood: 1, andrey: 1, nastya: 1, text: "Данил, давай немного быстрее!" },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Ты уверена?" },
        { kind: "talk", who: "albina", mood: 1, andrey: 1, nastya: 1, text: "Конечно!" },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Ну, тогда держись!" },
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "На воде продолжается весёлая прогулка. Через некоторое время Андрей и Настя, которые до этого отдыхали на берегу, тоже решают присоединиться." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Слушайте, а нам тоже можно покататься?" },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Да без проблем. Мы как раз уже собирались возвращаться." },
        { kind: "talk", who: "vera", mood: 1, andrey: 1, nastya: 1, text: "Давайте, забирайте наш сап." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 4, text: "Отлично! А то мы уже засиделись на берегу." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Ну что, Настя, теперь наша очередь." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "Только давай без резких движений. Я пока не очень уверена в своих силах." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Не переживай, справимся." },
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "Вера и Максим возвращаются к берегу и передают сап Андрею и Насте. Те занимают свои места и отправляются кататься.", fx: "transfer" }
      ]
    },
    {
      id: "ep5_scene3_evening",
      label: "Отдых у озера. Завершение отдыха",
      place: "Вечер на берегу",
      loc: "evening",
      meetMode: true,
      summerMode: true,
      nextToast: "Вечер на берегу",
      lines: [
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "После продолжительного отдыха компания начинает потихоньку собираться. Ребята складывают оставшиеся продукты, убирают за собой и собирают снаряжение." },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Ну что, кажется, пора потихоньку собираться." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Да уж, время как-то незаметно пролетело." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Зато хорошо отдохнули. Я бы ещё остался, если честно." },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 2, text: "Я тоже. День вообще отлично прошёл." },
        { kind: "talk", who: "ira", mood: 1, andrey: 1, nastya: 1, text: "Надо будет как-нибудь ещё раз так собраться." },
        { kind: "talk", who: "albina", mood: 1, andrey: 1, nastya: 1, text: "Обязательно. Только в следующий раз можно даже ничего особо не планировать, просто приехать и отдыхать." },
        { kind: "talk", who: "vera", mood: 1, andrey: 1, nastya: 1, text: "Главное, чтобы погода такая же хорошая была." },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "Ну что, тогда вроде всё собрали?" },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Да, вроде ничего не забыли." },
        { kind: "talk", who: "andrey", mood: 1, andrey: 2, nastya: 1, text: "Надеюсь, на этот раз действительно ничего не забыли." },
        { kind: "talk", who: "vanya", mood: 1, andrey: 1, nastya: 1, text: "Ладно, тогда всем хорошей дороги." },
        { kind: "talk", who: "ira", mood: 4, andrey: 1, nastya: 1, text: "Вам тоже. Спасибо за сегодняшний день!" },
        { kind: "talk", who: "nastya", mood: 1, andrey: 1, nastya: 4, text: "Да, было очень здорово!" },
        { kind: "talk", who: "maksim", mood: 1, andrey: 1, nastya: 1, text: "И вам спасибо. Надо будет повторить." },
        { kind: "talk", who: "vera", mood: 1, andrey: 1, nastya: 1, text: "Договорились!" },
        { kind: "talk", who: "albina", mood: 1, andrey: 1, nastya: 1, text: "Ну всё, тогда до встречи!" },
        { kind: "talk", who: "danil", mood: 1, andrey: 1, nastya: 1, text: "Давайте, не пропадайте!" },
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "Ребята прощаются друг с другом. Постепенно компания расходится в разные стороны, оставляя позади берег, на котором они провели этот замечательный день." },
        { kind: "action", mood: 1, andrey: 1, nastya: 1, text: "Финальный кадр: спокойный берег озера, вечернее солнце отражается в воде. Музыка постепенно затихает.", fx: "musicFade" }
      ]
    }
  ];

  // Кадры летних фигурок по mood (те же файлы, что в эпизоде 3:
  // assets/dialog/ep3/vanya_<0..7>.png и ira_<0..7>.png, холст 220×504).
  // Пути — от assetBase "assets/dialog/".
  const moodFrames = {
    0: { vanya: "ep3/vanya_0.png", ira: "ep3/ira_0.png" },
    1: { vanya: "ep3/vanya_1.png", ira: "ep3/ira_1.png" },
    2: { vanya: "ep3/vanya_2.png", ira: "ep3/ira_0.png" },
    3: { vanya: "ep3/vanya_3.png", ira: "ep3/ira_3.png" },
    4: { vanya: "ep3/vanya_4.png", ira: "ep3/ira_4.png" },
    5: { vanya: "ep3/vanya_5.png", ira: "ep3/ira_5.png" },
    6: { vanya: "ep3/vanya_6.png", ira: "ep3/ira_6.png" },
    7: { vanya: "ep3/vanya_7.png", ira: "ep3/ira_7.png" }
  };

  // Позы Андрея и Насти (те же файлы, что в эпизоде 3:
  // assets/dialog/ep3/andrey_<0..5>.png и nastya_<0..5>.png, холст 246×504):
  // 0 — спокойно стоят; 1 — улыбаются; 2 — говорят с открытой ладонью;
  // 3 — удивлены; 4 — руки скрещены; 5 — смеются, рука за головой.
  const friendsFrames = {
    andrey: ["ep3/andrey_0.png", "ep3/andrey_1.png", "ep3/andrey_2.png", "ep3/andrey_3.png", "ep3/andrey_4.png", "ep3/andrey_5.png"],
    nastya: ["ep3/nastya_0.png", "ep3/nastya_1.png", "ep3/nastya_2.png", "ep3/nastya_3.png", "ep3/nastya_4.png", "ep3/nastya_5.png"]
  };

  // Уже ждущие на месте встречи (заготовки спрайтов эпизода 4,
  // assets/dialog/ep4/, одиночные фигуры, холсты 360×504 у Максима и Веры,
  // 340×504 у Данила и Альбины, линия пола y = 493 у всех). Максим — рука
  // за головой и открытая улыбка (maxim_talk.png), Данил — улыбка с
  // закрытыми глазами и большой палец вверх (danil_talk.png): позы разные.
  // Вера стоит спокойно (vera_stand.png: очки, тёмные шорты, без
  // застывшего шага), Альбина стоит нейтрально (albina_stand.png: белый топ,
  // чёрные джинсовые шорты, длинные волнистые волосы из нового листа от
  // 31.12.2026): в кадре их легко отличить друг от друга.
  const meetFrames = {
    maksim: "ep4/maxim_talk.png",
    vera: "ep4/vera_stand.png",
    danil: "ep4/danil_talk.png",
    albina: "ep4/albina_stand.png"
  };

  N.dialogStory5 = {
    id: "ep5",
    episode: 5,
    assetBase: "assets/dialog/",
    summerMode: true,
    meetMode: true,
    speakers: {
      ira: { name: "Ира", color: "#ff5fa2" },
      vanya: { name: "Ваня", color: "#7cc4ff" },
      andrey: { name: "Андрей", color: "#8ee6a2" },
      nastya: { name: "Настя", color: "#c79bff" },
      maksim: { name: "Максим", color: "#ffc857" },
      danil: { name: "Данил", color: "#ff8f5a" },
      vera: { name: "Вера", color: "#5fe0c8" },
      albina: { name: "Альбина", color: "#f58cff" }
    },
    order: ["ep5_scene1", "ep5_scene2_sup", "ep5_scene2_trail", "ep5_scene2_shore",
      "ep5_scene3_prep", "ep5_scene3_table", "ep5_scene3_music", "ep5_scene3_sup", "ep5_scene3_evening"],
    scenes: scenes,
    moodFrames: moodFrames,
    friendsFrames: friendsFrames,
    meetFrames: meetFrames,
    get: function (id) {
      for (let i = 0; i < this.scenes.length; i++) {
        if (this.scenes[i].id === id) return this.scenes[i];
      }
      return null;
    }
  };
})();
