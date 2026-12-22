const find = (selector) => document.querySelector(selector);
const menu = find("#menu");
const navigation = find("#links");
const preferences = find("#case-selection");
function savedCase() {
  try { return localStorage.getItem("sg_case"); } catch { return null; }
}
function rememberCase(key) {
  try {
    if (key) localStorage.setItem("sg_case", key);
    else localStorage.removeItem("sg_case");
  } catch { /* The selection still works in memory. */ }
}
function toggleMenu(open) {
  navigation.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  markSection();
}
menu.onclick = () => toggleMenu(menu.getAttribute("aria-expanded") !== "true");
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("focusin", event => {
  if (navigation.classList.contains("open") && event.target !== menu && !navigation.contains(event.target))
    toggleMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Tab" && navigation.classList.contains("open")) {
    if (event.target === menu && !event.shiftKey) {
      event.preventDefault();
      navigation.querySelector("a").focus();
    } else if (event.target === navigation.firstElementChild && event.shiftKey) {
      event.preventDefault();
      toggleMenu(false);
      menu.focus();
    } else if (event.target === navigation.lastElementChild && !event.shiftKey) {
      toggleMenu(false);
      menu.focus();
    } else if (event.target === menu && event.shiftKey) toggleMenu(false);
  }
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    toggleMenu(false);
    menu.focus();
  }
});
find("#cookies").onclick = () => window.sgCookieSettings?.();

function switcher(selector) {
  const section = find(selector);
  const buttons = Array.from(section.querySelectorAll(".choices button"));
  const strip = section.querySelector(".choices");
  const controls = section.querySelector(".controls");
  let current = 0;
  function select(index, remember = false) {
    current = (index + buttons.length) % buttons.length;
    buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(current === i));
      document.getElementById(button.getAttribute("aria-controls")).hidden = current !== i;
    });
    const active = buttons[current];
    if (strip.scrollWidth > strip.clientWidth) {
      const row = strip.getBoundingClientRect();
      const bounds = active.getBoundingClientRect();
      if (bounds.left < row.left || bounds.right > row.right)
        strip.scrollLeft += bounds.left - row.left - (row.width - bounds.width) / 2;
    }
    if (buttons.some(button => "#" + button.getAttribute("aria-controls") === location.hash) &&
        location.hash !== "#" + active.getAttribute("aria-controls")) {
      history.replaceState(history.state, "", "#" + active.getAttribute("aria-controls"));
    }
    if (selector === "#who") {
      const key = buttons[current].getAttribute("aria-controls").slice(5);
      if (remember) {
        rememberCase(key);
        journey?.select(key);
      }
      personalize(remember || key === savedCase() || key === linkedCase || location.hash === "#case-" + key || country ? key : null);
    }
    if (controls)
      controls.querySelector("span").textContent =
        buttons[current].textContent + " · " + (current + 1) + " / " + buttons.length;
  }
  strip.hidden = false;
  function fade() {
    strip.classList.toggle("more-right", strip.scrollWidth - strip.clientWidth - strip.scrollLeft > 3);
    strip.classList.toggle("more-left", strip.scrollLeft > 3);
  }
  strip.addEventListener("scroll",fade,{passive:true});
  window.addEventListener("resize",fade);
  requestAnimationFrame(fade);
  buttons.forEach((button, i) => {
    button.onclick = () => {
      select(i, true);
      window.sgGoal?.("view_example", { section:button.getAttribute("aria-controls") });
    };
  });
  if (controls) {
    controls.hidden = false;
    controls.firstElementChild.onclick = () => select(current - 1);
    controls.lastElementChild.onclick = () => select(current + 1);
  }
  {
    let touch;
    const gallery = section.querySelector(".gallery, #day");
    gallery.addEventListener(
      "touchstart",
      (e) => {
        touch = e.touches.length === 1 ? e.touches[0] : null;
      },
      { passive: true },
    );
    gallery.addEventListener("touchend", (e) => {
      if (!touch) return;
      const dx = e.changedTouches[0].clientX - touch.clientX;
      const dy = e.changedTouches[0].clientY - touch.clientY;
      if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) select(current + (dx < 0 ? 1 : -1), true);
      touch = null;
    });
  }
  function revealCase() {
    const index = buttons.findIndex(button => "#" + button.getAttribute("aria-controls") === location.hash);
    if (index < 0) return false;
    select(index);
    document.getElementById(location.hash.slice(1)).scrollIntoView();
    return true;
  }
  window.addEventListener("hashchange", revealCase);
  if (selector === "#who") {
    preferences.querySelector("button").onclick = () => {
      rememberCase(null);
      country = null;
      linkedCase = null;
      journey?.clearPreferences();
      if (location.hash.startsWith("#case-")) history.replaceState(null, "", "#who");
      select(0);
      buttons[0].focus({preventScroll:true});
    };
  }
  const initial = (Object.hasOwn(profiles, linkedCase) && linkedCase) || savedCase() || country?.primary;
  const saved = selector === "#who" ? buttons.findIndex(b => b.getAttribute("aria-controls") === "case-" + initial) : -1;
  if (!revealCase()) select(Math.max(saved, 0));
  const prefix = selector === "#who" ? "case-" : "slide-";
  return key => select(buttons.findIndex(b => b.getAttribute("aria-controls") === prefix + key));
}
let frames;
const defaultFrames = [
  ["Новое сообщение", "Можно записаться на пятницу?", "А"],
  ["Заявка в CRM", "Анна ждёт ответа", "А"],
  ["Время выбрано", "Пятница · 15:00", "◷"],
  ["Запись подтверждена", "Клиент получил сообщение", "✓"],
  ["Оплата отмечена", "Визит завершён", "✓"],
];
// Independent examples for different businesses, not exchange rates.
const samples = [
  ["570 Br", "Студия красоты"],
  ["18 500 ₽", "Мастерская"],
  ["96 000 ₸", "Прокат техники"],
  ["2 450 000 сум", "Магазин"],
  ["15 800 сом", "Фотостудия"],
  ["1 850 сомони", "Ремонт техники"],
  ["76 000 ֏", "Кондитерская"],
  ["325 ₼", "Языковая школа"],
  ["3 450 лей", "Ателье"],
  ["540 ₾", "Аренда жилья"],
];
let sampleTick = 0;
const sample = find(".sample");
function nextSample() {
  sampleTick = (sampleTick + 1) % (samples.length * 2);
  if (sampleTick % 2) return;
  const [amount, business] = samples[sampleTick / 2];
  find("#receipts").textContent = amount;
  sample.querySelector("small").textContent = "Пример · " + business;
  if (!motion.matches) {
    sample.animate([{ opacity: 0.3, transform: "translateY(3px)" }, { opacity: 1, transform: "none" }], 320);
  }
}
const play = find("#play");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let paused = motion.matches;
let frame = 0;
function playback() {
  find(".hero").classList.toggle("playing", !paused);
  play.textContent = paused ? "▷ Смотреть пример" : "Ⅱ Пауза";
  play.setAttribute("aria-label", paused ? "Запустить демонстрацию" : "Приостановить демонстрацию");
}
play.hidden = false;
play.onclick = () => {
  paused = !paused;
  playback();
};
motion.addEventListener("change", () => {
  paused = motion.matches;
  playback();
});
playback();
setInterval(() => {
  if (paused || document.querySelector("dialog[open]") || document.hidden || find(".hero").getBoundingClientRect().bottom < 0) return;
  if (!selectedCase) nextSample();
  frame = (frame + 1) % frames.length;
  renderFrame();
}, 3000);
function renderFrame() {
  const [title, description, icon] = frames[frame];
  find("#stage").textContent = title;
  find("#event").textContent = description;
  find(".bubble i").textContent = icon;
  const bubble = find(".bubble");
  bubble.dataset.step = frame;
  if (!motion.matches) bubble.animate([{opacity:.55,transform:"translateY(5px)"},{opacity:1,transform:"none"}],250);
}

let lastScroll = 0;
const backTop = find("#back-top");

// Keep the active section in sync when following links or scrolling back.
const sections = Array.from(document.querySelectorAll('nav a[href^="#"]'), link => ({
  link, section:find(link.hash),
}));
function markSection() {
  if (scrollY < 2 * innerHeight || menu.getAttribute("aria-expanded") === "true" || scrollY > lastScroll) backTop.hidden = true;
  else if (scrollY < lastScroll) {
    backTop.hidden = true;
    const x = innerWidth - 35, y = innerHeight - 35;
    backTop.hidden = [-20,0,20].some(dx => [-20,0,20].some(dy =>
      document.elementFromPoint(x+dx,y+dy)?.closest("button,a,summary,label,input,select,p,h2,h3,li,dt,dd,span,article,details,table")));
  }
  lastScroll = scrollY;
  const edge = find("header").offsetHeight + 40;
  for (const {link, section} of sections) {
    const rect = section.getBoundingClientRect();
    if (rect.top <= edge && rect.bottom > edge) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", markSection, {passive:true});
window.addEventListener("resize", markSection);
markSection();

const searchBox = find("#faq-search");
const query = find("#faq-query");
const questions = Array.from(document.querySelectorAll("#faq details"));
// Keep all highlighted fragments in one flex item beside the disclosure icon.
for (const row of questions) {
  const title = row.querySelector("summary");
  const label = document.createElement("span");
  label.append(...title.childNodes);
  title.append(label);
}
const normalize = text => text.toLowerCase().replaceAll("ё", "е");
function answers(phrase) {
  if (/рассроч|по частям/.test(phrase)) return [["guide.html#guide-advance","Как учесть несколько платежей по заказу"]];
  if (/зарплат/.test(phrase)) return [["guide.html#guide-access","Кто может работать в CRM · доступ только для владельца"]];
  const links = findGuideTopics(phrase).map(([,id,label]) => ["guide.html#" + id, label]);
  if (links.some(([url]) => url.endsWith("#s2"))) {
    links.push(["stars.html", "Как оплатить подписку и проверить списание"]);
    if (/цен|сколько|тариф|карт|стоим|пробн|price/.test(phrase))
      links.unshift(["#price","Тарифы · 7 дней без карты, затем от 400 ★ за 30 дней"]);
  }
  return links;
}
const related = document.createElement("div");
related.className = "faq-links";
questions[0].before(related);
function highlight(row, words) {
  const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const text = normalize(node.data);
    const word = words.find(part => text.includes(part));
    if (!word) continue;
    const match = node.splitText(text.indexOf(word));
    match.splitText(word.length);
    const mark = document.createElement("mark");
    match.before(mark);
    mark.append(match);
  }
}
function searchFaq() {
  const phrase = normalize(query.value.trim()).replace(/[?!.]+$/, "");
  const words = phrase.split(/\s+/).filter(Boolean);
  const matches = answers(phrase);
  related.replaceChildren();
  let count = 0;
  for (const row of questions) {
    row.querySelectorAll("mark").forEach(mark => mark.replaceWith(mark.textContent));
    row.normalize();
    const text = normalize(row.textContent);
    row.hidden = !words.every(word => text.includes(word));
    if (!row.hidden) {
      count++;
      if (phrase) highlight(row, words.filter(word => word.length > 2));
    }
  }
  for (const [url,label] of matches) {
    const link = document.createElement("a");
    link.href = url;
    link.textContent = label + " →";
    highlight(link, words.filter(word => word.length > 2));
    related.append(link);
  }
  const total = count + matches.length;
  searchBox.querySelector("[role=status]").textContent = !phrase ? "" :
    total ? "Результатов — " + total : "Попробуйте другой запрос";
  if (!total) {
    const more = document.createElement("a");
    more.href = "guide.html#lookup";
    more.textContent = "Поискать в руководстве →";
    more.onclick = event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      try {
        sessionStorage.setItem("sg_lookup", JSON.stringify({text:query.value.trim(), at:Date.now()}));
      } catch { /* The guide also works with storage disabled. */ }
    };
    related.append(more);
  }
  if (!total) for (const term of ["Цена","Импорт","Самозапись"]) {
    const retry = document.createElement("button");
    retry.textContent = term;
    retry.onclick = () => { query.value = term; searchFaq(); query.focus(); };
    related.append(retry);
  }
}
query.oninput = searchFaq;
searchBox.hidden = false;
searchFaq();

const picker = find("#picker");
const suggestions = find("#suggestions");
const tasks = {
  s11:["Клиенты","Откройте карточку Анны. Перед повторным заказом проверьте прошлые покупки и заметки."],
  "start-appointment":["Записи","Между визитами свободно 50 минут. Выберите услугу на 45 минут и подтвердите время клиенту."],
  "start-order":["Заказы","Внесите два набора керамики и согласуйте время самовывоза. После передачи отметьте выдачу."],
  "guide-payment":["Предоплата","Из 100 получено 40. Отметьте только 40, при выдаче останется получить 60."],
  "start-rental":["Аренда","При выдаче запишите залог отдельно от аренды. После возврата комплекта отметьте возврат залога."],
  "start-lessons":["Абонементы","После третьего занятия из четырёх останется одно. До следующей встречи предложите продление."],
  "start-quote":["Сметы","Отправьте PDF. Клиент просит правки — обновите позиции и отправьте новую версию на согласование."],
  "guide-expenses":["Расходы","Получили 100, на материалы ушло 30. Добавьте расход к заказу, чтобы увидеть разницу в 70."],
  "guide-notifications":["Напоминания","Проверьте уведомления о визите и время отправки."],
  s10:["Чеки","После оплаты оформите чек в своём налоговом сервисе. Отметьте его в CRM, чтобы убрать напоминание."],
};
function recommend() {
  suggestions.replaceChildren();
  const selected = picker.querySelectorAll("input:checked");
  picker.querySelector("button").hidden = !selected.length;
  const legend = picker.querySelector("legend");
  legend.textContent = "Отметьте свои задачи";
  if (selected.length) {
    const jump = document.createElement("a");
    jump.href = "#suggestions";
    jump.textContent = "Выбрано " + selected.length + " · К шагам ↓";
    jump.onclick = event => {
      event.preventDefault();
      suggestions.scrollIntoView({block:"start"});
      suggestions.querySelector("a")?.focus({preventScroll:true});
    };
    legend.replaceChildren(jump);
  }
  const steps = {
    s11:"Добавьте клиента или перенесите базу",
    "start-appointment":"Добавьте услугу и настройте расписание",
    "start-order":"Добавьте товары и укажите цены",
    "start-rental":"Добавьте объекты и задайте тарифы",
    "start-lessons":"Укажите число занятий и срок абонемента",
    "start-quote":"Согласуйте смету с клиентом",
    "guide-payment":"Проверьте поступление и отметьте предоплату",
    "guide-expenses":"Запишите расходы по заказу",
    s10:"Настройте напоминания о чеках",
    "guide-notifications":"Проверьте уведомления о визитах",
  };
  if (selected.length > 1) {
    let order = 0;
    const values = new Set(Array.from(selected, box => box.value));
    for (const [id,label] of Object.entries(steps)) {
      if (!values.has(id)) continue;
      const row = document.createElement("p");
      const link = document.createElement("a");
      const booking = values.has("start-appointment") && id === "guide-payment";
      const both = booking && values.has("start-order");
      const anchor = booking ? "guide-booking-advance" : id === "guide-payment" ? "guide-advance" : id;
      link.href = "guide.html#" + anchor;
      link.textContent = (both ? "Условия записи" : booking ? "Задайте условия предоплаты для записи" : label) + " →";
      row.append(++order + ". ", link);
      if (both) {
        const orderPayment = document.createElement("a");
        orderPayment.href = "guide.html#guide-advance";
        orderPayment.textContent = "Оплата заказа →";
        row.append(" · ", orderPayment);
      }
      suggestions.append(row);
    }
    return;
  }
  for (const {value} of selected) {
    const [label, text] = tasks[value];
    const row = document.createElement("p");
    const guide = document.createElement("a");
    guide.href = "guide.html#" + (value === "guide-payment" ? "guide-advance" : value);
    guide.textContent = label + " →";
    row.append(guide, " ", text);
    suggestions.append(row);
  }
}

const journey = window.sgJourney;
let country = journey?.country;
const profiles = {
  beauty:["calendar","Есть время на стрижку?","Пятница · 10:00","Визит завершён","start-appointment"],
  lessons:["visits","Есть место на акварель?","Группа · 14:00","Ученик пришёл","start-lessons"],
  repair:["order","Камера не включается","Смета согласована","Ремонт оплачен","start-quote"],
  sales:["order","Отложите два набора","Самовывоз · 16:00","Заказ оплачен","start-order"],
  rent:["rental","Нужны камеры и штатив","Бронь · 18:00–20:00","Прокат оплачен","start-rental"],
  freelance:["order","Нужна смета на логотип","Смета отправлена","Проект оплачен","start-quote"],
  photo:["visits","Когда можно на съёмку?","Пятница · 10:00","Съёмка завершена","start-appointment"],
  cakes:["customer","Можно торт к субботе?","Выдача · суббота","Заказ оплачен","start-order"],
  consulting:["chat","Когда можно созвониться?","Пятница · 10:00","Встреча проведена","start-appointment"],
  custom:["home","Можно заказать шторы?","Заказ оформлен","Заказ оплачен","s11"],
};
const original = new Map(["sales","freelance"].map(key => {
  const node = find("#case-" + key + " p");
  return [node,node.textContent];
}));
const options = Array.from(picker.querySelectorAll("label"));
let selectedCase;
function personalize(key) {
  selectedCase = key;
  conversation(key || "beauty");
  const [slide, message, action, result, task] = profiles[key || "beauty"];
  const active = find("#case-" + (key || "beauty"));
  const label = active.querySelector(".eyebrow").textContent;
  preferences.hidden = !key && !country;
  preferences.querySelector("span").textContent = [country?.name,label].filter(Boolean).join(" · ");
  if (!location.hash.startsWith("#slide-")) selectScreen(key ? slide : "home");
  for (const option of options) picker.querySelector("fieldset").append(option);
  if (key) picker.querySelector("legend").after(picker.querySelector('[value="' + task + '"]').parentElement);
  const first = find("#first-guide");
  first.href = key ? active.querySelector("[data-demo]").getAttribute("href") : "guide.html#s1";
  first.textContent = key ? "Первые шаги · " + label + " →" : "Быстрый старт →";
  find(".preview").dataset.demo = location.hash === "#case-" + key ? key : journey?.preferred() || key || "beauty";
  if (key && journey) {
    const data = journey.example(key);
    frames = [ ["Новое сообщение",message,"А"], defaultFrames[1], ["В работе",action,"◷"],
      ["Оплата отмечена",result,"✓"] ];
    find("#receipts").textContent = data.amount;
    sample.querySelector("small").textContent = "Пример · " + label;
  } else {
    frames = defaultFrames;
    find("#receipts").textContent = samples[0][0];
    sample.querySelector("small").textContent = "Пример · " + samples[0][1];
  }
  for (const [node, text] of original) node.textContent = text;
  if (country) {
    const sale = journey.example("sales");
    find("#case-sales p").textContent = "Два набора керамики стоят " + sale.amount + ". Отметьте предоплату и проверьте остаток при выдаче.";
    find("#case-freelance p").textContent = "Смета на логотип за " + journey.example("freelance").amount + ". Под PDF клиент сможет согласовать сумму или запросить изменения.";
  }
  sampleTick = frame = 0;
  renderFrame();
}
let linkedCase = new URLSearchParams(location.search).get("business");
if (Object.hasOwn(profiles, linkedCase)) {
  rememberCase(linkedCase);
  journey?.select(linkedCase);
  const url = new URL(location.href);
  url.searchParams.delete("business");
  history.replaceState(history.state, "", url);
}
const selectScreen = switcher("#screens");
const selectBusiness = switcher("#who");
window.addEventListener("sg-demo", event => {
  linkedCase = event.detail;
  rememberCase(event.detail);
  selectBusiness(event.detail);
});

function expandPicker() {
  if (location.hash === "#picker") {
    picker.open = true;
    picker.scrollIntoView();
  }
}
picker.hidden = false;
picker.onchange = recommend;
picker.querySelector("button").onclick = () => {
  picker.querySelectorAll("input").forEach(box => { box.checked = false; });
  recommend();
  picker.querySelector("input").focus();
};
recommend();
expandPicker();
window.addEventListener("hashchange", expandPicker);

if (!motion.matches && "IntersectionObserver" in window) {
  const appear = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      if (!motion.matches) target.animate([{opacity:.7,transform:"translateY(7px)"},{opacity:1,transform:"none"}],280);
      appear.unobserve(target);
    }
  });
  document.querySelectorAll("main section:not(.hero) h2").forEach(node => appear.observe(node));
  document.querySelectorAll("main img[loading=lazy]").forEach(img => {
    img.addEventListener("load", () => {
      if (!motion.matches) img.animate([{opacity:.55},{opacity:1}],220);
    });
  });
}

const startModes = find("#start-modes");
startModes.hidden = false;
for (const button of startModes.querySelectorAll("button")) {
  button.onclick = () => {
    for (const mode of startModes.querySelectorAll("button")) {
      mode.setAttribute("aria-pressed", String(mode === button));
      document.getElementById(mode.getAttribute("aria-controls")).hidden = mode !== button;
    }
  };
}
startModes.querySelector("button").click();

// Keep transient choices with this history entry, outside links and analytics.
function snapshot() {
  const ui = {
    query:query.value, picker:picker.open,
    tasks:Array.from(picker.querySelectorAll("input:checked"), box => box.value),
    mode:startModes.querySelector("[aria-pressed=true]").getAttribute("aria-controls"),
    expanded:questions.map(row => row.open),
  };
  history.replaceState({...history.state, ui}, "");
}
function restore() {
  const ui = history.state?.ui;
  if (!ui) return;
  query.value = ui.query;
  searchFaq();
  questions.forEach((row,i) => { row.open = ui.expanded[i]; });
  picker.open = ui.picker;
  picker.querySelectorAll("input").forEach(box => { box.checked = ui.tasks.includes(box.value); });
  recommend();
  startModes.querySelector('[aria-controls="' + ui.mode + '"]').onclick();
}
document.addEventListener("click", event => {
  if (event.target.closest('a[href]') && !event.target.closest("dialog")) snapshot();
},true);
window.addEventListener("pagehide", snapshot);
window.addEventListener("pageshow", () => {
  restore();
  // Browsers may restore form fields after pageshow.
  setTimeout(restore,0);
});
window.addEventListener("popstate", () => {
  if (!document.querySelector("dialog[open]")) restore();
});

const allCases = find("#all-cases");
const chooser = document.createElement("dialog");
if (chooser.showModal) {
  chooser.id = "directions";
  chooser.setAttribute("aria-label","Все направления");
  chooser.innerHTML = '<form method="dialog"><strong>Все направления</strong><button aria-label="Закрыть">×</button></form><div></div>';
  for (const original of document.querySelectorAll("#who .choices button")) {
    const button = original.cloneNode(true);
    button.removeAttribute("aria-controls");
    button.onclick = () => {
      chooser.close();
      original.click();
      original.focus({preventScroll:true});
    };
    chooser.querySelector("div").append(button);
  }
  document.body.append(chooser);
  allCases.hidden = false;
  allCases.onclick = () => {
    Array.from(chooser.querySelectorAll("div button")).forEach((button,i) =>
      button.setAttribute("aria-pressed",document.querySelectorAll("#who .choices button")[i].getAttribute("aria-pressed")));
    chooser.showModal();
  };
  chooser.onclick = event => { if (event.target === chooser) chooser.close(); };
}

function conversation(key) {
  const chats = {
    beauty:["Студия «Лето»","Можно на стрижку в пятницу?","Есть время в 15:00 и 16:30.","В 15:00, спасибо!","Записали на пятницу, 15:00."],
    lessons:["Акварель","Можно в группу на 14:00?","Осталось одно место.","Запишите меня.","Готово, до встречи на занятии!"],
    repair:["Мастерская","Что с камерой?","Нужна замена разъёма. Отправляю смету.","Согласовано.","Сообщу, когда можно забрать."],
    sales:["Керамика","Отложите два набора.","Оба в наличии. Самовывоз?","Да, заберу к 16:00.","Заказ готов к выдаче."],
    rent:["Прокат","Две камеры и штатив на вечер?","Свободны с 18 до 20. Залог отдельно.","Беру комплект.","Бронь подтверждена. Вернуть до 20:00."],
    freelance:["Дизайн","Сколько стоит логотип?","Отправляю смету в PDF.","Добавим визитки?","Да, пришлю новую версию."],
    photo:["Фотостудия","Можно семейную съёмку?","Свободна пятница в 10:00.","А когда будут фото?","Через неделю пришлю ссылку."],
    cakes:["Кондитерская","Торт к субботе на 2 кг?","Да. Какую начинку хотите?","Шоколад. Заберу в 17.","Заказ принят, до субботы!"],
    consulting:["Консультации","Обсудим проект онлайн?","В пятницу, 10:00 по вашему времени?","Подходит!","Встреча подтверждена. Пришлю ссылку."],
    custom:["Ателье","Можно заказать шторы?","Да. Пришлите размеры окна.","Ширина 2 м, высота 2,5 м.","Спасибо! Подготовлю расчёт."],
  };
  const [title,...lines] = chats[key];
  find(".example strong").textContent = title;
  find(".example strong").dataset.initial = title[0];
  document.querySelectorAll(".example p").forEach((node,i) => { node.textContent = lines[i]; });
  const image = find(".pair .phone");
  const source = find("#case-" + key + " .phone");
  image.href = key === "beauty" ? "img/app/chat.jpg" : source.getAttribute("href");
  image.querySelector("img").src = image.getAttribute("href").replace(".jpg",".webp");
  const alt = key === "beauty" ? "Переписка с клиентом" : source.querySelector("img").alt;
  image.querySelector("img").alt = alt;
  image.setAttribute("aria-label","Увеличить · " + alt);
}
