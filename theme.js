(() => {
  const root = document.documentElement;
  const key = "sg_theme";
  function restore() {
    try { root.dataset.theme = localStorage.getItem(key) === "dark" ? "dark" : "light"; }
    catch { root.dataset.theme = "light"; }
  }
  restore();
  document.addEventListener("DOMContentLoaded", () => {
    const button = document.createElement("button");
    button.className = "theme-toggle";
    button.type = "button";
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z"/><g><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/></g></svg>';
    const label = () => {
      button.title = root.dataset.theme === "dark" ? "Включить светлую тему" : "Включить тёмную тему";
      button.setAttribute("aria-label", button.title);
    };
    button.onclick = () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem(key, root.dataset.theme); } catch { /* Session only. */ }
      label();
    };
    label();
    document.querySelector("header .brand, .site-bar .home").after(button);
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) { restore(); label(); }
    });
  });
})();
