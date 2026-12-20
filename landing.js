const find = (selector) => document.querySelector(selector);
const menu = find("#menu");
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
  find("#links").classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  markSection();
}
menu.onclick = () => toggleMenu(menu.getAttribute("aria-expanded") !== "true");
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", (event) => {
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
      personalize(remember || key === savedCase() || location.hash === "#case-" + key || country ? key : null);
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
      journey?.clearPreferences();
      if (location.hash.startsWith("#case-")) history.replaceState(null, "", "#who");
      select(0);
      buttons[0].focus({preventScroll:true});
    };
  }
  const initial = savedCase() || country?.primary;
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
    const under = document.elementsFromPoint(innerWidth - 35, innerHeight - 35);
    backTop.hidden = under.some(el => el.closest("button,a,summary,label,input,select,p,h2,h3,li,dt,dd,span,article"));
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
const normalize = text => text.toLowerCase().replaceAll("ё", "е");
// Route common questions to the shortest relevant answer, including outside the FAQ.
const topics = [
  [/отключ.*продлен|отмен.*подпис|отключ.*подпис|автопродлен|отпис|cancel/, "guide.html#guide-cancel-renewal", "Отключить продление · /cancel"],
  [/возврат|вернуть|refund|paysupport/, "guide.html#guide-stars-refund", "Возврат Stars · /paysupport"],
  [/возврат|вернуть.*деньг|refund/, "guide.html#guide-refund", "Как вернуть деньги клиенту"],
  [/стоимост|сколько стоит|цен[ауы]|тариф|подписк|price|карт[ауы]?$|пробн/, "#price", "Тарифы · 7 дней без карты, затем от 400 ★ за 30 дней"],
  [/звезд|stars?|старс|оплат.*подпис/, "stars.html", "Telegram Stars · покупка и оплата подписки"],
  [/самозапис|онлайн[ -]?запис|запис.*сам|booking/, "guide.html#s7", "Настроить онлайн-запись в боте", 2],
  [/эксел|эксэл|excel|csv|импорт|перен(?:ос|ес).*баз|загруз.*клиент/, "guide.html#guide-import", "Перенести базу из Excel через CSV", 4],
  [/сотрудник|команд|совместн|общий доступ|team/, "guide.html#guide-access", "Доступ к CRM есть только у владельца", 6],
  [/налог|чеки?$|нпд|tax/, "guide.html#s10", "Чеки и налоги · настроить напоминания", 8],
  [/аванс|предоплат|остаток|частичн|deposit/, "guide.html#guide-payment", "Учесть предоплату и остаток по заказу", 7],
  [/выгруз|экспорт|export/, "guide.html#s14", "Выгрузка и хранение данных", 4],
  [/премиум|premium|business/, "guide.html#s3", "Работа с обычным Telegram и Premium", 0],
  [/залог/, "guide.html#guide-deposits", "Залоги к возврату"],
  [/расход/, "guide.html#guide-expenses", "Добавить расходы к заказу"],
  [/абонемент/, "guide.html#start-lessons", "Занятия по абонементу"],
  [/смет/, "guide.html#start-quote", "Согласование сметы в Telegram"],
];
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
  const matches = topics.filter(([pattern]) => pattern.test(phrase));
  related.replaceChildren();
  let count = 0;
  for (const [index,row] of questions.entries()) {
    row.querySelectorAll("mark").forEach(mark => mark.replaceWith(mark.textContent));
    row.normalize();
    const text = normalize(row.textContent);
    row.hidden = !words.every(word => text.includes(word)) && !matches.some(item => item[3] === index);
    if (!row.hidden) {
      count++;
      if (phrase) highlight(row, words.filter(word => word.length > 2));
    }
  }
  for (const [,url,label] of matches) {
    const link = document.createElement("a");
    link.href = url;
    link.textContent = label + " →";
    highlight(link, words.filter(word => word.length > 2));
    related.append(link);
  }
  const total = count + matches.length;
  searchBox.querySelector("[role=status]").textContent = !phrase ? "" :
    total ? "Результатов — " + total : "Попробуйте другой запрос";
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
  s10:["Чеки","После оплаты оформите чек в своём налоговом сервисе. Отметьте его в CRM, чтобы убрать напоминание."],
};
function recommend() {
  suggestions.replaceChildren();
  const selected = picker.querySelectorAll("input:checked");
  picker.querySelector("button").hidden = !selected.length;
  for (const {value} of selected) {
    const [label, text] = tasks[value];
    const row = document.createElement("p");
    const guide = document.createElement("a");
    guide.href = "guide.html#" + value;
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
const selectScreen = switcher("#screens");
const selectBusiness = switcher("#who");
window.addEventListener("sg-demo", event => {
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
  document.querySelectorAll("main section:not(.hero) h2, main .phone img[loading=lazy]").forEach(node => appear.observe(node));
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
