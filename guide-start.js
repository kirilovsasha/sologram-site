(() => {
  let key;
  try { key = localStorage.getItem("sg_case"); } catch { return; }
  const start = document.querySelector(".guide-start");
  const item = Array.from(start.querySelectorAll("li")).find(row => row.dataset.case === key);
  if (!item) return;
  const link = item.querySelector("a");
  start.querySelector("ul").prepend(item);
  start.querySelector("summary").textContent = "Первые шаги · " + link.textContent;
  const shortcuts = document.querySelector(".shortcuts");
  const existing = Array.from(shortcuts.querySelectorAll("a")).find(a => a.hash === link.hash);
  if (existing) shortcuts.prepend(existing);
})();
