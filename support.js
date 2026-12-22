(() => {
  const topics = [
    ["Настройка CRM","Укажите вид деятельности и что хотите настроить."],
    ["Подписка","Уточните срок подписки и вопрос о продлении."],
    ["Оплата и возврат Stars","Для оплаты и возврата в боте есть команда /paysupport. Укажите дату и сумму в Stars."],
    ["Данные","Укажите, нужна ли помощь с импортом, выгрузкой или удалением. Не прикладывайте базу клиентов."],
    ["Ошибка","Опишите шаги, устройство и что увидели на экране. Скройте личные данные."],
    ["Списание за подписку","Не платите повторно. Отправьте /paysupport боту SoloGram. Укажите дату, сумму в Stars и срок доступа, который видите в CRM."],
    ["Stars не поступили","Сверьте аккаунт получателя и историю пополнений в Telegram. Если звёзд нет, обратитесь в сервис покупки. Укажите дату и размер пакета. SoloGram не зачисляет Stars."],
  ];
  const select = document.getElementById("topic");
  const hint = document.getElementById("support-hint");
  const button = document.querySelector(".card .btn");
  select.parentElement.hidden = false;
  topics.forEach(([title],i) => select.add(new Option(title,i)));
  const topic = new URLSearchParams(location.search).get("topic");
  const presets = {stars:2, debit:5, credit:6};
  if (Object.hasOwn(presets, topic)) select.value = String(presets[topic]);
  const note = document.getElementById("support-note");
  const person = document.getElementById("support-person");
  const command = document.createElement("button");
  command.className = "copy-command";
  command.type = "button";
  command.textContent = "/paysupport ⧉";
  command.setAttribute("aria-label", "Скопировать /paysupport");
  command.onclick = async () => {
    try {
      await navigator.clipboard.writeText("/paysupport");
      command.textContent = "Скопировано";
      setTimeout(() => { command.textContent = "/paysupport ⧉"; }, 1800);
    } catch { window.prompt("Скопируйте команду", "/paysupport"); }
  };
  select.onchange = () => {
    const [title, help] = topics[select.value];
    const payment = [presets.debit, presets.stars].includes(select.selectedIndex);
    const personal = "https://t.me/AuthMatrix?text=" + encodeURIComponent("Здравствуйте! Мой вопрос по SoloGram — " + title.toLowerCase() + ". ");
    button.hidden = select.selectedIndex === presets.credit;
    note.hidden = payment || button.hidden;
    person.hidden = !payment;
    person.href = personal;
    button.textContent = payment ? "Открыть бота SoloGram" : "Написать в Telegram";
    button.href = payment ? "https://t.me/sologram_crm_bot" : personal;
    if (payment) {
      const [before, after] = help.split("/paysupport");
      hint.replaceChildren(before, command, after);
    } else hint.textContent = help;
  };
  select.onchange();
})();
