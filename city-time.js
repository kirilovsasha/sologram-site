// The form is local to this page. Work with integer hundredths, including on paste.
(() => {
  const box = document.querySelector(".calculator");
  const [total, paid] = box.querySelectorAll("input");
  function minor(input) {
    const value = input.value.trim().replace(/[\s\u00a0]/g, "");
    if (!/^\d{1,12}([,.]\d{1,2})?$/.test(value)) return null;
    const [whole, fraction = ""] = value.split(/[,.]/);
    return BigInt(whole + fraction.padEnd(2, "0"));
  }
  function calculate() {
    const a = minor(total);
    const b = minor(paid);
    const result = box.querySelector("output");
    if (a === null || b === null || a === 0n) {
      result.textContent = "Введите стоимость больше нуля и предоплату от нуля. После запятой допустимы две цифры.";
    } else if (b > a) {
      result.textContent = "Предоплата больше суммы заказа. Проверьте обе суммы.";
    } else {
      const remaining = a - b;
      const units = (remaining / 100n).toLocaleString("ru-RU");
      const cents = remaining % 100n;
      const amount = units + (cents ? "," + String(cents).padStart(2, "0") : "");
      result.textContent = remaining ? "Осталось получить " + amount + " " + box.dataset.unit : "Оплачено полностью";
    }
  }
  box.addEventListener("input", calculate);
  calculate();
  box.hidden = false;

  const panel = document.getElementById("city-time");
  const place = document.getElementById("place");
  const format = timeZone => new Intl.DateTimeFormat("ru-RU", {
    timeZone, day:"numeric", month:"short", hour:"2-digit", minute:"2-digit", timeZoneName:"short",
  });
  const local = format(undefined);
  let city;
  function refresh() {
    const now = new Date();
    panel.querySelector(".city").textContent = city.format(now);
    panel.querySelector(".device").textContent = local.format(now);
  }
  function selectCity() {
    city = format(place?.value || panel.dataset.zone);
    if (place) document.getElementById("city-name").textContent = place.selectedOptions[0].textContent;
    refresh();
  }
  place?.addEventListener("change", selectCity);
  selectCity();
  panel.hidden = false;
  setInterval(refresh, 15000);
  document.addEventListener("visibilitychange", refresh);
})();
