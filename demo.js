// Standalone examples. Progress stays in the current history entry. No CRM writes.
(() => {
  document.body.insertAdjacentHTML("beforeend", `<dialog id="demo" aria-label="Демонстрация SoloGram">
<div class="demo-toolbar"><button class="demo-back" aria-label="Предыдущий шаг">←</button><b>Демо SoloGram</b><button class="demo-share" aria-label="Скопировать ссылку на демо" title="Скопировать ссылку на демо"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="21" height="21" aria-hidden="true"><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 10 6-4m-6 8 6 4"/></svg></button><button class="demo-close" aria-label="Закрыть демо">×</button></div>
<select aria-label="Вид бизнеса"></select>
<progress max="5" aria-label="Шаг демонстрации"></progress>
<div class="step"></div><div class="demo-screen" aria-live="polite"></div>
<small class="example-note">Учебный пример. В CRM ничего не записывается.</small>
<small role="status" class="share-note"></small>
</dialog>`);
  const panel = document.getElementById("demo");
  if (!panel.showModal) return;
  const screen = panel.querySelector(".demo-screen");
  const picker = panel.querySelector("select");
  const progress = panel.querySelector("progress");
  const service = (request, item, amount) => ({
    request, item, amount, calendar:true, action: "Записать", question: "Выберите время", options: ["Пятница, 10:00", "Пятница, 15:00"],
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
  const {countries, guides} = window.sgExamples;
  const params = new URLSearchParams(location.search);
  const load = key => { try { return localStorage.getItem(key); } catch { return null; } };
  function save(key, value) {
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch { /* Optional, including in private browsing. */ }
  }
  const calculator = document.querySelector(".calculator");
  const restored = history.state?.progress;
  const code = calculator?.dataset.code || params.get("country") ||
    (restored ? restored.country : params.has("demo") ? null : load("sg_country"));
  let country = Object.hasOwn(countries, code) ? countries[code] : null;
  let last = load("sg_demo");
  const preferred = restored?.calculation || load("sg_case");
  const calculation = Object.hasOwn(cases, preferred) ? preferred : country?.primary;
  const shared = Object.hasOwn(cases, params.get("demo"));
  // A country supplies currency and prices, never a new business preference.
  if (country && params.has("country") && !shared && !restored) save("sg_country", code);
  function example(key) {
    const base = cases[key];
    if (!country) return base;
    const value = country.prices[key];
    const format = n => n.toLocaleString("ru-RU") + " " + country.unit;
    const result = {...base, amount:format(value), partial:true};
    result.advance = country.primary === key ? country.paid : Math.floor(value / 2);
    if (base.amounts) {
      const second = key === "repair" ? Math.round(value / 4) :
        key === "rent" ? value * 3 / 2 : Math.round(value * 6 / 5);
      result.amounts = [result.amount, format(second)];
      result.options = base.options.map((text,i) => text.split(" · ")[0] + " · " + result.amounts[i]);
    }
    if (key === "rent") {
      result.deposit = format(Math.round(value * 5 / 12));
      result.next = "Комплект выдан. Залог " + result.deposit + " учтён отдельно";
    }
    return result;
  }
  if (calculator && calculation !== country.primary) {
    const selected = example(calculation);
    calculator.setExample(calculation, selected.item, country.prices[calculation], selected.advance);
  }
  const notice = document.createElement("div");
  notice.className = "demo-country";
  const reset = document.createElement("button");
  reset.textContent = "Сбросить";
  const intro = document.querySelector(".business-intro");
  if (intro && country) {
    const key = intro.querySelector("[data-demo]").dataset.demo;
    const c = example(key);
    if (shared) reset.textContent = "Закрыть пример";
    notice.append("Пример · " + country.name + " · " + c.amount + " ", reset);
    intro.before(notice);
    if (key === "sales" || key === "freelance") {
      notice.previousElementSibling.textContent = key === "sales" ?
        "Два набора керамики стоят " + c.amount + ". Отметьте предоплату и проверьте остаток при выдаче." :
        "Отправьте смету на логотип за " + c.amount + ". Клиент сможет согласовать сумму или запросить изменения.";
    }
  }
  function clearPreferences() {
    country = null;
    last = null;
    for (const key of ["sg_country","sg_case","sg_demo"]) save(key, null);
    const url = new URL(location.href);
    url.searchParams.delete("country");
    url.searchParams.delete("demo");
    history.replaceState(history.state, "", url);
  }
  reset.onclick = () => {
    if (shared) location.replace("./");
    else { clearPreferences(); location.reload(); }
  };
  window.sgJourney = {
    example, clearPreferences, country, guides,
    preferred: () => Object.hasOwn(cases, last) ? last : null,
    select(key) { last = key; save("sg_demo", key); },
  };
  const labels = ["Переписка", "Выбор", "Подтверждение", "Оплата", "Сводка"];
  const names = {
    beauty:"Красота", lessons:"Обучение", repair:"Ремонт", sales:"Продажи", rent:"Аренда",
    freelance:"Фриланс", photo:"Фотография", cakes:"Кондитеры", consulting:"Консультации", custom:"Другое",
  };
  for (const [key,label] of Object.entries(names)) picker.add(new Option(label, key));
  let step, choice, paid, current, custom, changed;
  function fridayLabel() {
    const friday = new Date();
    friday.setHours(12, 0, 0, 0);
    friday.setDate(friday.getDate() + ((5 - friday.getDay() + 7) % 7 || 7));
    return "Пятница, " + friday.toLocaleDateString("ru-RU", {day:"numeric", month:"long", year:"numeric"});
  }
  function keepProgress() {
    const progress = {key:current, country:country ? code : null, step, choice, paid:String(paid), changed};
    if (custom) {
      progress.calculation = custom.key;
      progress.amounts = [String(custom.total), String(custom.paid)];
    }
    history.replaceState({...history.state, progress}, "");
  }
  function leave() {
    if (step < 4) window.sgGoal?.("demo_exit", { example:current, step:step + 1 });
  }
  panel.addEventListener("close", leave);
  window.addEventListener("pagehide", () => { if (panel.open) leave(); });

  function add(tag, text, action) {
    const node = document.createElement(tag);
    node.textContent = text.replace(/(\d) (?=Br|₽|₸|₾|сом|сум|лей|֏|₼)/g, "$1\u00a0");
    if (action) node.onclick = action;
    screen.append(node);
    return node;
  }
  const instructions = {
    beauty:["start-appointment","Как записать клиента"],
    lessons:["guide-group","Как добавить участника в группу"],
    repair:["guide-quote","Как согласовать смету ремонта"],
    sales:["start-order","Как оформить заказ с товарами"],
    rent:["guide-return","Как оформить прокат комплекта"],
    freelance:["start-quote","Как отправить смету"],
    photo:["guide-appointment","Как записать на съёмку"],
    cakes:["guide-handover","Как оформить выдачу или доставку"],
    consulting:["start-appointment","Как записать на консультацию"],
    custom:["start-order","Как оформить заказ"],
  };
  function show(n, restoring = false) {
    step = n;
    if (!step) { choice = 0; paid = 0; }
    const key = picker.value;
    current = key;
    const c = example(key);
    const own = custom && custom.key === key;
    const deposit = (own ? "Залог в примере — " : "Залог ") + (c.deposit || "100 ₾");
    panel.classList.toggle("personal", Boolean(own));
    panel.classList.toggle("ym-hide-content", Boolean(own));
    panel.querySelector(".share-note").textContent = "";
    panel.querySelector(".example-note").textContent = own ?
      "Ваш расчёт останется на устройстве. Ссылка откроет учебные суммы." :
      "Учебный пример. В CRM ничего не записывается.";
    panel.querySelector(".demo-toolbar b").textContent = country ? "Демо · " + country.currency : "Демо SoloGram";
    if (own && c.amounts) c.options = c.options.map(option => option.split(" · ")[0]);
    const preset = c.amounts?.[choice] || c.amount;
    const [digits, unit] = preset.split(/ (?=[^0-9 ]+$)/);
    const price = own ? custom.total : Number(digits.replace(/\s/g, ""));
    const money = own ? custom.money : value => value.toLocaleString("ru-RU") + " " + unit;
    const total = own ? money(price) : preset;
    screen.replaceChildren();
    progress.value = n + 1;
    panel.querySelector(".demo-back").disabled = n === 0;
    panel.querySelector(".step").textContent = (n + 1) + " из 5 · " + labels[n];
    const heading = add("h3", n === 0 ? "Анна" : n === 1 ? c.question : n === 2 ? c.item : n === 3 ? (key === "rent" && own ? "Комплект выдан. " + deposit : c.next) : !paid ? "Ожидаем оплату" : paid < price ? "Предоплата отмечена" : c.summary);
    heading.tabIndex = -1;
    if (n === 0) {
      heading.className = "demo-client";
      const stamp = document.createElement("small");
      stamp.textContent = "Сегодня, 09:15";
      heading.append(stamp);
      add("p", c.request).className = "incoming";
      add("button", c.action, () => show(1));
    } else if (n === 1) {
      if (c.calendar || key === "lessons" || key === "rent") {
        add("p", fridayLabel()).className = "demo-date";
      }
      c.options.forEach((text, i) => add("button", c.calendar ? text.split(", ")[1] : text, () => { choice = i; show(2); }));
    } else if (n === 2) {
      const selected = c.options[choice];
      add("p", c.amounts ? selected.split(" · ")[0] : selected);
      if (key === "sales" && !own) add("p", "2 набора × " + money(price / 2)).className = "item-line";
      if (key === "rent") add("p", "2 камеры · 1 штатив · " + deposit + " отдельно").className = "item-line";
      if (!own && key === "freelance" && choice) add("p", "Логотип " + c.amount + " + визитки " + money(price - parseInt(c.amount.replace(/\s/g, ""),10))).className = "item-line";
      add("strong", "Итого " + total);
      add("button", c.confirm, () => show(3));
    } else if (n === 3) {
      add("p", "Отметьте сумму, которую получили от клиента. В демо деньги не списываются.");
      const record = value => { paid = value; show(4); };
      if (own && custom.paid < price) {
        add("button", custom.paid ? "Предоплата " + money(custom.paid) : "Пока без оплаты", () => record(custom.paid));
      } else if (!own && c.partial) {
        const part = country ? ((!choice || !c.amounts) && c.advance || Math.floor(price / 2)) :
          key === "sales" ? 20000 : key === "cakes" ? 200000 : price / 2;
        add("button", "Предоплата " + money(part), () => record(part));
      }
      add("button", "Получено " + total, () => record(price));
    } else {
      heading.className = paid === price ? "success" : "outstanding";
      const selected = (c.choices || c.options)[choice];
      const detail = c.amounts ? selected.split(" · ")[0] : selected;
      add("p", c.item + " · " + detail.replace("–", "\u2060–\u2060")).className = "item-line";
      add("div", "Стоимость " + total);
      add("strong", "Поступило " + money(paid));
      const balance = add("p", paid === price ? "Оплачено полностью" : "Осталось получить " + money(price - paid));
      balance.className = "balance " + (paid === price ? "settled" : "pending");
      const lesson = key === "rent" ? deposit + (own ? ". В стоимость аренды не входит." : " отдельно. Примите комплект и отметьте возврат залога.") :
        !paid ? "Оплату можно отметить позже, когда деньги поступят." : paid !== price ? "Вы отметили предоплату. Остаток будет виден в заказе." :
        c.calendar ? "Вы выбрали время и отметили оплату визита." :
        key === "lessons" ? "Вы добавили ученика и отметили оплату занятия." :
        "Вы согласовали заказ и отметили оплату. В CRM он сохранится в истории клиента.";
      add("p", lesson).className = "takeaway";
      const [anchor, label] = instructions[key];
      add("a", label + " →").href = "guide.html#" + anchor;
      const launch = add("a", "Начать в Telegram");
      launch.href = "https://t.me/sologram_crm_bot?start=site";
      launch.dataset.goal = "open_bot";
      launch.className = "start-bot";
      add("button", "Пройти ещё раз", () => show(0));
      add("button", "Другой сценарий", () => {
        picker.selectedIndex = (picker.selectedIndex + 1) % picker.length;
        picker.onchange();
        picker.focus();
      });
      if (!restoring) window.sgGoal?.("demo_complete", { example:key });
    }
    if (!restoring) {
      keepProgress();
      if (!n) window.sgGoal?.("demo_start", { example:key });
      window.sgGoal?.("demo_step", { example:key, step:n + 1 });
    }
    panel.scrollTop = 0;
    if (panel.open) heading.focus({preventScroll:true});
  }
  function start(key, direct = false) {
    changed = false;
    picker.value = key;
    if (!direct) {
      history.pushState({sgDemo:key}, "", location.href);
    }
    const saved = direct && history.state?.progress;
    if (saved && Object.hasOwn(cases, saved.key)) {
      picker.value = saved.key;
      choice = saved.choice;
      changed = saved.changed;
      if (saved.amounts && calculator) {
        const values = calculator.restoreAmounts(...saved.amounts);
        custom = {...values, key:calculation};
      }
      paid = custom?.key === saved.key ? BigInt(saved.paid) : Number(saved.paid);
      show(saved.step, true);
    } else show(0);
    panel.showModal();
    if (saved) screen.querySelector("h3").focus({preventScroll:true});
  }
  document.querySelectorAll("[data-demo]").forEach(link => {
    link.onclick = event => {
      const key = link.dataset.demo;
      if (!Object.hasOwn(cases,key)) return;
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      start(key);
    };
  });
  if (calculator) {
    const use = calculator.querySelector(".use-sum");
    use.hidden = false;
    use.onclick = () => {
      const values = calculator.readAmounts();
      if (!values) return;
      custom = {...values, key:calculation};
      start(calculation);
    };
  }
  const share = panel.querySelector(".demo-share");
  share.onclick = async () => {
    const url = new URL("for-" + picker.value + ".html", location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("demo", picker.value);
    if (country) url.searchParams.set("country", code);
    try {
      await navigator.clipboard.writeText(url.href);
      panel.querySelector(".share-note").textContent = "Ссылка скопирована";
      share.classList.add("copied");
      setTimeout(() => share.classList.remove("copied"), 1600);
    } catch { window.prompt("Ссылка на демо", url.href); }
  };
  picker.onchange = () => {
    leave();
    changed = true;
    window.sgJourney.select(picker.value);
    save("sg_case", picker.value);
    if (history.state?.sgDemo) history.replaceState({sgDemo:picker.value}, "", location.href);
    show(0);
  };
  panel.querySelector(".demo-back").onclick = () => show(step - 1);
  function finish() {
    panel.close();
    custom = null;
    if (changed) window.dispatchEvent(new CustomEvent("sg-demo", {detail:picker.value}));
  }
  function closeDemo() {
    // Let popstate finish the traversal before releasing focus to the page.
    if (history.state?.sgDemo) {
      history.back();
      return;
    }
    const url = new URL(location.href);
    if (url.searchParams.has("demo")) {
      url.searchParams.delete("demo");
      url.searchParams.delete("country");
      history.replaceState(null, "", url);
    }
    finish();
  }
  panel.querySelector(".demo-close").onclick = closeDemo;
  panel.addEventListener("cancel", event => {
    event.preventDefault();
    closeDemo();
  });
  window.addEventListener("popstate", () => {
    if (panel.open && !history.state?.sgDemo) finish();
    else if (!panel.open && Object.hasOwn(cases, history.state?.sgDemo)) start(history.state.sgDemo, true);
  });
  const initial = history.state?.sgDemo || params.get("demo");
  if (Object.hasOwn(cases, initial)) start(initial, true);
})();
