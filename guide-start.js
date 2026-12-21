(() => {
  try {
    const saved = sessionStorage.getItem("sg_lookup");
    sessionStorage.removeItem("sg_lookup");
    if (location.hash === "#lookup" && saved) {
      const {text, at} = JSON.parse(saved);
      const input = document.getElementById("query");
      if (typeof text === "string" && Date.now() - at < 60000) {
        input.value = text.slice(0, input.maxLength);
        input.dispatchEvent(new Event("input"));
      }
    }
  } catch { /* Optional, including in private browsing. */ }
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
