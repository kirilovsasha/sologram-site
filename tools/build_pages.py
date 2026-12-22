"""Generate the site's examples, standalone pages and sitemap. No build on Pages."""

from pathlib import Path
import json
import re

from brand import header_logo
from examples import NEWS, RUSSIA, TOPICS

ROOT = Path(__file__).resolve().parents[1]
BOT = "https://t.me/sologram_crm_bot?start=site"
# Key, label, headline, offer, screenshot, guide, first setup, three steps, follow-up.
CASES = [
    ("beauty", "Красота", "Свободное окно перед следующим визитом",
     "Анна хочет прийти сегодня. Найдите в календаре свободные 50 минут и предложите время прямо из переписки.",
     "calendar", "start-appointment",
     "Добавьте услугу и её длительность. Укажите рабочие часы и перерывы, чтобы видеть, поместится ли ещё один визит.",
     ["09:00 Анна спрашивает, есть ли место утром.", "09:05 Предлагаете окно с 10:00 до 10:50.", "10:50 Отмечаете визит и полученную оплату."],
     "Если клиентам удобнее выбирать время самим, включите онлайн-запись. Сначала проверьте доступные интервалы по своей ссылке."),
    ("lessons", "Обучение", "В группе осталось одно место",
     "На акварель записались трое из четырёх. Добавьте ученика и проверьте в его карточке, сколько занятий осталось по абонементу.",
     "group", "start-lessons",
     "Укажите вместимость группы. Для регулярных занятий выберите день недели и проверьте даты повторений.",
     ["10:00 Проверяете свободные места в группе.", "14:00 Записываете четвёртого ученика.", "17:20 Отмечаете, кто пришёл на занятие."],
     "Перед переносом проверьте, какую дату меняете. Можно сдвинуть одно занятие или часть серии. Напоминание о продлении абонемента появится на главной."),
    ("repair", "Ремонт", "Приём в ремонт без точной цены",
     "Примите камеру на диагностику. Запишите модель, комплектность и неисправность. Стоимость можно согласовать позже.",
     "repair", "guide-quote",
     "При приёме укажите серийный номер и состояние вещи. Перечислите аксессуары, чтобы при выдаче сверить комплект.",
     ["09:30 Принимаете камеру в сумке без зарядки.", "12:00 После диагностики отправляете смету.", "17:00 Отмечаете готовность и договариваетесь о выдаче."],
     "Если во время ремонта обнаружится ещё одна неисправность, согласуйте дополнительные работы. При выдаче найдите заказ по модели или серийному номеру."),
    ("sales", "Продажи", "Сколько получить при выдаче?",
     "Два набора керамики стоят 49 200 ₸. Клиент внёс 20 000 ₸. В заказе видны платёж и остаток в 29 200 ₸.",
     "order", "start-order",
     "Добавьте товары в каталог, укажите цену и количество в заказе. Договоритесь о самовывозе или доставке.",
     ["10:00 Добавляете два набора в заказ.", "11:30 Отмечаете полученную предоплату.", "16:00 Сверяете остаток и вносите второй платёж."],
     "При самовывозе сохраните время выдачи. При отправке внесите адрес и трек-номер. Отметьте оплату, когда деньги действительно поступят."),
    ("rent", "Аренда", "Две камеры и штатив в одной брони",
     "Укажите срок проката, проверьте доступность комплекта и учтите залог отдельно от стоимости аренды.",
     "rental", "start-rental",
     "Добавьте камеры и штатив как объекты аренды. Укажите количество и тариф, проверьте занятость на нужный период.",
     ["10:00 Бронируете оборудование на вечер.", "18:20 Выдаёте комплект и отмечаете залог.", "20:20 Проверяете, всё ли вернули."],
     "Если клиент привёз только камеры, отметьте их возврат отдельно. Штатив останется в выдаче. После полного возврата проверьте расчёт по залогу."),
    ("freelance", "Фриланс", "Смета для согласования в Telegram",
     "Отправьте смету на дизайн логотипа за 35 000 ₽. Под PDF клиент сможет согласовать сумму или запросить изменения.",
     "quote", "start-quote",
     "Разделите проект на работы и согласуйте состав. Добавьте срок действия цены и назначьте дату, когда стоит вернуться к разговору.",
     ["09:00 Обсуждаете дизайн логотипа.", "11:00 Отправляете смету в PDF.", "15:30 Проверяете ответ в карточке сметы."],
     "Если заказчик попросит правки, подготовьте следующую версию. Перед отправкой сверьте её с последней суммой, которую видел клиент."),
    ("photo", "Фотография", "Съёмка и срок передачи фотографий",
     "Клиент выбрал дату съёмки. Сохраните время встречи и поставьте себе отдельное напоминание об отправке готовой серии.",
     "visits", "s6",
     "Укажите длительность съёмки с учётом подготовки. Перед подтверждением сверьте с клиентом место встречи и время по часовому поясу бизнеса.",
     ["09:30 Сверяете расписание на день.", "11:00 Встречаетесь с клиентом на съёмке.", "12:30 Ставите задачу передать снимки в пятницу."],
     "Если съёмки проходят на разных площадках, оставляйте в расписании время на дорогу. Дату отправки снимков храните в задаче, чтобы не занимать окно для нового клиента."),
    ("cakes", "Кондитеры", "Торт к празднику с выдачей в субботу",
     "Сохраните начинку, вес и пожелания к надписи в заказе. Время выдачи поможет спланировать работу к нужной дате.",
     "customer", "guide-handover",
     "Создайте заказ из переписки. Укажите вес, оформление и стоимость. Согласуйте с клиентом интервал самовывоза.",
     ["10:00 Уточняете детали у постоянного клиента.", "12:00 Отмечаете предоплату за торт.", "17:00 Указываете время выдачи на субботу."],
     "При повторном обращении откройте историю заказов клиента. Уточните, какие детали повторить, и сохраните новые пожелания отдельно."),
    ("consulting", "Консультации", "Время встречи согласовано в чате",
     "Предложите клиенту два свободных окна. После ответа создайте запись в том же диалоге и включите напоминание о встрече.",
     "chat", "s7",
     "Задайте продолжительность консультации и рабочие часы. Для встреч онлайн укажите в сообщении, по какому городу согласовано время.",
     ["09:15 Клиент уточняет, когда можно созвониться.", "09:20 Предлагаете свободные интервалы.", "14:00 После встречи планируете следующий контакт."],
     "Проверьте, есть ли доступный канал для сообщения. Если клиент без Telegram, свяжитесь с ним самостоятельно по сохранённому телефону."),
    ("custom", "Другое", "Соберите рабочий день под себя",
     "Начните с одной задачи. Ответьте на сообщение, оформите заказ или запланируйте встречу. Лишние разделы можно скрыть.",
     "home", "s13",
     "Выберите «Другое» при настройке. Включите записи для встреч по времени или сделки для длинных переговоров. Настройте нижнее меню под ежедневные действия.",
     ["09:00 Проверяете задачи на главной.", "12:00 Возвращаетесь к переписке с клиентом.", "18:00 Сверяете полученные суммы в сводке."],
     "Если меняете направление, сначала проверьте незавершённые заказы и записи. Для смены меню или набора разделов достаточно настроек."),
]

# Country examples are independent, with no exchange rates or statutory advice.
COUNTRIES = [
    ("by", "Беларусь", "Беларуси", "BYN", "Минск", "Заказ на пошив", 180, 60, "Br", "custom"),
    ("ru", "Россия", "России", "RUB", "Екатеринбург", "Ремонт камеры", 8500, 2500, "₽", "repair"),
    ("kz", "Казахстан", "Казахстане", "KZT", "Алматы", "Два набора керамики", 49200, 20000, "₸", "sales"),
    ("uz", "Узбекистан", "Узбекистане", "UZS", "Ташкент", "Праздничный торт", 540000, 200000, "сум", "cakes"),
    ("kg", "Кыргызстан", "Кыргызстане", "KGS", "Бишкек", "Семейная съёмка", 7500, 2500, "сом", "photo"),
    ("tj", "Таджикистан", "Таджикистане", "TJS", "Душанбе", "Ремонт камеры", 650, 200, "сомони", "repair"),
    ("am", "Армения", "Армении", "AMD", "Ереван", "Оформление логотипа", 90000, 30000, "֏", "freelance"),
    ("az", "Азербайджан", "Азербайджане", "AZN", "Баку", "Занятие в группе", 180, 60, "₼", "lessons"),
    ("md", "Молдова", "Молдове", "MDL", "Кишинёв", "Консультация", 850, 300, "лей", "consulting"),
    ("ge", "Грузия", "Грузии", "GEL", "Тбилиси", "Прокат оборудования", 240, 80, "₾", "rent"),
]

# Prices of independent illustrative orders, in the same order as CASES.
# The primary example always takes its amount and prepayment from COUNTRIES.
BUDGETS = {
    "by": [60, 40, 260, 160, 240, 900, 260, 180, 90, 180],
    "ru": [1800, 1500, 8500, 5200, 6000, 35000, 8000, 5600, 3000, 6500],
    "kz": [6500, 4500, 39000, 49200, 36000, 140000, 45000, 23000, 16000, 32000],
    "uz": [120000, 90000, 950000, 800000, 840000, 3000000, 960000, 540000, 350000, 780000],
    "kg": [1300, 900, 7000, 4200, 6000, 22000, 7500, 4800, 2600, 5000],
    "tj": [120, 100, 650, 540, 800, 2800, 850, 520, 300, 620],
    "am": [5000, 4500, 30000, 24000, 32000, 90000, 35000, 18000, 12000, 20000],
    "az": [30, 180, 160, 100, 160, 520, 180, 120, 60, 150],
    "md": [320, 220, 1500, 960, 1200, 5000, 1600, 900, 850, 1400],
    "ge": [50, 40, 240, 150, 240, 800, 250, 160, 90, 190],
}


def demo_examples():
    countries = {}
    for code, name, _, currency, _, _, total, paid, unit, case in COUNTRIES:
        prices = dict(zip([row[0] for row in CASES], BUDGETS[code], strict=True))
        assert prices[case] == total and 0 < paid < total
        countries[code] = dict(name=name, currency=currency, unit=unit, primary=case, paid=paid, prices=prices)
    guides = {row[0]: row[5] for row in CASES}
    data = json.dumps(dict(countries=countries, guides=guides), ensure_ascii=False, indent=2)
    (ROOT / "examples.js").write_text(f"// Generated by tools/build_pages.py\nwindow.sgExamples = {data};\n", encoding="utf-8")


ZONES = {
    "by": "Europe/Minsk", "ru": "Asia/Yekaterinburg", "kz": "Asia/Almaty",
    "uz": "Asia/Tashkent", "kg": "Asia/Bishkek", "tj": "Asia/Dushanbe",
    "am": "Asia/Yerevan", "az": "Asia/Baku", "md": "Europe/Chisinau", "ge": "Asia/Tbilisi",
}


def page(slug, title, description, body, back, label):
    path = f"{slug}.html"
    url = f"https://sologram.pro/{path}"
    preview = f"img/previews/{slug}.jpg" if slug.startswith("for-") else "og.png"
    demo = '<link rel="stylesheet" href="viewer.css"><script defer src="viewer.js"></script><link rel="stylesheet" href="demo.css"><script defer src="examples.js"></script><script defer src="demo.js"></script>' if slug.startswith("for-") else ""
    if slug.startswith("country-"):
        demo = '<link rel="stylesheet" href="demo.css"><script defer src="examples.js"></script><script defer src="demo.js"></script>'
    html = f"""<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} — SoloGram</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{url}">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{title} — SoloGram">
<meta property="og:description" content="{description}">
<meta property="og:image" content="https://sologram.pro/{preview}">
<meta name="twitter:card" content="summary_large_image">
{demo}
<link rel="icon" href="favicon.ico" sizes="16x16 24x24 32x32 48x48">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<script src="theme.js"></script>
<link rel="stylesheet" href="fonts/type.css">
<link rel="stylesheet" href="doc.css">
<link rel="stylesheet" href="theme.css">
</head>
<body>
<header class="top"><div class="wrap">
<a class="brand" href="./" aria-label="SoloGram, на главную">{header_logo(34)}</a>
<a class="btn sm" href="{BOT}" data-goal="open_bot">Открыть в Telegram</a>
</div></header>
<main class="wrap doc" id="top">
<a class="back" href="./#{back}">← {label}</a>
<h1>{title}</h1>
<p>{description}</p>
{body}
</main>
<footer><div class="wrap">
<a href="guide.html">Руководство</a><a href="updates.html">Что нового</a><a href="contacts.html{'?topic=stars' if path == 'stars.html' else ''}">Поддержка</a>
<a href="privacy.html">Конфиденциальность</a>
<a href="#" onclick="return window.sgCookieSettings &amp;&amp; window.sgCookieSettings()">Настройки cookies</a>
</div></footer>
<script src="consent.js"></script>
</body></html>
"""
    (ROOT / path).write_text(html, encoding="utf-8")
    return f'  <url><loc>{url}</loc></url>'


def landing():
    icons = [
        "M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M8 15l3 3 5-5",
        "M2 9l10-5 10 5-10 5zM6 12v5q6 5 12 0v-5M22 9v7",
        "M14 4a6 6 0 0 0-5 8L3 18a2.1 2.1 0 0 0 3 3l6-6a6 6 0 0 0 8-7l-4 4-4-4 4-4Z",
        "M4 7h16l1 14H3zM8 10V6a4 4 0 0 1 8 0v4",
        "M14 13a6 6 0 1 0-3-3L3 18v4h4v-3h3v-2zM17 7h.01",
        "M3 6h7l2 3h9v12H3zM7 14h10m-10 3h6",
        "M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
        "M3 20V10h18v10zM3 14q3 4 6 0 3 4 6 0 3 4 6 0M7 10V6m5 4V4m5 6V6",
        "M3 4h18v13H9l-5 4v-4H3zM7 9h10M7 12h6",
        "M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM17 15v6m-3-3h6",
    ]
    buttons, stories = [], []
    for icon, (key, name, title, intro, image, anchor, setup, steps, tip) in zip(icons, CASES, strict=True):
        art = ROOT / "img" / "topics"
        art.mkdir(exist_ok=True)
        color = ["1468de","824ae4","dc6522","048572","cf3d85","515dd6","1577b1","be5153","6046cd","28629c"][len(buttons)]
        (art / f"{key}.svg").write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 128">
<defs><linearGradient id="t" x2=".6" y2="1"><stop stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<ellipse cx="81" cy="111" rx="50" ry="7" fill="#{color}" opacity=".16"/>
<g transform="rotate(-9 80 66)">
<rect x="34" y="21" width="92" height="91" rx="27" fill="#{color}"/>
<rect x="34" y="15" width="92" height="91" rx="27" fill="#{color}" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
<rect x="34" y="15" width="92" height="90" rx="27" fill="url(#t)"/>
<path transform="translate(47 27) scale(2.75)" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none" d="{icon}"/>
</g>
<path d="M136 12q2 12 12 13-10 2-12 13-2-11-12-13 10-1 12-13M19 69q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10" fill="#{color}"/>
</svg>\n''', encoding="utf-8")
        buttons.append(f'<button aria-controls="case-{key}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="{icon}"/></svg>{name}</button>')
        timeline = "\n".join(f'<div class="time"><b>{s[:5]}</b>{s[6:]}</div>' for s in steps)
        stories.append(f"""<article id="case-{key}" class="story split">
<div><div class="eyebrow">{name}</div><h3>{title}</h3><p>{intro}</p></div>
<div class="timeline"><h4>Один рабочий день</h4>
{timeline}
<div class="try"><a class="cta" href="guide.html#{anchor}" data-demo="{key}">Пройти демо</a>
<a href="for-{key}.html" data-goal="open_example">Как настроить →</a></div>
<a class="related" href="for-{key}.html#questions">{TOPICS[key][1][0]} →</a></div>
<a class="phone" href="img/app/{image}.jpg" aria-label="Увеличить пример экрана CRM"><img width="390" height="810" src="img/app/{image}.webp" alt="Пример экрана CRM · {name}" loading="lazy"></a>
</article>""")
    countries = [
        f'<div><dt><a href="country-{code}.html" data-goal="open_country"><img loading="lazy" src="img/flags/{code}.png" width="30" height="30" alt="">{name}</a></dt><dd>{currency}</dd></div>'
        for code, name, _, currency, *_ in COUNTRIES
    ]
    file = ROOT / "index.html"
    html = file.read_text(encoding="utf-8")
    for marker, lines in [("cases", ['<div class="choices" hidden>', *buttons, '</div><div id="day">', *stories, '</div>']),
                          ("countries", countries)]:
        start, end = f"<!-- {marker} -->", f"<!-- /{marker} -->"
        before, tail = html.split(start)
        tail = tail.split(end)[1]
        html = before + start + "\n" + "\n".join(lines) + "\n" + end + tail
    file.write_text(html, encoding="utf-8")



def build():
    demo_examples()
    landing()
    for name in ("index", "contacts", "privacy", "404"):
        file = ROOT / f"{name}.html"
        before, tail = file.read_text(encoding="utf-8").split("<!-- brand -->")
        after = tail.split("<!-- /brand -->")[1]
        logo = header_logo(36 if name == "index" else 34)
        file.write_text(before + "<!-- brand -->" + logo + "<!-- /brand -->" + after, encoding="utf-8")
    urls = [page("updates", "Что нового в SoloGram", "Обновления CRM и короткие инструкции для работы в Telegram.", NEWS, "how", "На главную")]
    for key, name, title, intro, image, anchor, setup, steps, tip in CASES:
        timeline = "\n".join(f"<li><b>{s[:5]}</b> {s[6:]}</li>" for s in steps)
        heading, *questions = TOPICS[key]
        faq = "".join(f'<details><summary>{q}</summary><p>{a} <a href="guide.html#{target}">Инструкция →</a></p></details>' for q,a,target in questions)
        urls.append(page(f"for-{key}", heading, intro, f"""
<div class="business-intro">
<img src="img/topics/{key}.svg" width="132" height="106" alt="">
<div><h2>{title}</h2><a href="./#case-{key}" class="btn" data-demo="{key}">Пройти демо за 5 шагов</a></div></div>
<dialog id="viewer" aria-label="Экран SoloGram"><form method="dialog"><button>Закрыть ×</button><button type="button" class="zoom" aria-pressed="false">Увеличить</button></form><div class="pan"><img alt=""></div></dialog>
<div class="walkthrough">
<div><h2>Что настроить</h2><p>{setup}</p>
<h2>Пример рабочего дня</h2><ol>{timeline}</ol>
<h2>Что проверить</h2><p>{tip}</p></div>
<a href="img/app/{image}.jpg"><img src="img/app/{image}.webp" width="390" height="810" alt="Увеличить пример экрана CRM с тестовыми данными"></a>
</div>
<h2 id="questions">Частые вопросы</h2>{faq}
<div class="card"><a href="guide.html#{anchor}">Пошаговая инструкция →</a>
<a href="./?business={key}#picker">Подобрать другие возможности →</a></div>""", "who", "Все направления"))

    for code, name, local, currency, city, example, total, paid, unit, case in COUNTRIES:
        def money(value):
            return f"{value:,} {unit}".replace(",", " ")
        selector = ""
        if code == "ru":
            options = "".join(f'<option value="{zone}"{" selected" if place == city else ""}>{place}</option>' for place, zone in RUSSIA.items())
            selector = f'<label>Город для сравнения <select id="place">{options}</select></label>'
        tax = ("Если вы применяете НПД, выберите готовый шаблон. Для других режимов укажите свои параметры."
               if code in ("by", "ru") else
               "Выберите свой режим и укажите, нужны ли напоминания о чеках. Задайте период и день уплаты по своим правилам.")
        urls.append(page(f"country-{code}", f"CRM в Telegram для бизнеса в {local}",
                         f"При выборе страны «{name}» SoloGram предложит валюту {currency}. Проверьте часовой пояс бизнеса перед первой записью.", f"""
<div class="card">
<div class="currency-title"><img src="img/flags/{code}.png" width="46" height="46" alt=""><h2>{example} · {city}</h2></div>
<p>Пример расчёта в {currency}</p>
<dl><dt>Сумма заказа</dt><dd>{money(total)}</dd>
<dt>Предоплата</dt><dd>{money(paid)}</dd>
<dt>Осталось получить</dt><dd>{money(total-paid)}</dd></dl>
<details class="calculator ym-hide-content" hidden data-code="{code}" data-unit="{unit}" data-currency="{currency}">
<summary>Рассчитать свой остаток</summary>
<label>Сумма заказа, {currency}<input inputmode="decimal" maxlength="30" value="{total}" aria-describedby="total-error" class="ym-disable-keys"></label>
<small class="sum-error" id="total-error" aria-live="polite" hidden></small>
<div class="paid-label"><label for="paid">Предоплата, {currency}</label><button type="button" class="no-advance">Без предоплаты</button></div>
<input id="paid" inputmode="decimal" maxlength="30" value="{paid}" aria-describedby="paid-error" class="ym-disable-keys">
<small class="sum-error" id="paid-error" aria-live="polite" hidden></small>
<output aria-live="polite"></output>
<div class="calc-actions">
<button type="button" class="use-sum" hidden>Демо с моими суммами</button>
<button type="button" class="copy-sum">Скопировать расчёт</button>
<button type="button" class="reset-sum">Вернуть пример</button>
</div><small>Расчёт на этом устройстве. Заказ в CRM не создаётся.</small>
</details>
<a href="for-{case}.html?country={code}">Открыть учебный пример в {currency} →</a></div>
<h2>Время встреч</h2>
<p>В профиле укажите часовой пояс своего бизнеса. Для онлайн-встреч сообщите клиенту город и время на дату записи. При смене часового пояса можно оставить местное время или сохранить момент встречи.</p>
<div class="card" hidden id="city-time" data-zone="{ZONES[code]}">
<b>Текущее время для сравнения</b>{selector}<dl>
<dt id="city-name">{city}</dt><dd class="city"></dd>
<dt>Ваше устройство</dt><dd class="device"></dd>
</dl>
<details class="meeting ym-hide-content"><summary>Проверить время встречи</summary>
<label>Дата и время в городе <span id="meeting-city">{city}</span>
<input type="datetime-local" class="ym-disable-keys" step="60" min="2000-01-01T00:00" max="2100-12-31T23:59"></label>
<output aria-live="polite"></output></details></div>
<script src="city-time.js"></script>
<h2>Чеки и напоминания</h2>
<p>{tax} Чек вы оформляете сами в своём налоговом сервисе. SoloGram помогает помнить о сроках и сохраняет отметки.</p>
<p><a href="guide.html#s10">Настройка чеков и налогов</a> · <a href="guide.html#guide-change-business">Смена страны и времени</a></p>
<h2>Оплата</h2>
<p>Деньги от клиента вы получаете самостоятельно. Отметьте поступление в заказе в {currency}. Подписка на SoloGram оплачивается отдельно в Telegram Stars.</p>
<a class="btn" href="./#price">Посмотреть тарифы</a>""", "countries", "Все страны и валюты"))

    urls.append(page("stars", "Как оплатить SoloGram звёздами Telegram",
                     "Покупайте звёзды с того аккаунта, на котором ведёте бизнес. В течение пробного периода пополнять баланс не нужно.", """
<h2>1. Проверьте баланс</h2>
<p>Откройте настройки Telegram и раздел со звёздами. На 30 дней нужно 400 ★ с автопродлением, на 365 дней — 4 000 ★ одним платежом. Если звёзд хватает, перейдите к оплате подписки.</p>
<h2>2. Пополните баланс, если нужно</h2>
<p>В приложении Telegram для iOS или Android выберите покупку звёзд. В Telegram Desktop, Web и версии Android с сайта Telegram можно использовать <a href="https://t.me/PremiumBot">@PremiumBot</a>.</p>
<p>Выберите пакет и проверьте итог в своей валюте перед подтверждением. Доступность способов покупки и сумма могут зависеть от региона и комиссии. <a href="https://telegram.org/tos/stars">Условия Telegram Stars</a>.</p>
<h2>3. Подтвердите подписку</h2>
<p>В SoloGram откройте «Ещё → Настройки → Подписка на CRM» или отправьте боту <code>/subscribe</code>. Выберите период и ознакомьтесь с условиями. Проверьте сумму в Telegram до оплаты и срок доступа в CRM после подтверждения.</p>
<h2>Помощь с оплатой</h2>
<details><summary>Stars списались, а срок не изменился</summary>
<p>Не повторяйте оплату сразу. Проверьте срок в разделе «Подписка на CRM». Если он не изменился, отправьте боту SoloGram <code>/paysupport</code>. <a href="contacts.html?topic=debit">Помощь со списанием →</a></p></details>
<details><summary>Не хватает Stars</summary>
<p>Сравните баланс со стоимостью выбранного периода. Пополните баланс нужного аккаунта и вернитесь к оплате подписки. Покупка звёзд сама по себе не активирует SoloGram.</p></details>
<details><summary>Как перейти с месяца на год?</summary>
<p>В разделе «Подписка на CRM» выберите «Перейти на год». При переходе ежемесячное продление отключится, оставшиеся оплаченные дни сохранятся. Год оплачивается один раз.</p></details>
<details><summary>Как отключить автопродление?</summary>
<p>Нажмите кнопку на экране подписки, отправьте боту <code>/cancel</code> или откройте «Настройки → Telegram Stars → Подписки» в Telegram. Доступ сохранится до конца оплаченного срока.</p></details>
<details><summary>Не вижу купленные звёзды</summary>
<p>Сверьте аккаунт получателя и баланс в Telegram. Если сами звёзды не зачислены, обратитесь в сервис, через который вы их купили. <a href="contacts.html?topic=credit">Что проверить перед обращением →</a></p></details>
<p><a href="guide.html#s2">Условия подписки и возвраты →</a></p>
<script src="stars.js"></script>
""", "price", "Тарифы SoloGram"))

    sitemap = ROOT / "sitemap.xml"
    base = sitemap.read_text(encoding="utf-8").split("  <!-- Examples -->")[0].split("</urlset>")[0]
    base = re.sub(r"<lastmod>.*?</lastmod>", "", base)
    sitemap.write_text(base + "  <!-- Examples -->\n" + "\n".join(urls) + "\n</urlset>\n", encoding="utf-8")


if __name__ == "__main__":
    build()
