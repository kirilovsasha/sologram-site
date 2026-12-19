const find = (selector) => document.querySelector(selector);
const menu = find("#menu");
function toggleMenu(open) {
  find("#links").classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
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
  const controls = section.querySelector(".controls");
  let current = 0;
  function select(index) {
    current = (index + buttons.length) % buttons.length;
    buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(current === i));
      document.getElementById(button.getAttribute("aria-controls")).hidden = current !== i;
    });
    if (controls)
      controls.querySelector("span").textContent =
        buttons[current].textContent + " · " + (current + 1) + " / " + buttons.length;
  }
  section.querySelector(".choices").hidden = false;
  buttons.forEach((button, i) => {
    button.onclick = () => {
      select(i);
      window.sgGoal?.("view_example", { section:button.getAttribute("aria-controls") });
    };
  });
  if (controls) {
    controls.hidden = false;
    controls.firstElementChild.onclick = () => select(current - 1);
    controls.lastElementChild.onclick = () => select(current + 1);
    let touch;
    const gallery = section.querySelector(".gallery");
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
      if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) select(current + (dx < 0 ? 1 : -1));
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
  if (!revealCase()) select(0);
}
switcher("#who");
switcher("#screens");

const dialog = find("dialog");
document.querySelectorAll(".phone").forEach((link) => {
  link.onclick = (event) => {
    if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const image = dialog.querySelector("img");
    image.src = link.href;
    image.alt = link.querySelector("img").alt;
    dialog.showModal();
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
  find(".bubble").dataset.step = frame;
}, 3000);

const bar = find(".sticky-cta");
const actions = Array.from(document.querySelectorAll("main .cta, #price, #faq-search, #who .choices, #screens .choices, .phone, .controls"));
function syncBar() {
  bar.hidden =
    actions[0].getBoundingClientRect().bottom > 0 ||
    actions.some((action) => {
      const box = action.getBoundingClientRect();
      return box.height > 0 && box.bottom >= 0 && box.top < innerHeight;
    }) ||
    find("footer").getBoundingClientRect().top < innerHeight ||
    menu.getAttribute("aria-expanded") === "true";
}
const observer = new IntersectionObserver(syncBar);
[...actions, find("footer")].forEach((node) => observer.observe(node));
new MutationObserver(syncBar).observe(menu, { attributes: true });
syncBar();

// Keep the active section in sync when following links or scrolling back.
const sections = Array.from(document.querySelectorAll('nav a[href^="#"]'), link => ({
  link, section:find(link.hash),
}));
function markSection() {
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
