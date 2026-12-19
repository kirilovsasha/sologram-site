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
      history.replaceState(null, "", "#" + active.getAttribute("aria-controls"));
    }
    if (selector === "#who") {
      const key = buttons[current].getAttribute("aria-controls").slice(5);
      find(".preview").dataset.demo = key;
      if (remember) rememberCase(key);
      preferences.hidden = savedCase() !== key;
      preferences.querySelector("span").textContent = "Ваш выбор · " + buttons[current].textContent;
    }
    if (controls)
      controls.querySelector("span").textContent =
        buttons[current].textContent + " · " + (current + 1) + " / " + buttons.length;
  }
  strip.hidden = false;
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
      select(0);
      buttons[0].focus({preventScroll:true});
    };
  }
  const saved = selector === "#who" ? buttons.findIndex(b => b.getAttribute("aria-controls") === "case-" + savedCase()) : -1;
  if (!revealCase()) select(Math.max(saved, 0));
}
switcher("#who");
switcher("#screens");

const dialog = find("#viewer");
const zoom = dialog.querySelector(".zoom");
function resizeImage(large) {
  zoom.setAttribute("aria-pressed", String(large));
  zoom.textContent = large ? "Уместить" : "Увеличить";
  dialog.classList.toggle("large", large);
  dialog.querySelector(".pan").scrollTo(0,0);
}
zoom.onclick = () => resizeImage(!dialog.classList.contains("large"));
dialog.querySelector("img").onclick = zoom.onclick;
document.querySelectorAll(".phone").forEach((link) => {
  link.onclick = (event) => {
    if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const image = dialog.querySelector("img");
    image.src = link.href;
    image.alt = link.querySelector("img").alt;
    dialog.showModal();
    resizeImage(false);
  };
});
dialog.onclick = (event) => {
  if (event.target === dialog) dialog.close();
};

const frames = [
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
  nextSample();
  frame = (frame + 1) % frames.length;
  const [title, description, icon] = frames[frame];
  find("#stage").textContent = title;
  find("#event").textContent = description;
  find(".bubble i").textContent = icon;
  const bubble = find(".bubble");
  bubble.dataset.step = frame;
  if (!motion.matches) bubble.animate([{opacity:.55,transform:"translateY(5px)"},{opacity:1,transform:"none"}],250);
}, 3000);

const backTop = find("#back-top");

// Keep the active section in sync when following links or scrolling back.
const sections = Array.from(document.querySelectorAll('nav a[href^="#"]'), link => ({
  link, section:find(link.hash),
}));
function markSection() {
  backTop.hidden = scrollY < 2 * innerHeight || menu.getAttribute("aria-expanded") === "true";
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
function searchFaq() {
  const words = normalize(query.value.trim()).split(/\s+/);
  let count = 0;
  for (const row of questions) {
    const text = normalize(row.textContent);
    row.hidden = !words.every(word => text.includes(word));
    if (!row.hidden) count++;
  }
  searchBox.querySelector("[role=status]").textContent = !query.value.trim() ? "" :
    count ? "Найдено вопросов — " + count : "Совпадений нет. Попробуйте другое слово или откройте руководство.";
}
query.oninput = searchFaq;
searchBox.hidden = false;
searchFaq();

const picker = find("#picker");
const suggestions = find("#suggestions");
const tasks = {
  s11:["Клиенты","Начните с карточки или импортируйте базу из CSV.","cakes"],
  "start-appointment":["Записи","Добавьте услугу с длительностью и задайте часы работы.","beauty"],
  "start-order":["Заказы","Внесите товар, цену и количество.","sales"],
  "guide-payment":["Оплаты","Сохраните сумму, которую уже получили. Остаток появится в заказе.","sales"],
  "start-rental":["Аренда","Добавьте объект, количество и тариф до первой брони.","rent"],
  "start-lessons":["Абонементы","Укажите число занятий и проверьте даты повторений.","lessons"],
  "start-quote":["Сметы","Разделите работу на позиции и отправьте PDF.","freelance"],
  "guide-expenses":["Расходы","Выберите категорию и внесите сумму для сводки.","custom"],
  s10:["Чеки","Укажите свой режим и включите напоминания, если они нужны.","custom"],
};
function recommend() {
  suggestions.replaceChildren();
  const selected = picker.querySelectorAll("input:checked");
  picker.querySelector("button").hidden = !selected.length;
  for (const {value} of selected) {
    const [label, text, key] = tasks[value];
    const row = document.createElement("p");
    const guide = document.createElement("a");
    guide.href = "guide.html#" + value;
    guide.textContent = label;
    const example = document.createElement("a");
    example.href = "#case-" + key;
    example.textContent = "Пример →";
    example.setAttribute("aria-label", "Пример для раздела «" + label + "»");
    row.append(guide, " · " + text + " ", example);
    suggestions.append(row);
  }
}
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
}
