// Generated from the CRM guide by tools/build_guide.py
function findGuideTopics(text) {
    const query = text.toLowerCase().replaceAll("ё","е").replace(/[?!.]+$/, "").trim();
    const topics = [
      [null, "guide-order-item", "Убрать товар или услугу из заказа"],
      [null, "guide-booking-advance", "Предоплата при записи через бота"],
      [null, "guide-delete-customer", "Удалить данные одного клиента"],
      [null, "guide-delete-account", "Удалить весь аккаунт владельца"],
      [/объедин.*(?:клиент|карточк)|дубл.*клиент/, "guide-merge", "Объединить карточки одного клиента"],
      [/(?:добав|созда|загруз|внес).*(?:услуг|товар)|(?:измен|помен|установ|задать|исправ).*(?:цен|стоимост)|цен.*(?:товар|услуг)|каталог/, "guide-catalog", "Добавить услугу или товар, изменить цену"],
      [/выходн|отпуск|график работы|рабоч.*час/, "guide-hours", "Рабочие часы, выходные и отпуск"],
      [/офлайн|без интернет|нет кнопки|открыть crm|запустить crm/, "guide-open", "Вход в CRM через Telegram и подключение к интернету"],
      [/перейти на год|годов.*подпис|переход на год/, "guide-year", "Перейти на годовую подписку"],
      [/обновить валют|(?:помен|измен|добав|смен).*валют/, "guide-profile", "Валюты бизнеса"],
      [/доход|прибыл|выручк|аналитик|сводк/, "guide-summary", "Посмотреть доход в сводке"],
      [/напом.*(?:долг|оплат)|долг.*напом/, "guide-due", "Напомнить об оплате заказа"],
      [/повтор.*заказ/, "guide-repeat-order", "Повторить заказ"],
      [/повтор.*(?:запис|визит)|серия.*запис/, "guide-series", "Повторять запись по расписанию"],
      [null, "guide-booking-link", "Скопировать ссылку для записи"],
      [/нет свободн|не видит.*(?:врем|окн|мест)|что увидит клиент/, "guide-online-settings", "Проверить условия онлайн-записи и свободное время"],
      [/ссылк.*оплат|оплат.*ссылк|реквизит|выставить счет/, "guide-requisites", "Как передать клиенту реквизиты для оплаты"],
      [null, "guide-message-link", "Поделиться ссылкой для сообщений"],
      [null, "guide-free-order", "Как отметить заказ со скидкой 100%"],
      [/залог/, "guide-deposits", "Как вернуть залог"],
      [null, "guide-return", "Как вернуть оборудование"],
      [/отмен.*заказ|отмен.*оплат(?!.*подпис)|удал.*заказ/, "guide-refund", "Отмена заказа или возврат оплаты клиенту"],
      [null, "guide-stars-refund", "Возврат Stars за подписку · /paysupport"],
      [/отмен.*подпис|отключ.*подпис|(?:отключ|отмен|убра).*продлен|автопродлен|отпис|cancel/, "guide-cancel-renewal", "Как отключить автопродление · /cancel"],
      [/команд.*бот|бот.*команд|^команды$/, "s15", "Команды бота"],
      [/сотрудник|команд|общий доступ|совместн|team/, "guide-access", "Доступ к CRM есть только у владельца"],
      [/свободн.*(?:врем|окн)|^время$|расписани|календар/, "s6", "Календарь и свободные окна"],
      [/групп|записать на курс|записать двух клиент/, "guide-group", "Групповые занятия и перенос группы"],
      [/перен(?:ос|ес).*?(?:запис|визит|встреч)|отмен.*(?:запис|визит|встреч)|^перенос$/, "guide-move", "Перенос и отмена записи"],
      [/не приш|неявк|пропуст.*визит/, "guide-checkout", "Как отметить, что клиент не пришёл"],
      [/напом.*без (?:телег|telegram)/, "guide-reminder", "Как напомнить о визите без Telegram"],
      [/напом|уведомлен|оповещен/, "guide-notifications", "Напоминания и уведомления"],
      [/(?:отключ|выключ)[а-я]*\s+(?:онлайн[ -]?|само|самостоятельную )?запис/, "guide-disable-booking", "Отключить самостоятельную запись клиентов"],
      [/без (?:телег|telegram)|вручную|без бот/, "guide-manual", "Как добавить клиента без Telegram"],
      [/выгруз|экспорт|export|забрать данн|скачать.*(?:таблиц|excel|csv)/, "guide-export", "Выгрузка клиентов, оплат и расходов"],
      [/эксел|эксэл|excel|импорт|перен(?:ос|ес).*?(?:баз|клиент|таблиц)|загруз.*клиент|^csv$/, "guide-import", "Перенос базы из Excel через CSV"],
      [/стран|переезд|часов.*пояс|закрыть бизнес/, "guide-change-business", "Смена страны, времени или закрытие бизнеса"],
      [/самозапис|онлайн[ -]?запис|запис.*сам|записаться|booking/, "s7", "Как включить самостоятельную запись клиентов"],
      [/записа.*клиент|^запис[ьи]$/, "start-appointment", "Записать клиента вручную"],
      [/прокат|аренд|брон/, "guide-rental", "Аренда, прокат и бронирование"],
      [/сертификат/, "guide-certificates", "Подарочные сертификаты"],
      [/достав|выдач|самовывоз/, "guide-handover", "Выдача и доставка"],
      [/(?:остат|остал|сколько).*абонемент|абонемент.*(?:остат|остал|сколько)|сколько.*заняти.*остал/, "guide-lessons-left", "Сколько занятий осталось по абонементу"],
      [/аванс|предоплат|остаток|частичн.*оплат|deposit/, "guide-advance", "Предоплата и остаток по заказу"],
      [/оплат.*(?:заказ|клиент)|принима.*(?:оплат|деньг)|^оплат[ау]$|^qr$/, "guide-record", "Как отметить оплату клиента"],
      [/цен[ауы]|стоимост|сколько стоит|тариф|карт[ауы]$|stars|старс|звезд|пробн|подписк|price|как оплатить|списан/, "s2", "Стоимость подписки в Stars и пробный период"],
      [/премиум|premium|business|подключ.*бот|нужен.*бот|перепис/, "s3", "Бот и Telegram Business · когда нужен Premium"],
      [/налог|чеки?$|нпд|tax/, "s10", "Чеки и налоги"],
      [/расход/, "guide-expenses", "Как учесть расходы"],
      [/абонемент/, "start-lessons", "Занятия по абонементу"],
      [/смет|скидк/, "start-quote", "Согласование сметы и скидки"],
      [/^клиент[ыау]?$/, "s11", "Карточка и история клиента"],
      [/заказ/, "start-order", "Как принять заказ"],
      [/поддерж|помощь/, "guide-help", "Поддержка · по оплате подписки /paysupport"],
    ];
    const choose = (...ids) => ids.map(id => topics.find(topic => topic[1] === id));
    if (/отключ|выключ|убрать/.test(query) && /напом|уведомлен|оповещен/.test(query))
      return choose("guide-notifications");
    if (/предоплат/.test(query) && /запис|брон/.test(query) && /включ|отключ|настро/.test(query))
      return choose("guide-booking-advance");
    if (/перен(?:ос|ес)/.test(query) && /клиент/.test(query) && /врем|другой день|дату|завтра/.test(query))
      return choose("guide-move");
    if (/убрать.*(?:товар|позици|услуг)/.test(query) && /заказ/.test(query))
      return choose("guide-order-item");
    if (/(?:убрать|удалить|исключить)\s+(?:клиент|участник|ученик)[а-я]*\s+из\s+/.test(query)) {
      if (/групп/.test(query)) return choose("guide-group");
      if (/запис|визит|встреч/.test(query)) return choose("guide-move");
      if (/абонемент/.test(query)) return choose("start-lessons");
      if (/заказ/.test(query)) return choose("start-order");
    }
    const deletion = /(?:удал(?:и|я|ен)|стереть|стира|очист|закрыть(?=\s+аккаунт))[а-я]*/.exec(query);
    if (deletion) {
      // Prefer the first object after the verb. Later nouns often describe context.
      const after = query.slice(deletion.index + deletion[0].length);
      const subject = /аккаунт|клиент|контакт|заказ|оплат|платеж|запис|визит|брон|товар|позици|услуг/;
      const target = (subject.exec(after) || subject.exec(query))?.[0] ?? "";
      if (target === "аккаунт") return choose("guide-delete-account");
      if (/товар|позици|услуг/.test(target) && /заказ/.test(query)) return choose("guide-order-item");
      if (/заказ|оплат|платеж/.test(target)) return choose("guide-refund");
      if (/запис|визит|брон/.test(target)) return choose("guide-move");
      if (/клиент|контакт|карточк/.test(query)) return choose("guide-delete-customer");
      if (/бизнес/.test(query) && !/аккаунт/.test(query)) return choose("guide-change-business");
      if (/аккаунт|все данн/.test(query)) return choose("guide-delete-account");
      if (/данн|баз/.test(query)) return choose("guide-delete-customer","guide-delete-account");
    }
    if (/бесплатн.*заказ|заказ.*бесплатн|скидк.*100|нулев.*(?:итог|заказ)|без поступления/.test(query))
      return choose("guide-free-order");
    if (/чаев/.test(query)) return choose("guide-refund");
    if (/возврат|верну|верни|refund|paysupport/.test(query)) {
      if (/сертификат/.test(query)) return choose("guide-certificates");
      if (/подпис|stars|старс|звезд|paysupport/.test(query)) return choose("guide-stars-refund");
      if (/залог/.test(query)) return choose("guide-deposits");
      if (/оборуд|комплект|техник/.test(query)) return choose("guide-return");
      if (/клиент|заказ|денег|деньг|оплат|аванс/.test(query)) return choose("guide-refund");
      if (/возврат|refund/.test(query)) return choose("guide-stars-refund","guide-refund","guide-deposits");
    }
    if (/абонемент/.test(query) && /продлен|продлит/.test(query) && !/оплат|платеж|запис|визит/.test(query))
      return choose("start-lessons");
    if (/ссылк|позвать клиента в бот/.test(query) && !/оплат|подпис|возврат/.test(query)) {
      if (/запис|брон/.test(query)) return choose("guide-booking-link");
      if (/чат|сообщ|перепис/.test(query)) return choose("guide-message-link");
      if (/клиент|бизнес|бот|отправ|подел/.test(query)) return choose("guide-message-link","guide-booking-link");
    }
    if (/восстановить доступ|меняю телефон|перен.*другой аккаунт/.test(query)) return choose("guide-access","guide-help");
    if (/оплатил два раза/.test(query)) return choose("guide-help","guide-refund");
    if (/цен|стоимост/.test(query) && /подпис|stars|старс|звезд|тариф/.test(query)) return choose("s2");
    if (/предоплат/.test(query) && /чек/.test(query)) return choose("guide-advance","s10");
    if (/оплат.*не прош|не прош.*оплат|не могу оплатить|не получил.*оплат/.test(query)) {
      if (/клиент|заказ/.test(query)) return choose("guide-record");
      if (/подпис|stars|старс|звезд/.test(query)) return choose("guide-help");
      return choose("guide-help","guide-record");
    }
    const order = /заказ/.test(query);
    const hit = topics.find(([pattern, id]) => {
      if (order && id === "guide-catalog") return false;
      if (order && id === "s2" && !/подпис|stars|старс|звезд|тариф/.test(query)) return false;
      return pattern?.test(query);
    });
    if (query === "вернуть") return choose("guide-stars-refund","guide-refund","guide-deposits");
    if (hit && hit[1] === "guide-record" && /^оплат[ау]$/.test(query)) {
      return choose("guide-record","s2");
    }
    return hit ? [hit] : [];
  }
