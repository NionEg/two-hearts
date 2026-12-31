(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  // Сюжетный диалог эпизода 3 «Лето»: сцены 1–6 по «Диалог/Episode 3/scene 1..6.txt»:
  //   сцена 1 «Дом» (43 реплики), сцена 2 «Встреча у метро» (22 реплики +
  //   5 ремарок), сцена 3 «Ожидание такси» (15 реплик + 4 ремарки),
  //   сцена 4 «Погрузка вещей» (9 реплик + 6 ремарок, carMode — машина
  //   поверх спрайтов, Андрей за такси), сцена 5 «Поездка»
  //   (4 реплики + 2 ремарки, rideMode — без спрайтов героев, на фоне
  //   анимированной поездки в такси) и сцена 6 «Остановка» (22 реплики +
  //   4 ремарки, stopCarMode — такси у остановки, уезжает по fx: "carLeave").
  //
  // Сцена 1 «Дом»:
  //   • Фон сцены — карта «Уютная пиксельная спальня с медалями»
  //     (assets/bg/ep3_bedroom.png, 1672×941), её показывает слой #ep3-map
  //     (js/episode3.js) под оверлеем диалога.
  //   • Вместо бюстов-эмоций — летние фигурки Вани и Иры из присланной гифки
  //     «Пиксельная пара: летние позы и эмоции» (8 кадров; нарезка
  //     tools/ep3_sprites.py → assets/dialog/ep3/vanya_<mood>.png и
  //     ira_<mood>.png, общий холст 220×504). summerMode: true — vn.js
  //     включает класс vn-summer: Ваня слева, Ира справа, над окном диалога,
  //     лицом друг к другу; кадр меняется у обоих сразу по полю mood реплики.
  //   • Кадры mood (см. moodFrames):
  //       0 — спокойно смотрят друг на друга;
  //       1 — Ваня жестикулирует (говорит) — присланный спрайт vanya_1.png
  //           (открытая ладонь вперёд, рука в кармане; tools/ep3_vanya1.py), Ира слушает;
  //       2 — Ваня надулся, руки скрещены; Ира НЕ злится и стоит спокойно
  //           (ira_0.png, без «пара» и скрещённых рук — см. «А чипсы?»);
  //       3 — оба смеются, искры;
  //       4 — мягко улыбаются, руки Иры сложены;
  //       5 — сердечко над Ирой, смущённо улыбаются;
  //       6 — Ира рука в бок, звёздочка;
  //       7 — оба улыбаются, Ира разворачивается (готовы идти).
  //   • Фото-момент (реплики 12–22, «сделаем фотку перед выходом»):
  //       реплики 12–15 («О! Точно! Давай сделаем фотку перед выходом!» …
  //           «Так, я тоже должен нормально выглядеть на этой фотографии.») —
  //           герои ещё просто разговаривают: две летние фигурки по mood,
  //           без позы и без action-mode (как и раньше, до реплики 16);
  //       pose: "pair_kiss.png" — с реплики 16 «Всё, иди сюда!» (и до 19)
  //           вместо двух фигурок по центру окна одна картинка пары БЕЗ ФОНА
  //           (присланная «Чиби-пара в летнем поцелуе», шахматка вырезана
  //           tools/ep3_photo.py): Ваня с телефоном и Ира с жестом «мир»
  //           целуются — встали в позу и фотографируются;
  //       fx: "snap1" / "snap2" — вспышка затвора («Улыбочку!» — реплика 17,
  //           «Хорошо, фотографируемся ещё раз!» — реплика 19; вспышку ловит
  //           story.onLine в js/episode3.js);
  //       snapshot: "polaroid.png" — присланная «Пиксельная фотокарточка
  //           влюблённых» БЕЗ ФОНА (готовый полароид, нарезка tools/ep3_photo.py)
  //           показывается по центру на репликах 20–22 («Вот! Эта получилась
  //           намного лучше!» … «Обязательно! Ну что, теперь точно можно идти?»),
  //           затем снова две летние фигурки (реплика 23 и далее).
  //   • Новые герои (говорят по телефону): Максим и Андрей. Цвета их реплик
  //     в окне диалога отличаются от Иры и Вани: Максим — тёплый янтарный
  //     #ffc857, Андрей — мятно-зелёный #8ee6a2 (имя в окне всегда серое).
  //   • Телефонные звонки (реплики 24–30 — Максиму, 35–39 — Андрею): у Вани
  //     в этих репликах поле vanya: "vanya_phone.png" — присланный спрайт
  //     «Ваня с телефоном» (кудри, синяя рубашка с пальмами, телефон у уха;
  //     assets/dialog/ep3/vanya_phone.png 220×504, нарезка tools/ep3_phone.py).
  //     Поле vanya переопределяет кадр Вани из moodFrames (js/vn.js), поэтому
  //     Ваня стоит с телефоном и на репликах Максима/Андрея (он слушает), а
  //     Ира остаётся на кадре своего mood; после звонка Ваня снова на mood.
  //
  // Сцена 2 «Встреча у метро»:
  //   • Фон — присланная «Пиксельная остановка у станции Канавинская»
  //     (assets/bg/ep3_metro_stop.png, 1671×941), слой #ep3-metro.
  //   • quartetMode: true вместе с summerMode — vn.js включает класс
  //     vn-summer.vn-quartet: четыре героя прямо перед экраном, по краям сцены
  //     над окном диалога (слева пара Ваня и Ира, справа пара Андрей и Настя).
  //     До ремарки «Через некоторое время в кадре появляются Андрей и Настя.»
  //     (поле friends: true) на сцене только Ваня и Ира; на звонке Андрею у
  //     Вани поле vanya: "vanya_phone.png" (ремарка «Ваня достаёт телефон…»,
  //     «Андрей (по телефону): Алло, Вань!», ответы Вани, реплика Андрея в
  //     трубке и ремарка «Ваня убирает телефон.»). После появления друзей
  //     пары смотрят друг на друга (Ваня и Ира — вправо, Андрей и Настя —
  //     влево), у всех реплик сцены с этого момента заданы позы andrey/nastya.
  //   • Андрей и Настя — присланный PNG-лист 2×6 (assets/dialog/ep3/
  //     andrey_nastya_source.png), нарезка tools/ep3_friends.py:
  //     andrey_<0..5>.png и nastya_<0..5>.png, холст 246×504 (см. friendsFrames):
  //       0 — спокойно стоят; 1 — улыбаются; 2 — говорят с открытой ладонью;
  //       3 — удивлены; 4 — руки скрещены; 5 — смеются, рука за головой.
  //   • «Андрей (по телефону)» — отдельный ключ andrey_phone в speakers (имя
  //     «Андрей (по телефону)», цвет тот же мятный #8ee6a2, что у Андрея);
  //     vn.js считает его тем же Андреем (who-andrey / speaker-andrey).
  //   • Настя — новый герой, свой цвет реплик: сиреневый #c79bff.
  //   • Тексты сцены — дословно по «Диалог/Episode 3/scene 2.txt», включая
  //     «Я сап взял» (реплика Вани «У нас всё необходимое. Я сап взял, а ещё
  //     мы с Ирой чипсы и воду прихватили.»).
  //
  // Сцены 3–5 эпизода 3 (тексты — из присланного файла «Two Hearts — Эпизод 3
  // Сцены 2–5. Встреча, ожидание такси и поездка», копии — «Диалог/Episode 3/
  // scene 3.txt», «scene 4.txt», «scene 5.txt»):
  //   • Сцена 3 «Ожидание такси» (ep3_scene3, 19 строк: 15 реплик + 4 ремарки) —
  //     та же остановка у метро (#ep3-metro), тот же квартет (summerMode +
  //     quartetMode). Андрей и Настя видны с первой строки — friends: true
  //     стоит на ремарке 0 «Компания немного отходит в сторону…» (в vn.js флаг
  //     friendsOn держится до конца сцены). Андрей заказывает такси:
  //     «Так, всё, заказал. Машина будет через несколько минут.», затем
  //     «О, наша машина уже подъезжает.» — у героев позы andrey/nastya 0..5
  //     и mood 0..7 у Вани с Ирой, как в сцене 2.
  //   • Сцена 4 «Погрузка вещей» (ep3_scene4, 15 строк: 9 реплик + 6 ремарок) —
  //     фон станции «Канавинская» (#ep3-taxi, assets/bg/ep3_metro_stop.png,
  //     1671×941 — тот же, что в сценах 2–3, но без нарисованной машины),
  //     поверх спрайтов героев — вырезанное жёлтое такси «Яндекс Такси» с
  //     открытым багажником (carMode: true → класс vn-car у #vn-overlay,
  //     слой #vn-car с assets/bg/ep3_taxi_car.png 1669×942 между #vn-stage и
  //     окном диалога #vn-box): Андрей стоит ЗА машиной, а не на ней; окно
  //     диалога остаётся поверх такси. Тот же квартет (summerMode +
  //     quartetMode); friends: true снова на ремарке 0 «Автомобиль
  //     останавливается…» (сцена стартует заново, флаг friendsOn
  //     сбрасывается в vn.start). Прежний цельный фон с нарисованным такси
  //     (assets/bg/ep3_taxi_stop.png) остаётся в assets/bg как архивный.
  //   • Сцена 5 «Поездка» (ep3_scene5, 6 строк: 4 реплики + 2 ремарки) —
  //     rideMode: true (класс vn-ride у #vn-overlay в js/vn.js): спрайты
  //     героев скрыты, на фоне — анимированная поездка в салоне такси
  //     (#ep3-ride, assets/bg/ep3_taxi_ride.gif, 507×337, 9 кадров по 160 мс).
  //     Позы/mood у строк всё же заданы (0..7 и 0..5) — на случай отладки;
  //     friends: true на ремарке 0. После сцены 5 на фоне гифки остаётся
  //     подпись «Поездка» (без подзаголовка, .no-sub).
  //
  // Сцена 6 «Остановка» (ep3_scene6, 26 строк: 22 реплики + 4 ремарки; текст —
  // «Диалог/Episode 3/scene 6.txt», дословно из присланного сценария
  // «Сцена_Остановка.txt» с шапкой «СЦЕНА 6. ОСТАНОВКА»):
  //   • Фон — присланная «Пиксельная остановка в солнечный день»
  //     (assets/bg/ep3_bus_stop.png, 1672×941), слой #ep3-stop.
  //   • Тот же квартет (summerMode + quartetMode); friends: true на ремарке 0
  //     «Машина останавливается возле остановки…» — все четверо на сцене с
  //     первой строки.
  //   • stopCarMode: true → класс vn-stopcar у #vn-overlay: поверх фона, но ПОД
  //     спрайтами героев, показывается вырезанное жёлтое такси с открытым
  //     багажником (#vn-stop-car, assets/bg/ep3_taxi_car.png). Машина стоит у
  //     остановки с первого кадра сцены (без анимации подъезда; сдвинута ближе
  //     к зрителю — низ скрыт за окном диалога) и на ремарке 5 «Ребята
  //     выгружают вещи из машины. Ваня достаёт телефон и набирает Максима.»
  //     (fx: "carLeave") уезжает влево (vnStopCarOut, js/episode3.js:
  //     leaveStopCar()) — до конца сцены её нет.
  //   • Телефонный звонок Максиму — строки 5–18 (ремарка «Ваня достаёт
  //     телефон…» … ремарка «Ваня завершает звонок и убирает телефон.»): у Вани
  //     поле vanya: "vanya_phone.png" (как в сцене 2); на строках 19+ снова
  //     vanya_<mood>.png. Максим — who: "maksim", имя «Максим», цвет #ffc857.
  //   • После сцены 6 — подпись «Остановка» (без подзаголовка, .no-sub) на
  //     фоне остановки; внизу — квартет в позах последней ремарки; саундтрек
  //     сцены — зацикленный «Sunny Arrival» (assets/audio/sunny_arrival.mp3).

  const scenes = [
    {
      id: "ep3_scene1",
      label: "Дом",
      place: "Дом",
      summerMode: true,
      nextToast: "Дом",
      lines: [
        { kind: "talk", who: "ira", mood: 7, text: "Ну что, Ваня, кажется, мы наконец-то готовы!" },
        { kind: "talk", who: "vanya", mood: 0, text: "Ну, почти. Ты уверена, что мы ничего не забыли?" },
        { kind: "talk", who: "ira", mood: 6, text: "Так, полотенца взяли, купальники взяли, воду купили… Вроде всё!" },
        { kind: "talk", who: "vanya", mood: 2, text: "А чипсы?" },
        { kind: "talk", who: "ira", mood: 3, text: "Конечно! Чипсы тоже купили. И не забывай, что мы ещё будем шашлыки жарить!" },
        { kind: "talk", who: "vanya", mood: 1, text: "Точно! Вот это уже полноценный отдых: сначала купаться, потом шашлыки и чипсы!" },
        { kind: "talk", who: "ira", mood: 4, text: "Надеюсь, все проголодались, потому что шашлыки будут очень кстати. Интересно, а что ещё придумаем на сегодня?" },
        { kind: "talk", who: "vanya", mood: 1, text: "Думаю, сначала приедем, расположимся, а потом сразу в воду!" },
        { kind: "talk", who: "ira", mood: 4, text: "А потом можно будет с ребятами посидеть, перекусить, поболтать. Давно все вместе никуда не выбирались." },
        { kind: "talk", who: "vanya", mood: 0, text: "Да, должно получиться классно. Главное, чтобы погода не подвела." },
        { kind: "talk", who: "ira", mood: 3, text: "Да какая разница, с такой компанией везде будет весело!" },
        { kind: "talk", who: "vanya", mood: 1, text: "Кстати, мы же ещё ни одной фотографии сегодня не сделали." },
        { kind: "talk", who: "ira", mood: 6, text: "О! Точно! Давай сделаем фотку перед выходом!" },
        { kind: "talk", who: "vanya", mood: 0, text: "В зеркале?" },
        { kind: "talk", who: "ira", mood: 6, text: "Конечно! Подожди, я только волосы поправлю." },
        { kind: "talk", who: "vanya", mood: 1, text: "Так, я тоже должен нормально выглядеть на этой фотографии." },
        { kind: "talk", who: "ira", mood: 7, text: "Всё, иди сюда!", pose: "pair_kiss.png" },
        { kind: "talk", who: "vanya", mood: 5, text: "Улыбочку!", pose: "pair_kiss.png", fx: "snap1" },
        { kind: "talk", who: "ira", mood: 2, text: "Подожди! Давай ещё одну, а то на первой я не успела приготовиться.", pose: "pair_kiss.png" },
        { kind: "talk", who: "vanya", mood: 3, text: "Хорошо, фотографируемся ещё раз!", pose: "pair_kiss.png", fx: "snap2" },
        { kind: "talk", who: "ira", mood: 6, text: "Вот! Эта получилась намного лучше!", snapshot: "polaroid.png" },
        { kind: "talk", who: "vanya", mood: 5, text: "Сохраняй. Будет ещё одно воспоминание о нашем лете.", snapshot: "polaroid.png" },
        { kind: "talk", who: "ira", mood: 7, text: "Обязательно! Ну что, теперь точно можно идти?", snapshot: "polaroid.png" },
        { kind: "talk", who: "vanya", mood: 0, text: "Сейчас, я Максиму позвоню, узнаю, где они." },
        { kind: "talk", who: "vanya", mood: 1, text: "Алло, Макс! Вы где? Уже собираетесь?", vanya: "vanya_phone.png" },
        { kind: "talk", who: "maksim", mood: 1, text: "Привет! Мы уже выехали.", vanya: "vanya_phone.png" },
        { kind: "talk", who: "vanya", mood: 1, text: "Серьёзно? А вы с кем?", vanya: "vanya_phone.png" },
        { kind: "talk", who: "maksim", mood: 1, text: "Я, Данила, Альбина и Вера. Уже едем, будем искать подходящее место.", vanya: "vanya_phone.png" },
        { kind: "talk", who: "vanya", mood: 1, text: "А, понял. Ну тогда ищите хорошее местечко, мы скоро тоже будем.", vanya: "vanya_phone.png" },
        { kind: "talk", who: "maksim", mood: 1, text: "Давайте, не задерживайтесь!", vanya: "vanya_phone.png" },
        { kind: "talk", who: "vanya", mood: 1, text: "Давай, на связи!", vanya: "vanya_phone.png" },
        { kind: "talk", who: "ira", mood: 0, text: "Ну что, они уже выехали?" },
        { kind: "talk", who: "vanya", mood: 1, text: "Да, Максим уже с Данилой, Альбиной и Верой. Они едут искать место." },
        { kind: "talk", who: "ira", mood: 2, text: "Ого, а мы ещё тут собираемся! Давай поторопимся." },
        { kind: "talk", who: "vanya", mood: 1, text: "Сейчас ещё Андрею позвоню, скажу, что остальные уже уехали." },
        { kind: "talk", who: "vanya", mood: 1, text: "Алло, Андрей! Вы с Настей уже готовы?", vanya: "vanya_phone.png" },
        { kind: "talk", who: "andrey", mood: 1, text: "Привет! Да, почти. А что случилось?", vanya: "vanya_phone.png" },
        { kind: "talk", who: "vanya", mood: 1, text: "Максим и остальные ребята уже собрались и уехали. Они сейчас ищут место, так что нам тоже пора выдвигаться.", vanya: "vanya_phone.png" },
        { kind: "talk", who: "andrey", mood: 1, text: "А, понял! Тогда мы с Настей скоро будем готовы. Не задерживайтесь, скоро увидимся!", vanya: "vanya_phone.png" },
        { kind: "talk", who: "vanya", mood: 1, text: "Давай, до встречи!", vanya: "vanya_phone.png" },
        { kind: "talk", who: "ira", mood: 6, text: "Ну всё, теперь точно пора!" },
        { kind: "talk", who: "vanya", mood: 7, text: "Да, берём вещи и выдвигаемся!" },
        { kind: "talk", who: "ira", mood: 5, text: "Наконец-то! Надеюсь, сегодня будет очень классный день!" }
      ]
    },
    {
      id: "ep3_scene2",
      label: "Встреча у метро",
      place: "Остановка у метро",
      summerMode: true,
      quartetMode: true,
      nextToast: "Остановка у метро",
      lines: [
        { kind: "action", text: "Ваня и Ира подходят к месту встречи. Они останавливаются неподалёку от остановки и осматриваются.", mood: 0, andrey: 0, nastya: 0 },
        { kind: "talk", who: "ira", mood: 4, text: "Ну всё, мы на месте.", andrey: 0, nastya: 0 },
        { kind: "talk", who: "vanya", mood: 1, text: "Ага. Интересно, Андрей с Настей уже близко?", andrey: 0, nastya: 0 },
        { kind: "talk", who: "ira", mood: 6, text: "Позвони им, узнаем.", andrey: 0, nastya: 0 },
        { kind: "action", text: "Ваня достаёт телефон и набирает Андрея.", mood: 0, vanya: "vanya_phone.png", andrey: 0, nastya: 0 },
        { kind: "talk", who: "andrey_phone", mood: 0, text: "Алло, Вань!", vanya: "vanya_phone.png", andrey: 0, nastya: 0 },
        { kind: "talk", who: "vanya", mood: 1, text: "Привет! Вы где? Мы уже на месте.", vanya: "vanya_phone.png", andrey: 0, nastya: 0 },
        { kind: "talk", who: "andrey", mood: 4, text: "Да мы тоже почти подошли. Сейчас будем.", vanya: "vanya_phone.png", andrey: 0, nastya: 0 },
        { kind: "talk", who: "vanya", mood: 4, text: "Хорошо, ждём вас.", vanya: "vanya_phone.png", andrey: 0, nastya: 0 },
        { kind: "action", text: "Ваня убирает телефон.", mood: 0, vanya: "vanya_phone.png", andrey: 0, nastya: 0 },
        { kind: "talk", who: "ira", mood: 4, text: "Ну что, скоро будут?", andrey: 0, nastya: 0 },
        { kind: "talk", who: "vanya", mood: 1, text: "Да, уже подходят.", andrey: 0, nastya: 0 },
        { kind: "action", text: "Через некоторое время в кадре появляются Андрей и Настя.", mood: 4, friends: true, andrey: 1, nastya: 1 },
        { kind: "talk", who: "andrey", mood: 4, text: "Ну что, как вы? Заряжены на отдых?", andrey: 2, nastya: 1 },
        { kind: "talk", who: "nastya", mood: 4, text: "Всем привет!", andrey: 1, nastya: 1 },
        { kind: "talk", who: "ira", mood: 4, text: "Привет!", andrey: 1, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, text: "Привет! Конечно, куда мы денемся?", andrey: 1, nastya: 1 },
        { kind: "talk", who: "andrey", mood: 0, text: "Ну тогда рассказывайте, что с собой взяли?", andrey: 2, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, text: "У нас всё необходимое. Я сап взял, а ещё мы с Ирой чипсы и воду прихватили.", andrey: 0, nastya: 1 },
        { kind: "talk", who: "ira", mood: 6, text: "Чтобы было чем перекусить.", andrey: 1, nastya: 1 },
        { kind: "talk", who: "nastya", mood: 4, text: "Вот это правильно. Без еды никуда.", andrey: 1, nastya: 2 },
        { kind: "talk", who: "andrey", mood: 4, text: "А мы тоже кое-что взяли. Полотенца, вещи и немного еды.", andrey: 2, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, text: "Ну всё, получается, основное у нас есть.", andrey: 1, nastya: 1 },
        { kind: "talk", who: "andrey", mood: 0, text: "Главное, чтобы ничего не забыли.", andrey: 2, nastya: 1 },
        { kind: "talk", who: "ira", mood: 6, text: "Это ты сейчас кому говоришь?", andrey: 1, nastya: 1 },
        { kind: "talk", who: "andrey", mood: 3, text: "Да всем сразу!", andrey: 5, nastya: 1 },
        { kind: "action", text: "Ребята смеются.", mood: 3, andrey: 5, nastya: 5 }
      ]
    },
    {
      id: "ep3_scene3",
      label: "Ожидание такси",
      place: "Остановка у метро",
      summerMode: true,
      quartetMode: true,
      nextToast: "Остановка у метро",
      lines: [
        { kind: "action", text: "Компания немного отходит в сторону, чтобы не мешать прохожим. Андрей достаёт телефон.", mood: 0, andrey: 0, nastya: 0, friends: true },
        { kind: "talk", who: "vanya", mood: 1, text: "Ну что, как добираться будем?", andrey: 0, nastya: 0 },
        { kind: "talk", who: "andrey", mood: 0, text: "Думаю, проще всего такси вызвать. Нас четверо, да и с вещами будет удобнее.", andrey: 2, nastya: 0 },
        { kind: "talk", who: "vanya", mood: 1, text: "Согласен. Давай вызывай.", andrey: 1, nastya: 0 },
        { kind: "talk", who: "nastya", mood: 0, text: "Надеюсь, машина быстро приедет.", andrey: 1, nastya: 2 },
        { kind: "talk", who: "andrey", mood: 0, text: "Сейчас посмотрим.", andrey: 2, nastya: 1 },
        { kind: "action", text: "Андрей открывает приложение такси, указывает адрес и оформляет заказ.", mood: 0, andrey: 2, nastya: 1 },
        { kind: "talk", who: "andrey", mood: 4, text: "Так, всё, заказал. Машина будет через несколько минут.", andrey: 1, nastya: 1 },
        { kind: "talk", who: "ira", mood: 6, text: "Отлично. Скоро уже будем на месте.", andrey: 1, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, text: "Да, хочется уже сап достать и нормально отдохнуть.", andrey: 0, nastya: 1 },
        { kind: "talk", who: "nastya", mood: 0, text: "Ты, кстати, давно на нём катался?", andrey: 1, nastya: 2 },
        { kind: "talk", who: "vanya", mood: 1, text: "Давно не катался. Так что сегодня будет отличный повод.", andrey: 1, nastya: 1 },
        { kind: "talk", who: "andrey", mood: 4, text: "Главное, чтобы погода не подвела.", andrey: 2, nastya: 1 },
        { kind: "talk", who: "ira", mood: 4, text: "Да вроде всё хорошо. Надеюсь, так и останется.", andrey: 1, nastya: 1 },
        { kind: "action", text: "Ребята продолжают разговаривать, пока ждут машину.", mood: 4, andrey: 1, nastya: 1 },
        { kind: "action", text: "На телефоне Андрея появляется уведомление.", mood: 0, andrey: 2, nastya: 0 },
        { kind: "talk", who: "andrey", mood: 4, text: "О, наша машина уже подъезжает.", andrey: 3, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 7, text: "Ну всё, погнали!", andrey: 1, nastya: 1 },
        { kind: "talk", who: "nastya", mood: 4, text: "Давайте только вещи не забудем.", andrey: 1, nastya: 2 }
      ]
    },
    {
      id: "ep3_scene4",
      label: "Погрузка вещей",
      place: "Такси у метро",
      summerMode: true,
      quartetMode: true,
      // Сцена 4 «Погрузка вещей»: на фоне станции (без нарисованного такси)
      // поверх спрайтов героев лежит вырезанное жёлтое такси (carMode → класс
      // vn-car у #vn-overlay, #vn-car между #vn-stage и #vn-box): Андрей стоит
      // ЗА машиной (его нижняя часть скрыта кузовом/багажником), окно диалога
      // остаётся выше такси.
      carMode: true,
      nextToast: "Такси у метро",
      lines: [
        { kind: "action", text: "Автомобиль останавливается неподалёку от ребят. Водитель открывает багажник. Компания начинает складывать вещи.", mood: 0, andrey: 0, nastya: 0, friends: true },
        { kind: "action", text: "Ваня подходит к багажнику и аккуратно укладывает сап.", mood: 0, andrey: 0, nastya: 0 },
        { kind: "talk", who: "vanya", mood: 1, text: "Так, сап на месте. Теперь продукты.", andrey: 0, nastya: 0 },
        { kind: "action", text: "Ваня ставит рядом пакет с чипсами и водой.", mood: 0, andrey: 0, nastya: 0 },
        { kind: "talk", who: "ira", mood: 6, text: "Аккуратнее там, только ничего не помни.", andrey: 0, nastya: 0 },
        { kind: "talk", who: "vanya", mood: 1, text: "Всё нормально, я всё аккуратно положил.", andrey: 0, nastya: 0 },
        { kind: "action", text: "Андрей подходит со своими вещами и кладёт в багажник полотенца и пакет с едой.", mood: 0, andrey: 0, nastya: 0 },
        { kind: "talk", who: "andrey", mood: 0, text: "Так, это тоже сюда. Вроде всё поместилось.", andrey: 2, nastya: 1 },
        { kind: "talk", who: "nastya", mood: 0, text: "А мои вещи куда положить?", andrey: 0, nastya: 2 },
        { kind: "talk", who: "andrey", mood: 0, text: "Давай сюда, сейчас немного подвинем.", andrey: 2, nastya: 1 },
        { kind: "action", text: "Андрей поправляет вещи в багажнике, освобождая место.", mood: 0, andrey: 2, nastya: 1 },
        { kind: "talk", who: "ira", mood: 4, text: "Ну что, вроде ничего не забыли?", andrey: 1, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, text: "Вроде всё взяли. Можно отправляться.", andrey: 1, nastya: 1 },
        { kind: "talk", who: "andrey", mood: 4, text: "Тогда закрываем багажник и по машинам.", andrey: 2, nastya: 1 },
        { kind: "action", text: "Багажник закрывается. Ребята направляются к дверям автомобиля.", mood: 7, andrey: 1, nastya: 1 }
      ]
    },
    {
      id: "ep3_scene5",
      label: "Поездка",
      place: "Салон такси",
      summerMode: true,
      rideMode: true,
      nextToast: "Поездка",
      lines: [
        { kind: "action", text: "Ребята рассаживаются по местам.", mood: 0, andrey: 0, nastya: 0, friends: true },
        { kind: "talk", who: "andrey", mood: 0, text: "Ну что, все пристегнулись?", andrey: 2, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, text: "Да, всё, можно ехать.", andrey: 0, nastya: 1 },
        { kind: "talk", who: "nastya", mood: 4, text: "Ну наконец-то! Теперь осталось только добраться.", andrey: 1, nastya: 2 },
        { kind: "talk", who: "ira", mood: 6, text: "Да, самое интересное ещё впереди.", andrey: 1, nastya: 1 },
        { kind: "action", text: "Машина трогается с места. За окном начинают проплывать городские улицы.", mood: 4, andrey: 1, nastya: 1 }
      ]
    },
    {
      id: "ep3_scene6",
      label: "Остановка",
      place: "Остановка",
      summerMode: true,
      quartetMode: true,
      // Сцена 6 «Остановка»: пиксельная остановка в солнечный день (#ep3-stop),
      // квартет Ваня/Ира + Андрей/Настя и такси с открытым багажником
      // (#vn-stop-car, stopCarMode → класс vn-stopcar): стоит у остановки с
      // первого кадра сцены (низ скрыт за окном диалога) и уезжает влево по
      // хуку fx: "carLeave" на ремарке 5 «Ребята выгружают вещи из машины.
      // Ваня достаёт телефон и набирает Максима.» (js/episode3.js: leaveStopCar()).
      // Звонок Максиму — строки 5–18: у Вани vanya_phone.png, Максим говорит
      // в трубке (who: maksim, имя «Максим», цвет #ffc857). После сцены 6 —
      // подпись «Остановка» и квартет на фоне остановки.
      stopCarMode: true,
      nextToast: "Остановка",
      lines: [
        { kind: "action", text: "Машина останавливается возле остановки. Ребята выходят из неё и начинают доставать вещи из багажника.", mood: 0, andrey: 0, nastya: 0, friends: true },
        { kind: "talk", who: "andrey", mood: 4, text: "Ну всё, приехали.", andrey: 2, nastya: 1 },
        { kind: "talk", who: "nastya", mood: 4, text: "Наконец-то!", andrey: 1, nastya: 2 },
        { kind: "talk", who: "ira", mood: 6, text: "Так, а куда всё это складывать?", andrey: 1, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, text: "Пока сюда поставим. Сейчас разберёмся.", andrey: 1, nastya: 1 },
        { kind: "action", text: "Ребята выгружают вещи из машины. Ваня достаёт телефон и набирает Максима.", mood: 0, vanya: "vanya_phone.png", fx: "carLeave", andrey: 0, nastya: 1 },
        { kind: "talk", who: "maksim", mood: 0, text: "Алло?", vanya: "vanya_phone.png", andrey: 0, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, text: "Макс, привет. Мы уже приехали.", vanya: "vanya_phone.png", andrey: 0, nastya: 1 },
        { kind: "talk", who: "maksim", mood: 1, text: "О, отлично! Вы где сейчас?", vanya: "vanya_phone.png", andrey: 1, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, text: "Да вот, на остановке стоим, вещи выгрузили.", vanya: "vanya_phone.png", andrey: 1, nastya: 1 },
        { kind: "talk", who: "maksim", mood: 4, text: "Слушай, тут небольшая проблема…", vanya: "vanya_phone.png", andrey: 1, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 4, text: "Какая ещё проблема?", vanya: "vanya_phone.png", andrey: 1, nastya: 1 },
        { kind: "talk", who: "maksim", mood: 4, text: "Мы уголь не купили. И овощи тоже забыли.", vanya: "vanya_phone.png", andrey: 0, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 4, text: "Серьёзно?", vanya: "vanya_phone.png", andrey: 3, nastya: 1 },
        { kind: "talk", who: "maksim", mood: 4, text: "Ага. Можете по пути зайти в «Пятёрочку»? Купить уголь и овощи.", vanya: "vanya_phone.png", andrey: 3, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, text: "Ладно, без проблем. Сейчас зайдём.", vanya: "vanya_phone.png", andrey: 1, nastya: 1 },
        { kind: "talk", who: "maksim", mood: 1, text: "Спасибо! Тогда ждём вас.", vanya: "vanya_phone.png", andrey: 1, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, text: "Давай, скоро будем.", vanya: "vanya_phone.png", andrey: 1, nastya: 1 },
        { kind: "action", text: "Ваня завершает звонок и убирает телефон.", mood: 0, vanya: "vanya_phone.png", andrey: 1, nastya: 1 },
        { kind: "talk", who: "ira", mood: 4, text: "Ну что там?", andrey: 0, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, text: "У нас небольшое дополнительное задание. Надо зайти в «Пятёрочку».", andrey: 3, nastya: 3 },
        { kind: "talk", who: "andrey", mood: 4, text: "А что купить?", andrey: 2, nastya: 1 },
        { kind: "talk", who: "vanya", mood: 1, text: "Уголь и овощи. Максим сказал, что они забыли их купить.", andrey: 0, nastya: 1 },
        { kind: "talk", who: "nastya", mood: 4, text: "Ну, значит, сначала магазин, потом отдых.", andrey: 1, nastya: 2 },
        { kind: "talk", who: "ira", mood: 6, text: "Главное, чтобы больше ничего не забыли.", andrey: 5, nastya: 1 },
        { kind: "action", text: "Ребята собирают вещи и начинают обсуждать, кто пойдёт за покупками.", mood: 7, andrey: 1, nastya: 1 }
      ]
    }
  ];

  // Кадры летних фигурок по mood (файлы в assets/dialog/ep3/, нарезка
  // tools/ep3_sprites.py из «Пиксельная пара: летние позы и эмоции.gif»;
  // кадр 1 Вани vanya_1.png заменён присланным спрайтом — tools/ep3_vanya1.py).
  // У обоих героев общий холст 220×504: Ваня слева, Ира справа.
  // Кадр 2: Ваня надулся (vanya_2.png), а Ира не злится — просто стоит
  // спокойно (ira_0.png): сердитый ira_2.png с «паром» над головой в игре
  // не показывается (замечание к реплике «А чипсы?»).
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

  // Позы Андрея и Насти (PNG-лист 2×6, assets/dialog/ep3/andrey_nastya_source.png;
  // нарезка tools/ep3_friends.py → andrey_<0..5>.png и nastya_<0..5>.png,
  // холст 246×504, линия пола y = 493): 0 — спокойно стоят (руки в карманах /
  // за спиной); 1 — улыбаются; 2 — говорят с открытой ладонью; 3 — удивлены
  // (руки у груди, штрихи у головы); 4 — руки скрещены; 5 — смеются, рука за
  // головой. В сцене 2 поза задаётся полями andrey / nastya у реплики.
  const friendsFrames = {
    andrey: ["andrey_0.png", "andrey_1.png", "andrey_2.png", "andrey_3.png", "andrey_4.png", "andrey_5.png"],
    nastya: ["nastya_0.png", "nastya_1.png", "nastya_2.png", "nastya_3.png", "nastya_4.png", "nastya_5.png"]
  };

  N.dialogStory3 = {
    id: "ep3",
    episode: 3,
    assetBase: "assets/dialog/ep3/",
    summerMode: true,
    // color — цвет текста реплики героя (имя в окне всегда серое #b9b5ae):
    // Ира — розовая #ff5fa2, Ваня — голубой #7cc4ff (как в эпизодах 1–2);
    // новые герои: Максим — янтарный #ffc857, Андрей — мятно-зелёный #8ee6a2
    // (и «Андрей (по телефону)» — тот же мятный), Настя — сиреневый #c79bff.
    speakers: {
      ira: { name: "Ира", color: "#ff5fa2" },
      vanya: { name: "Ваня", color: "#7cc4ff" },
      maksim: { name: "Максим", color: "#ffc857" },
      andrey: { name: "Андрей", color: "#8ee6a2" },
      andrey_phone: { name: "Андрей (по телефону)", color: "#8ee6a2" },
      nastya: { name: "Настя", color: "#c79bff" }
    },
    order: ["ep3_scene1", "ep3_scene2", "ep3_scene3", "ep3_scene4", "ep3_scene5", "ep3_scene6"],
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
