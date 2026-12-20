(() => {
  // A result inside a long table should not require scrolling past the other rows.
  document.getElementById("matches").addEventListener("click", event => {
    const link = event.target.closest("a");
    const back = document.querySelector(".guide-back");
    const row = link && document.getElementById(link.hash.slice(1));
    if (back && row?.matches("tr")) row.lastElementChild.append(back);
  });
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
