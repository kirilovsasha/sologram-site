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
  const note = button.previousElementSibling;
  select.onchange = () => {
    const [title, help] = topics[select.value];
    hint.textContent = help;
    note.hidden = button.hidden = select.value === "6";
    button.href = "https://t.me/AuthMatrix?text=" + encodeURIComponent("Здравствуйте! Мой вопрос по SoloGram — " + title.toLowerCase() + ". ");
  };
  select.onchange();
})();
