// Standalone examples. No network, customer input or CRM writes.
(() => {
  const panel = document.getElementById("demo");
  if (!panel.showModal) return;
  const screen = panel.querySelector(".demo-screen");
  const picker = panel.querySelector("select");
  const progress = panel.querySelector("progress");
  const service = (request, item, amount) => ({
    request, item, amount, action: "Записать", question: "Выберите время", options: ["Пятница, 10:00", "Пятница, 15:00"],
    confirm: "Подтвердить запись", next: "Визит состоялся", summary: "Визит завершён",
  });
  const order = (request, item, amount) => ({
    request, item, amount, action: "Создать заказ", question: "Как передать заказ?", options: ["Самовывоз", "Доставка"],
    confirm: "Сохранить заказ", next: "Заказ оформлен", summary: "Заказ в работе", partial: true,
  });
  const cases = {
    beauty: service("Можно записаться на стрижку в пятницу?", "Стрижка", "60 Br"),
    lessons: {
      request: "Можно присоединиться к группе по акварели?", item: "Акварель", amount: "1 500 ₽",
      action: "Записать ученика", question: "Выберите группу",
      options: ["14:00 · занято 3 из 4", "17:00 · занято 2 из 4"],
      choices: ["14:00 · все 4 места заняты", "17:00 · занято 3 из 4"],
      confirm: "Добавить в группу", next: "Ученик пришёл", summary: "Занятие проведено",
    },
    repair: {
      request: "Камера не включается. Что можно сделать?", item: "Камера · в сумке, без зарядки", amount: "8 500 ₽",
      action: "Принять на диагностику", question: "Диагностика завершена. Что включить в смету?",
      options: ["Замена разъёма · 8 500 ₽", "Чистка контактов · 2 000 ₽"], amounts: ["8 500 ₽", "2 000 ₽"],
      confirm: "Предложить смету", next: "Клиент согласовал. Камера готова к выдаче", summary: "Ремонт оплачен",
    },
    sales: order("Отложите два набора керамики, пожалуйста.", "Два набора керамики", "49 200 ₸"),
    rent: {
      request: "Нужны две камеры и штатив на вечер.", item: "Две камеры и штатив", amount: "240 ₾",
      action: "Проверить занятость", question: "Комплект свободен. Выберите период",
      options: ["18:00–20:00 · 240 ₾", "18:00–21:00 · 360 ₾"], amounts: ["240 ₾", "360 ₾"],
      confirm: "Оформить бронь", next: "Комплект выдан. Залог 100 ₾ учтён отдельно", summary: "Прокат оплачен. Возврат ещё предстоит",
    },
    freelance: {
      request: "Пришлёте смету на логотип?", item: "Дизайн логотипа", amount: "35 000 ₽",
      action: "Подготовить смету", question: "Какие работы включить?",
      options: ["Логотип · 35 000 ₽", "С визитками · 42 000 ₽"], amounts: ["35 000 ₽", "42 000 ₽"],
      confirm: "Отправить PDF", next: "Клиент согласовал смету. Создан заказ", summary: "Заказ в работе", partial: true,
    },
    photo: service("Планируем семейную съёмку в пятницу. Когда удобно?", "Семейная съёмка", "7 500 сом"),
    cakes: order("Нужен шоколадный торт к субботе.", "Торт · 2 кг, шоколад", "540 000 сум"),
    consulting: service("Хочу обсудить проект в пятницу. Есть время?", "Консультация", "850 лей"),
    custom: order("Можно заказать пошив штор?", "Пошив штор", "180 Br"),
  };
  const labels = ["Переписка", "Выбор", "Подтверждение", "Оплата", "Сводка"];
  let step, choice, paid;

  function add(tag, text, action) {
    const node = document.createElement(tag);
    node.textContent = text;
    if (action) node.onclick = action;
    screen.append(node);
    return node;
  }
  function show(n) {
    step = n;
    if (!step) { choice = 0; paid = 0; }
    const key = picker.value;
    const c = cases[key];
    const total = c.amounts?.[choice] || c.amount;
    const [digits, unit] = total.split(/ (?=[^0-9 ]+$)/);
    const price = Number(digits.replaceAll(" ", ""));
    const money = value => value.toLocaleString("ru-RU") + " " + unit;
    screen.replaceChildren();
    progress.value = n + 1;
    panel.querySelector(".demo-back").disabled = n === 0;
    panel.querySelector(".step").textContent = (n + 1) + " из 5 · " + labels[n];
    const heading = add("h3", n === 0 ? "Анна" : n === 1 ? c.question : n === 2 ? c.item : n === 3 ? c.next : c.summary);
    heading.tabIndex = -1;
    if (n === 0) {
      add("p", c.request).className = "incoming";
      add("button", c.action, () => show(1));
    } else if (n === 1) {
      c.options.forEach((text, i) => add("button", text, () => { choice = i; show(2); }));
    } else if (n === 2) {
      add("p", c.options[choice]);
      if (!c.amounts) add("strong", "К оплате " + total);
      add("button", c.confirm, () => show(3));
    } else if (n === 3) {
      add("p", "Отметьте сумму, которую получили от клиента. В демо деньги не списываются.");
      const record = value => { paid = value; show(4); };
      if (c.partial) {
        const part = key === "sales" ? 20000 : key === "cakes" ? 200000 : price / 2;
        add("button", "Предоплата " + money(part), () => record(part));
      }
      add("button", "Получено " + total, () => record(price));
    } else {
      add("p", (c.choices || c.options)[choice]);
      add("strong", "Поступило " + money(paid));
      add("p", paid === price ? "Оплачено полностью" : "Осталось получить " + money(price - paid));
      add("button", "Пройти ещё раз", () => show(0));
      window.sgGoal?.("demo_complete", { example:key });
    }
    panel.scrollTop = 0;
    if (panel.open) heading.focus({preventScroll:true});
  }
  document.querySelectorAll("[data-demo]").forEach(link => {
    const key = link.dataset.demo;
    if (!cases[key]) return;
    if (link.closest(".story")) {
      picker.add(new Option(link.closest(".story").querySelector(".eyebrow").textContent, key));
    }
    link.onclick = event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      picker.value = key;
      show(0);
      panel.showModal();
      window.sgGoal?.("demo_start", { example:key });
    };
  });
  picker.onchange = () => show(0);
  panel.querySelector(".demo-back").onclick = () => show(step - 1);
  panel.querySelector(".demo-close").onclick = () => panel.close();
})();
