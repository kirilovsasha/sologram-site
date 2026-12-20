(() => {
  const topics = [
    ["Настройка CRM","Укажите вид деятельности и что хотите настроить."],
    ["Подписка","Уточните срок подписки и вопрос о продлении."],
    ["Оплата или возврат Stars","Для оплаты и возврата в боте есть команда /paysupport. Укажите дату и сумму в Stars."],
    ["Данные","Укажите, нужна ли помощь с импортом, выгрузкой или удалением. Не прикладывайте базу клиентов."],
    ["Ошибка","Опишите шаги, устройство и что увидели на экране. Скройте личные данные."],
  ];
  const select = document.getElementById("topic");
  const hint = document.getElementById("support-hint");
  const button = document.querySelector(".card .btn");
  select.parentElement.hidden = false;
  topics.forEach(([title],i) => select.add(new Option(title,i)));
  select.onchange = () => {
    const [title, help] = topics[select.value];
    hint.textContent = help;
    button.href = "https://t.me/AuthMatrix?text=" + encodeURIComponent("Здравствуйте! Мой вопрос по SoloGram — " + title.toLowerCase() + ". ");
  };
  select.onchange();
})();
