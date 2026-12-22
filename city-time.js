// Work in integer hundredths. The calculator and date stay on this page.
(() => {
  const box = document.querySelector(".calculator");
  const [total, paid] = box.querySelectorAll("input");
  const {unit, currency} = box.dataset;
  const output = box.querySelector("output");
  const copy = box.querySelector(".copy-sum");
  function minor(input) {
    let value = input.value.trim().replace(/[\s\u00a0]/g, "");
    for (const token of [currency, unit]) {
      if (value.toUpperCase().endsWith(token.toUpperCase())) {
        value = value.slice(0,-token.length);
        break;
      }
    }
    if (!/^\d{1,12}([,.]\d{1,2})?$/.test(value)) return null;
    const [whole, fraction = ""] = value.split(/[,.]/);
    return BigInt(whole + fraction.padEnd(2, "0"));
  }
  function money(amount) {
    const units = (amount / 100n).toLocaleString("ru-RU");
    const cents = amount % 100n;
    return units + (cents ? "," + String(cents).padStart(2, "0") : "") + "\u00a0" + unit;
  }
  function explain(input, message) {
    const error = document.getElementById(input.getAttribute("aria-describedby"));
    error.hidden = !message;
    error.textContent = message;
    input.setAttribute("aria-invalid", String(Boolean(message)));
  }
  function calculate() {
    const a = minor(total);
    const b = minor(paid);
    const valid = a !== null && b !== null && a > 0n && b <= a;
    copy.textContent = "Скопировать расчёт";
    copy.disabled = box.querySelector(".use-sum").disabled = !valid;
    explain(total, a === null ? "Введите сумму в " + currency + ", до двух цифр после запятой." :
      a === 0n ? "Сумма заказа должна быть больше нуля." : "");
    explain(paid, !paid.value.trim() ? "Введите сумму или выберите «Без предоплаты»." :
      b === null ? "Укажите предоплату от нуля, до двух цифр после запятой." :
      a !== null && a > 0n && b > a ? "Предоплата больше суммы заказа." : "");
    output.hidden = !valid;
    output.textContent = "";
    if (!valid) return;
    output.textContent = a === b ? "Оплачено полностью" : "Осталось получить " + money(a-b);
    return {total:a, paid:b, money};
  }
  box.querySelector(".no-advance").onclick = () => {
    paid.value = "0";
    calculate();
  };
  box.setExample = (key, name, amount, advance) => {
    const card = box.closest(".card");
    const title = card.querySelector(".currency-title h2");
    title.textContent = name + " · " + document.getElementById("city-name").textContent;
    const amounts = [amount, advance, amount - advance];
    card.querySelectorAll("dl dd").forEach((dd, i) => { dd.textContent = money(BigInt(amounts[i]) * 100n); });
    total.defaultValue = String(amount);
    paid.defaultValue = String(advance);
    card.querySelector("a").href = "for-" + key + ".html?country=" + box.dataset.code;
    calculate();
  };
  box.readAmounts = calculate;
  box.restoreAmounts = (amount, advance) => {
    total.value = money(BigInt(amount));
    paid.value = money(BigInt(advance));
    box.open = true;
    return calculate();
  };
  box.addEventListener("input", calculate);
  box.querySelector(".reset-sum").onclick = () => {
    total.value = total.defaultValue;
    paid.value = paid.defaultValue;
    calculate();
    box.open = false;
    box.querySelector("summary").focus({preventScroll:true});
  };
  copy.onclick = async () => {
    const values = calculate();
    if (!values) return;
    const text = ["Стоимость " + money(values.total), "Предоплата " + money(values.paid), output.textContent].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = "Скопировано";
    } catch { window.prompt("Скопируйте расчёт", text); }
  };
  calculate();
  box.hidden = false;

  const panel = document.getElementById("city-time");
  const place = document.getElementById("place");
  const meeting = panel.querySelector(".meeting");
  const field = meeting.querySelector("input");
  const result = meeting.querySelector("output");
  const format = timeZone => new Intl.DateTimeFormat("ru-RU", {
    timeZone, day:"numeric", month:"short", year:"numeric", hour:"2-digit", minute:"2-digit", timeZoneName:"short",
  });
  // IANA tzdb NEWS: Moldova has used EU transitions since 2022.
  // Some browser builds still switch at 00:00 UTC instead of 01:00 UTC.
  function effectiveZone(zone, year) {
    if (zone !== "Europe/Chisinau" || year < 2022) return zone;
    const probe = new Intl.DateTimeFormat("en-GB",{timeZone:zone,hour:"2-digit",hourCycle:"h23"});
    return probe.format(Date.UTC(2026,2,29,0,30)) === "03" ? "Europe/Athens" : zone;
  }
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const local = format(effectiveZone(deviceZone, new Date().getFullYear()));
  const makeClock = zone => new Intl.DateTimeFormat("en-GB", {timeZone:zone, year:"numeric",month:"numeric",
    day:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const localClock = makeClock(effectiveZone(deviceZone, new Date().getFullYear()));
  let city, cityClock, zone;
  function refresh() {
    const now = new Date();
    panel.querySelector(".city").textContent = city.format(now);
    const same = wallTime(now, cityClock) === wallTime(now, localClock);
    panel.querySelector(".device").textContent = same ? "У вас то же время" : local.format(now);
  }
  function wallTime(ms, formatter) {
    const parts = Object.fromEntries(formatter.formatToParts(ms).map(part => [part.type,part.value]));
    return Date.UTC(+parts.year,+parts.month-1,+parts.day,+parts.hour,+parts.minute);
  }
  function compare() {
    result.textContent = "";
    if (!field.value || !field.validity.valid) {
      if (field.value) result.textContent = "Выберите дату с 2000 по 2100 год.";
      return;
    }
    // Try both sides of any daylight saving transition, then round-trip the local minute.
    const wall = Date.parse(field.value + "Z");
    const year = new Date(wall).getUTCFullYear();
    const timeZone = effectiveZone(zone, year);
    const atMeeting = new Intl.DateTimeFormat("ru-RU", {timeZone, day:"numeric", month:"long", year:"numeric", hour:"2-digit", minute:"2-digit", timeZoneName:"longOffset"});
    const device = effectiveZone(deviceZone,year);
    const onDevice = format(device);
    const clock = makeClock(timeZone);
    const deviceClock = makeClock(device);
    const day = 86400000;
    const candidates = new Set([wall-day,wall,wall+day].map(t => wall - (wallTime(t, clock)-t)));
    const times = [...candidates].filter(t => wallTime(t, clock) === wall).sort((a,b) => a-b);
    if (!times.length) {
      result.textContent = "При переводе часов это время пропускается. Выберите другое.";
      return;
    }
    if (times.length > 1) result.textContent = "Это время встречается дважды. Выберите смещение.";
    const name = document.getElementById("meeting-city").textContent;
    for (const ms of times) {
      const row = document.createElement("span");
      row.className = "moment";
      const when = name + " · " + atMeeting.format(ms);
      const localTime = document.createElement("small");
      const here = wallTime(ms, deviceClock);
      const shift = Math.floor(here / day) - Math.floor(wall / day);
      const note = shift === 1 ? "На день позже" : shift === -1 ? "На день раньше" : "На вашем устройстве";
      localTime.textContent = here === wall ? "У вас то же время" : note + " · " + onDevice.format(ms);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "copy-command";
      button.textContent = "Скопировать время";
      button.setAttribute("aria-label", "Скопировать время · " + when);
      button.onclick = async () => {
        const message = "Встреча · " + when;
        try {
          await navigator.clipboard.writeText(message);
          button.textContent = "Скопировано";
          setTimeout(() => { button.textContent = "Скопировать время"; }, 1800);
        } catch { window.prompt("Скопируйте время встречи", message); }
      };
      row.append(when, localTime, button);
      result.append(row);
    }
  }
  function selectCity() {
    zone = place?.value || panel.dataset.zone;
    const currentZone = effectiveZone(zone, new Date().getFullYear());
    city = format(currentZone);
    cityClock = makeClock(currentZone);
    if (place) document.getElementById("city-name").textContent = place.selectedOptions[0].textContent;
    document.getElementById("meeting-city").textContent = document.getElementById("city-name").textContent;
    refresh();
    compare();
  }
  field.addEventListener("input", compare);
  place?.addEventListener("change", selectCity);
  selectCity();
  panel.hidden = false;
  setInterval(refresh, 15000);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", () => { calculate(); selectCity(); });
})();
