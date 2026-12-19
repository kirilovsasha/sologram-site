// A reference city, not a single time zone for the entire country.
(() => {
  const panel = document.getElementById("city-time");
  const format = timeZone => new Intl.DateTimeFormat("ru-RU", {
    timeZone, day:"numeric", month:"short", hour:"2-digit", minute:"2-digit", timeZoneName:"short",
  });
  const city = format(panel.dataset.zone);
  const local = format(undefined);
  function refresh() {
    const now = new Date();
    panel.querySelector(".city").textContent = city.format(now);
    panel.querySelector(".device").textContent = local.format(now);
  }
  refresh();
  panel.hidden = false;
  setInterval(refresh, 15000);
  document.addEventListener("visibilitychange", refresh);
})();
