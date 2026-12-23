import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const server = createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname;
  const types = {
    html: "text/html; charset=utf-8",
    js: "application/javascript",
    css: "text/css",
    woff2: "font/woff2",
    png: "image/png",
    jpg: "image/jpeg",
    svg: "image/svg+xml",
    webp: "image/webp",
  };
  try {
    const file = path === "/" ? "/index.html" : path;
    const body = await readFile(root + file);
    res.writeHead(200, { "Content-Type": types[file.split(".").pop()] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";
const ico = await readFile(root + "favicon.ico");
const sizes = [16,24,32,48];
assert.equal(ico.readUInt16LE(4), sizes.length);
for (const [i,size] of sizes.entries()) {
  const pos = 6 + 16 * i;
  const start = ico.readUInt32LE(pos + 12);
  const bytes = ico.subarray(start, start + ico.readUInt32LE(pos + 8));
  assert.equal(ico[pos], size);
  assert.equal(ico[pos + 1], size);
  assert.equal(bytes.readUInt32BE(16), size);
  assert.equal(bytes.readUInt32BE(20), size);
}
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({
    headless: !(engine === webkit && process.env.SITE_WEBKIT_HEADED === "1"),
  });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(4000);
    page.setDefaultNavigationTimeout(15000);
    await page.route("https://**", (route) => route.abort());
    const closeDemo = async () => {
      await page.click(".demo-close");
      await page.locator("#demo").waitFor({state:"hidden"});
    };
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const check = async (label) => {
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll("body *")]
          .filter(
            (e) =>
              e.getBoundingClientRect().right > innerWidth + 1 && e.clientWidth && !e.closest(".flight,dialog,.choices button"),
          )
          .map((e) => e.tagName + "." + e.className),
      );
      assert.deepEqual(bad, [], label + " overflow " + bad);
      assert.deepEqual(errors, []);
      const mark = page.locator("header .sg-mark, .site-bar .sg-mark");
      assert.equal(await mark.count(), 1, label + " header logo");
      assert.ok(await mark.evaluate(svg => {
        const {width, height} = svg.getBoundingClientRect();
        const text = getComputedStyle(svg.parentElement);
        return width >= 26 && width === height && text.fontFamily.includes("Unbounded") &&
          svg.querySelector(".sg-plane") && svg.parentElement.textContent.trim() === "SoloGram";
      }), label + " visible logo and wordmark");
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), label + " body overflow");
    };
    await page.goto(base);
    const mark = page.locator("header .sg-mark");
    await mark.hover();
    const plane = page.locator("header .sg-plane");
    assert.equal(await plane.evaluate(el => getComputedStyle(el).animationName), "none");
    await page.mouse.move(0,0);
    await page.emulateMedia({reducedMotion:"no-preference"});
    if (await page.evaluate(() => matchMedia("(hover:hover) and (pointer:fine)").matches)) {
      const before = await mark.boundingBox();
      await mark.hover();
      const state = await plane.evaluate(el => {
        const animation = el.getAnimations().find(a => a.animationName === "sg-lift");
        animation.pause();
        animation.currentTime = animation.effect.getTiming().duration * .42;
        return [getComputedStyle(el).transform, animation.effect.getTiming().iterations];
      });
      assert.notEqual(state[0],"none");
      assert.equal(state[1],1);
      assert.deepEqual(await mark.boundingBox(),before);
      await plane.evaluate(el => el.getAnimations().forEach(a => a.finish()));
      await page.waitForFunction(() => getComputedStyle(document.querySelector(".sg-plane")).transform === "none");
    }
    await page.mouse.move(0,0);
    await page.emulateMedia({reducedMotion:"reduce"});
    console.log("PASS", engine.name(), "logo motion preferences");
    for (const width of [320, 360, 390, 430, 768, 820, 1024, 1100, 1440]) {
      await page.setViewportSize({ width, height: width < 390 ? 680 : 844 });
      await page.goto(base);
      if (await page.locator(".sg-cookie .n").count()) {
        await check("cookie");
        await page.locator(".sg-cookie .n").click();
      }
      if (await page.isVisible("#case-selection")) await page.click("#case-selection button");
      await check("home " + width);
      await page.click(".preview");
      assert.ok(await page.isVisible("#demo"));
      assert.ok(await page.locator(".demo-screen .incoming").evaluate(node => {
        const color = getComputedStyle(node).color;
        return color === getComputedStyle(document.querySelector(".hero p")).color;
      }));
      await closeDemo();
      await page.evaluate(() => { location.hash = "screens"; });
      assert.equal(new URL(page.url()).hash, "#screens");
      assert.ok(await page.locator("#screens h2").evaluate((h) => h.getBoundingClientRect().top >= document.querySelector("header").offsetHeight - 1));
      assert.equal(await page.locator(".slide a[href^='guide.html#']").count(), 9);
      await page.evaluate(() => window.scrollTo(0, 0));
      assert.equal(await page.getAttribute(".country-link", "href"), "#countries");
      const countries = await page.locator("#countries dl > div").evaluateAll((items) =>
        items.map((item) => [item.querySelector("dt").textContent, item.querySelector("dd").textContent]),
      );
      assert.deepEqual(countries, [
        ["Беларусь", "BYN"],
        ["Россия", "RUB"],
        ["Казахстан", "KZT"],
        ["Узбекистан", "UZS"],
        ["Кыргызстан", "KGS"],
        ["Таджикистан", "TJS"],
        ["Армения", "AMD"],
        ["Азербайджан", "AZN"],
        ["Молдова", "MDL"],
        ["Грузия", "GEL"],
      ]);
      await page.click(".country-link");
      assert.equal(new URL(page.url()).hash, "#countries");
      assert.ok(await page.locator("#countries h2").evaluate((h) => h.getBoundingClientRect().top >= document.querySelector("header").offsetHeight - 1));
      await page.evaluate(() => window.scrollTo(0, 0));
      assert.equal(await page.locator(".hero select").count(), 0);
      assert.equal(await page.textContent("#receipts"), "570 Br");
      assert.equal(await page.textContent(".sample small"), "Пример · Студия красоты");
      const links = await page.locator("a[data-goal=open_bot]").evaluateAll((nodes) => nodes.map((n) => n.href));
      assert.ok(links.length >= 5 && links.every((href) => href === "https://t.me/sologram_crm_bot?start=site"));
      const questions = await page
        .locator("#faq details")
        .evaluateAll((nodes) =>
          nodes.map((n) => [n.querySelector("summary").textContent, n.querySelector("p").textContent]),
        );
      const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
      assert.deepEqual(
        schema["@graph"]
          .find((item) => item["@type"] === "FAQPage")
          .mainEntity.map((q) => [q.name, q.acceptedAnswer.text]),
        questions,
      );
      await page.locator("img[src]").evaluateAll((nodes) =>
        Promise.all(
          nodes.map((img) => {
            img.loading = "eager";
            return img.decode();
          }),
        ),
      );
      if (width < 1091) {
        await page.click("#menu");
        await page.click('nav a[href="#price"]');
        assert.equal(await page.getAttribute("#menu", "aria-expanded"), "false");
        assert.equal(await page.locator(".sticky-cta").count(),0);
      }
      if ([320, 390, 820, 1440].includes(width)) {
        for (const [selector, n] of [
          ["#who", 10],
          ["#screens", 9],
        ]) {
          const options = page.locator(selector + " .choices button");
          assert.equal(await options.count(), n);
          for (let i = 0; i < n; i++) {
            const btn = options.nth(i);
            await btn.click();
            const id = await btn.getAttribute("aria-controls");
            const shot = page.locator("#" + id + " .phone");
            const shots = {
              beauty:"calendar", lessons:"group", repair:"repair", sales:"order", rent:"rental",
              freelance:"quote", photo:"visits", cakes:"customer", consulting:"chat", custom:"home",
            };
            const key = id.split("-")[1];
            assert.equal(await shot.getAttribute("href"), "img/app/" + (selector === "#who" ? shots[key] : key) + ".jpg");
            if (selector === "#who" && [320,1440].includes(width)) {
              // Pace ten consecutive demos below WebKit's limit of 100 history writes per 10s.
              if (engine === webkit) await page.waitForTimeout(1400);
              await page.click("#" + id + " [data-demo]");
              assert.equal(await page.inputValue("#demo select"),key);
              const actions = page.locator(".demo-screen button");
              await actions.first().click();
              await actions.nth(width === 320 ? 0 : 1).click();
              await page.click(".demo-back");
              await actions.nth(width === 320 ? 0 : 1).click();
              await actions.first().click();
              await actions.first().click();
              const result = await page.innerText(".demo-screen");
              assert.ok(result.includes("Поступило") && !result.includes("NaN"),result);
              if (key === "sales") assert.match(result.replace(/\s/g," "), /29 200 ₸/);
              if (key === "rent") assert.ok(result.replace(/\s/g," ").includes(width === 320 ? "240 ₾" : "360 ₾"));
              assert.equal(await page.getAttribute("#demo .start-bot","href"),"https://t.me/sologram_crm_bot?start=site");
              await actions.first().click();
              assert.equal(await page.locator("#demo progress").getAttribute("value"), "1");
              await closeDemo();
            }
            await shot.click();
            await page.locator("dialog[open] img").evaluate((img) => img.decode());
            assert.equal(
              await page.getAttribute("dialog img", "src"),
              new URL(await shot.getAttribute("href"), base).href,
            );
            const dims = await page.locator("dialog img").evaluate((img) => [img.naturalWidth, img.naturalHeight]);
            assert.deepEqual(dims, [780, 1620]);
            await page.click("dialog button");
            await check(id);
          }
        }
        await page.click(".controls button:last-child");
        assert.ok(await page.isVisible("#slide-home"));
        await page.click(".controls button:first-child");
        assert.ok(await page.isVisible("#slide-summary"));
        await page.click("#picker summary");
        await page.check('#picker [value="start-lessons"]');
        await page.check('#picker [value="s10"]');
        assert.equal(await page.locator("#suggestions p").count(),2);
        await page.click("#picker button");
        assert.equal(await page.locator("#suggestions p").count(),0);
        await page.fill("#faq-query","перенести");
        assert.equal(await page.locator("#faq details:visible").count(),1);
        await page.fill("#faq-query","небывалыйзапрос");
        assert.equal(await page.locator("#faq details:visible").count(),0);
        await page.fill("#faq-query","");
        await page.click("#cookies");
        await page.click(".sg-cookie .n");
        await page.locator("details").evaluateAll((ds) => ds.forEach((d) => (d.open = true)));
        await check("questions");
        const targets = await page
          .locator('a[href^="guide.html#"]')
          .evaluateAll((links) => links.map((a) => a.hash));
        await page.click(".theme-toggle");
        await check("night " + width);
        await page.click(".showcase .phone");
        const close = page.locator("dialog[open] button").first();
        assert.ok(await close.evaluate(button => {
          const rgb = color => color.match(/\d+/g).slice(0,3).map(Number);
          const foreground = rgb(getComputedStyle(button).color);
          const surface = rgb(getComputedStyle(button.closest("dialog")).backgroundColor);
          return foreground.every((value, i) => value - surface[i] > 120);
        }), "White screenshot controls need a dark surface");
        await page.click("#viewer .zoom");
        assert.equal(await page.getAttribute("#viewer .zoom","aria-pressed"), "true");
        await close.click();
        await page.click(".preview");
        assert.ok(await page.locator(".demo-screen .incoming").evaluate(node =>
          getComputedStyle(node).color === getComputedStyle(document.querySelector(".hero p")).color));
        await closeDemo();
        const pages = await page.locator('a[href^="country-"], .try a[href^="for-"], a[href="stars.html"], footer a[href="updates.html"]').evaluateAll(links => links.map(a=>a.href));
        assert.equal(new Set(pages).size,22);
        if (width === 320) {
          for (const url of pages) {
            await page.goto(url);
            assert.equal(await page.getAttribute("html","data-theme"),"dark");
            if (url.includes("country-")) {
              assert.ok(await page.isVisible("#city-time"));
              assert.match(await page.innerText(".city"), /\d{1,2}:\d{2}/);
            }
            if (url.includes("country-")) {
              await page.click(".calculator summary");
              const inputs = page.locator(".calculator input");
              await inputs.first().fill("1 000,55");
              await inputs.last().fill("500.15");
              assert.match(await page.innerText("output"), /500,40/);
              await inputs.last().fill("1001");
              assert.match(await page.innerText("#paid-error"), /больше/);
              assert.equal(await inputs.last().getAttribute("aria-invalid"),"true");
              assert.ok(!await page.isVisible("#total-error"));
              if(url.endsWith("country-ru.html")){
                await page.selectOption("#place","Europe/Moscow");
                assert.equal(await page.innerText("#city-name"),"Москва");
              }
            }
            if (url.includes("for-")) {
              await page.click("[data-demo]");
              assert.equal(await page.inputValue("#demo select"),url.split("for-")[1].split(".")[0]);
              await closeDemo();
              assert.equal(await page.locator("main details").count(),2);
            }
            await check(url);
          }
          await page.goto(base + "#case-cakes");
          assert.ok(await page.isVisible("#case-cakes"));
          await page.goto(base + "404.html");
          await check("404");
        }
        await page.goto(base + "guide.html");
        assert.equal(await page.getAttribute("html","data-theme"),"dark");
        await page.click(".theme-toggle");
        assert.equal(await page.getAttribute("html","data-theme"),"light");
        await check("guide");
        assert.equal(await page.locator(".guide-start li").count(),10);
        assert.equal(await page.locator(".guide-shot").count(),6);
        if (width === 1440) {
          assert.ok(await page.isVisible(".guide-panel"));
          await page.click('.guide-panel a[href="#s6"]');
        } else {
          await page.click(".site-bar .contents");
          await page.click('.guide-drawer a[href="#s6"]');
          assert.ok(!await page.isVisible(".guide-drawer"));
        }
        await page.locator('.toc a[href="#s6"][aria-current]').first().waitFor({state:"attached"});
        await page.locator(".guide-shot summary").first().click();
        await page.locator(".guide-shot img").first().evaluate(img=>img.decode());
        await page.locator("#start-order").evaluate(h=>h.scrollIntoView());
        await page.waitForTimeout(500);
        await page.reload();
        assert.equal(await page.getAttribute(".guide-resume","href"),"#start-order");
        for (const hash of targets) assert.equal(await page.locator(hash).count(), 1, hash);
        for (const q of ["чистой базы", "импорт", "Stars", "закрыть бизнес", "абонемент"]) {
          await page.fill("#query", q);
          assert.ok(await page.locator("#matches a").count(), q);
          assert.ok(await page.locator("#matches mark").count(), q);
          await page.press("#query", "Enter");
          assert.ok(page.url().includes("#"));
        }
        await page.fill("#query", "qwezzzz");
        assert.equal(await page.locator("#matches a").count(), 0);
        await page.goto(base + "contacts.html");
        await check("contacts");
        await page.goto(base + "privacy.html");
        await check("privacy");
      }
      console.log("PASS", engine.name(), width);
    }
    if (await page.isVisible(".sg-cookie .n")) await page.click(".sg-cookie .n");
    await page.setViewportSize({width:390,height:844});
    await page.goto(base);
    await page.focus("#menu");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    assert.ok(await page.locator("#links a").first().evaluate(a => document.activeElement === a));
    await page.keyboard.press("Escape");
    assert.ok(await page.evaluate(()=>document.activeElement.id === "menu"));
    await page.goto(base + "#case-rent");
    await page.click("#case-rent [data-demo]");
    await page.selectOption("#demo select","lessons");
    await closeDemo();
    assert.equal(new URL(page.url()).hash,"#case-lessons");
    assert.equal(await page.getAttribute(".preview","data-demo"), "lessons");
    assert.match(await page.innerText(".example"), /группу/);
    await page.click("#all-cases");
    assert.equal(await page.locator("#directions div button").count(),10);
    await page.locator("#directions div button").nth(4).click();
    assert.match(await page.innerText(".example"), /Залог/);
    await page.goto(base+"for-repair.html");
    await page.click('a[href*="#picker"]');
    await page.waitForSelector("#picker input");
    assert.equal(await page.locator("#picker input").first().getAttribute("value"), "start-quote");
    for (const id of ["start-appointment","guide-payment","guide-notifications"]) await page.check('#picker [value="'+id+'"]');
    assert.equal(await page.locator("#suggestions p").count(),3);
    assert.match(await page.innerText("#picker legend"), /Выбрано 3/);
    await page.click("#picker legend a");
    assert.ok(await page.locator("#suggestions a").first().evaluate(a => a === document.activeElement));
    await page.locator("#suggestions a").first().click();
    await page.waitForSelector("#query");
    await page.goBack();
    await page.waitForSelector("#suggestions p");
    assert.equal(await page.locator("#suggestions p").count(),3);
    await page.click('[aria-controls="import-start"]');
    await page.click('#import-start a[href*="guide"]');
    await page.waitForSelector("#query");
    await page.goBack();
    await page.waitForSelector("#import-start");
    const itemQueries = [
      ["как убрать клиента из группы", "guide-group"],
      ["как убрать клиента из группового занятия", "guide-group"],
      ["удалить участника из группы", "guide-group"],
      ["как убрать клиента из записи", "guide-move"],
      ["убрать клиента из заказа", "start-order"],
      ["убрать клиента из абонемента", "start-lessons"],
      ["как убрать ссылку на запись", "guide-booking-link"],
      ["как убрать залог из заказа", "guide-deposits"],
      ["как удалить карточку заказа клиента", "guide-refund"],
      ["как удалить данные клиента если есть заказы", "guide-delete-customer"],
      ["как удалить аккаунт и все заказы", "guide-delete-account"],
      ["как удалить заказ из карточки клиента", "guide-refund"],
      ["удалить запись клиента с предоплатой", "guide-move"],
      ["удалить заказ с товарами", "guide-refund"],
      ["как удалить клиента с оплатами", "guide-delete-customer"],
      ["как отменить запись по абонементу", "guide-move"],
      ["как отменить оплату абонемента", "guide-refund"],
      ["как вернуть деньги за отмененное занятие по абонементу", "guide-refund"],
      ["как продлить абонемент", "start-lessons"],
      ["как удалить контакт клиента", "guide-delete-customer"],
      ["как удалить клиента навсегда", "guide-delete-customer"],
      ["как удалить оплату за запись клиента", "guide-refund"],
      ["как удалить заказ клиента","guide-refund"],
      ["как удалить товар из заказа клиента","guide-order-item"],
      ["удалить запись клиента","guide-move"],
      ["удалить оплату клиента","guide-refund"],
      ["как перенести клиента на другое время","guide-move"],
      ["как отменить продление абонемента","start-lessons"],
      ["как включить предоплату за запись","guide-booking-advance"],
      ["как добавить товар","guide-catalog"],
      ["как добавить товар в заказ","start-order"],
      ["как создать заказ с товарами","start-order"],
      ["изменить цену товара в заказе","start-order"],
    ];
    for (const [q,id] of [...itemQueries,["команда бота","s15"],["оплата","guide-record"],["аренда","guide-rental"],
      ["вернуть залог","guide-deposits"],["возврат денег клиенту","guide-refund"],["как перенести запись","guide-move"],
      ["как удалить данные клиента","guide-delete-customer"],["вернуть деньги за подписку","guide-stars-refund"],
      ["остаток по абонементу","guide-lessons-left"],["выгрузка в Excel","guide-export"],
      ["как отключить уведомления о записи","guide-notifications"],["отключить самозапись","guide-disable-booking"],
      ["возврат предоплаты","guide-refund"],["как поменять цену","guide-catalog"],
      ["как отправить ссылку клиенту","guide-message-link"],["как настроить выходные","guide-hours"],
      ["напоминания","guide-notifications"],["предоплата","guide-advance"]]) {
      await page.fill("#faq-query",q);
      assert.equal(await page.locator(".faq-links a").first().getAttribute("href"),"guide.html#"+id);
    }
    await page.locator(".faq-links a").first().click();
    await page.waitForSelector("#query");
    await page.goBack();
    await page.waitForSelector(".faq-links a");
    assert.equal(await page.inputValue("#faq-query"),"предоплата");
    await page.fill("#faq-query","Excel");
    assert.ok(await page.isVisible("#faq summary span mark"));
    await page.fill("#faq-query","тайная фраза 715");
    await page.click('.faq-links [href="guide.html#lookup"]');
    await page.waitForSelector("#query");
    await page.waitForLoadState("domcontentloaded");
    assert.equal(await page.inputValue("#query"),"тайная фраза 715");
    assert.equal(page.url(),base+"guide.html#lookup");
    assert.equal(await page.evaluate(()=>sessionStorage.getItem("sg_lookup")),null);
    for (const [q,id] of itemQueries) {
      await page.fill("#query",q);
      assert.equal(await page.locator("#matches a").first().evaluate(a=>a.hash),"#"+id,q);
    }
    await page.fill("#query","оплата не прошла");
    assert.deepEqual(await page.locator("#matches a").evaluateAll(links=>links.slice(0,2).map(a=>a.hash)),["#guide-help","#guide-record"]);
    await page.goto(base+"guide.html#guide-delete-customer");
    await page.waitForTimeout(500);
    await page.goto(base+"guide.html");
    assert.equal(await page.getAttribute(".guide-resume","href"),"#guide-delete-customer");
    await page.click(".guide-resume");
    assert.ok(await page.locator("#guide-delete-customer").evaluate(n => n.getBoundingClientRect().top < 200));
    await page.goto(base+"guide.html#guide-help");
    await page.click(".site-bar .contents");
    assert.equal(await page.innerText(".site-bar .contents"), "Разделы · 16");
    const active = page.locator(".guide-drawer [aria-current]");
    assert.equal(await active.getAttribute("href"),"#s16");
    assert.ok(await active.evaluate(node=>node.getBoundingClientRect().bottom<=innerHeight));
    await page.keyboard.press("Escape");
    await page.click(".guide-find");
    assert.ok(await page.evaluate(()=>document.activeElement.id==="query"));
    await page.setViewportSize({width:320,height:640});
    for (const [timezoneId,date,label] of [["Europe/Moscow","2027-01-21T17:00","У вас то же время"],
      ["Asia/Tokyo","2027-01-21T23:00","На день позже"],["America/New_York","2027-01-21T01:00","На день раньше"]]) {
      const clock = await browser.newPage({timezoneId});
      await clock.goto(base+"country-ru.html");
      await clock.selectOption("#place","Europe/Moscow");
      if (timezoneId === "Europe/Moscow") assert.equal(await clock.innerText(".device"),"У вас то же время");
      await clock.click(".meeting summary");
      await clock.fill(".meeting input",date);
      assert.ok((await clock.innerText(".moment small")).includes(label), timezoneId);
      await clock.close();
    }
    await page.goto(base+"country-md.html");
    await page.click(".meeting summary");
    for (const [date, text] of [["2026-03-29T03:30","пропускается"],["2026-10-25T03:30","дважды"],
      ["2026-07-01T10:00","На вашем устройстве"],["2026-12-01T10:00","На вашем устройстве"]]) {
      await page.fill(".meeting input",date);
      const response = await page.innerText(".meeting output");
      assert.ok(response.includes(text) || (text === "На вашем устройстве" && response.includes("У вас то же время")),date);
    }
    await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async text=>window.copied=text}}));
    await page.fill(".meeting input","2027-10-31T03:30");
    const moments = page.locator(".moment button");
    assert.equal(await moments.count(),2);
    for (const [i, offset] of ["+03:00","+02:00"].entries()) {
      await moments.nth(i).click();
      const text = await page.evaluate(()=>window.copied);
      assert.ok(text.includes("Кишинёв") && text.includes("2027") && text.includes(offset) && !text.includes("устройстве"), text);
    }
    await check("meeting");
    await page.goto(base+"#picker");
    for (const id of ["start-appointment","start-order","guide-payment"]) await page.check('#picker [value="'+id+'"]');
    assert.equal(await page.locator("#suggestions p").count(),3);
    assert.deepEqual(await page.locator("#suggestions p:last-child a").evaluateAll(links => links.map(a=>a.hash)),["#guide-booking-advance","#guide-advance"]);
    await page.click('[aria-controls="case-lessons"]');
    await page.goto(base+"country-ru.html");
    assert.match(await page.innerText(".currency-title"), /Акварель/);
    const example = page.locator('[href*="?country="]');
    assert.equal(await example.getAttribute("href"),"for-lessons.html?country=ru");
    await example.click();
    await page.click("[data-demo]");
    for (let i=0;i<4;i++) await page.locator(".demo-screen button").first().click();
    assert.equal(await page.getAttribute('.demo-screen a[href^="guide"]',"href"),"guide.html#guide-group");
    await closeDemo();
    await page.goto(base);
    assert.match(await page.innerText("#case-selection"), /Россия.*Обучение/);
    await page.click("#case-selection button");
    await page.goto(base+"country-ge.html");
    await page.click(".calculator summary");
    await page.fill("#paid","");
    assert.ok(await page.isDisabled(".use-sum"));
    assert.match(await page.innerText("#paid-error"), /Без предоплаты/);
    await page.click(".no-advance");
    assert.equal(await page.inputValue("#paid"),"0");
    assert.ok(await page.isEnabled(".use-sum"));
    await page.click(".use-sum");
    for (let i=0;i<4;i++) await page.locator(".demo-screen button").first().click();
    assert.match(await page.innerText(".takeaway"), /Залог в примере/);
    assert.match(await page.innerText(".pending"), /240\s₾/);
    await closeDemo();
    await page.goto(base+"country-tj.html");
    await page.click(".calculator summary");
    await page.locator(".calculator input").first().fill("1 950,40 сомони");
    await page.locator(".calculator input").last().fill("100 TJS");
    await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async url=>window.copied=url}}));
    await page.click(".copy-sum");
    assert.match(await page.evaluate(()=>window.copied),/850,40/);
    await page.click(".use-sum");
    for(let i=0;i<4;i++) await page.locator(".demo-screen button").first().click();
    assert.match(await page.innerText("#demo .pending"), /850,40\sсомони/);
    await page.click('.demo-screen a[href^="guide"]');
    await page.waitForSelector("#query");
    await page.goBack();
    await page.waitForSelector("#demo .pending");
    assert.equal(await page.getAttribute("#demo progress","value"),"5");
    assert.match(await page.innerText("#demo .pending"), /850,40\sсомони/);
    assert.ok(!page.url().includes("950"));
    assert.match(await page.innerText("#demo .item-line"), /Замена разъёма/);
    await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async url=>window.copied=url}}));
    await page.selectOption("#demo select","rent");
    await page.click(".demo-share");
    assert.equal(await page.evaluate(()=>window.copied),base+"for-rent.html?demo=rent&country=tj");
    await closeDemo();
    assert.equal(await page.isVisible(".card:has(.calculator) dl"),false);
    await page.click(".reset-sum");
    assert.ok(await page.isVisible(".card:has(.calculator) dl"));
    await page.click(".calculator summary");
    assert.match(await page.innerText(".calculator output"), /450\sсомони/);
    await page.goto(base+"stars.html");
    assert.equal(await page.locator(".copy-command").count(),3);
    await page.locator("main details").evaluateAll(rows=>rows.forEach(row=>row.open=true));
    await check("Stars help");
    for (const [topic,expected] of [["debit",/paysupport/],["credit",/сервис покупки/],["stars",/paysupport/]]) {
      await page.locator("main details").evaluateAll(rows=>rows.forEach(row=>row.open=true));
      await page.click('[href="contacts.html?topic='+topic+'"]');
      await page.waitForSelector("#topic");
      assert.match(await page.innerText("#support-hint"),expected);
      assert.equal(await page.isVisible(".card .btn"),topic !== "credit");
      if (topic !== "credit") {
        assert.equal(await page.getAttribute(".card .btn","href"),"https://t.me/sologram_crm_bot");
        assert.ok(await page.isVisible("#support-person"));
        await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async text=>window.copied=text}}));
        await page.click("#support-hint button");
        assert.equal(await page.evaluate(()=>window.copied),"/paysupport");
      }
      await page.goBack();
    }
    // Start the shared-link journey with a fresh country default, not the last demo selection.
    await page.goto(base);
    assert.match(await page.innerText("#case-selection"), /Аренда/);
    await page.click("#case-selection button");
    await page.goto(base+"for-sales.html?country=kz");
    await page.waitForSelector(".demo-country");
    await page.goto(base+"for-rent.html?demo=rent&country=ge");
    for (let i=0;i<4;i++) await page.locator(".demo-screen button").first().click();
    assert.match(await page.innerText("#demo .takeaway"), /Залог 100\s₾/);
    assert.match(await page.innerText("#demo .pending"), /160\s₾/);
    assert.doesNotMatch(await page.innerText("#demo .item-line"), /240/);
    await closeDemo();
    await page.goto(base);
    assert.match(await page.innerText("#case-selection"), /Казахстан.*Продажи/);
    console.log("PASS", engine.name(), "return navigation, shared search, calculator and time zones");
    // Continue each country example without mixing its currency or deposit.
    for (const code of ["by","ru","kz","uz","kg","tj","am","az","md","ge"]) {
      await page.goto(base + "country-" + code + ".html");
      const [price,paid,balance] = await page.locator(".card dl dd").allTextContents();
      await page.click('[href*="?country="]');
      await page.locator("#demo").waitFor({state:"attached"});
      const start = page.locator("[data-demo]");
      await start.click();
      await page.locator("#demo[open]").waitFor();
      const actions = page.locator(".demo-screen button");
      for (let i=0; i<4; i++) await actions.first().click();
      const summary = await page.innerText(".demo-screen");
      const clean = text => text.replace(/\s/g," ");
      for (const amount of [price,paid,balance]) assert.ok(clean(summary).includes(clean(amount)), code + summary);
      assert.match(summary,/Предоплата отмечена/);
      await page.click(".demo-back");
      await actions.last().click();
      assert.match(await page.innerText(".demo-screen"),/Оплачено полностью/);
      await page.goBack();
      assert.ok(!await page.isVisible("#demo"));
    }
    await page.goto(base);
    assert.ok(await page.isVisible("#case-rent"));
    await page.click("#case-selection button");
    await page.click('[aria-controls="case-rent"]');
    assert.ok(await page.isVisible("#slide-rental"));
    assert.equal(await page.getAttribute("#first-guide","href"),"guide.html#start-rental");
    await page.click(".preview");
    await page.selectOption("#demo select","cakes");
    await closeDemo();
    await page.reload();
    await page.click(".preview");
    assert.equal(await page.inputValue("#demo select"),"cakes");
    await closeDemo();
    await page.goto(base + "guide.html");
    assert.equal(await page.getAttribute(".guide-start li:first-child","data-case"),"cakes");
    await page.goto(base + "?demo=repair&country=tj");
    assert.equal(await page.inputValue("#demo select"), "repair");
    await closeDemo();
    await page.goto(base);
    await page.click("#case-selection button");
    await page.click('[aria-controls="import-start"]');
    assert.ok(await page.isVisible("#import-start a[download]"));
    assert.equal(await page.innerText(".csv-fields"),"Имя · Телефон · Email");
    for (const term of ["цена","стоимость","сколько стоит","карта","без карты","самозапись","отменить подписку","отключить продление","эксель","перенос базы","возврат","предоплата","аванс","сотрудники","команда","налоги","Stars"]) {
      await page.fill("#faq-query",term);
      assert.ok(await page.locator(".faq-links a").count(),term);
    }
    await page.goto(base + "guide.html");
    for (const [q,hash] of [["эксель","guide-import"],["как отменить подписку","guide-cancel-renewal"],["возврат","guide-stars-refund"]]) {
      await page.fill("#query",q);
      await page.press("#query","Enter");
      assert.equal(new URL(page.url()).hash,"#" + hash);
      await page.click(".guide-back");
      assert.equal(await page.inputValue("#query"),q);
    }
    await page.locator(".guide-shot summary").first().click();
    await page.locator(".guide-shot a").first().click();
    await page.click("#viewer .zoom");
    assert.ok(await page.isVisible("#viewer.large"));
    await page.click("#viewer button");
    await page.goto(base + "contacts.html");
    await page.selectOption("#topic","2");
    assert.match(await page.innerText("#support-hint"),/paysupport/);
    assert.equal(await page.getAttribute(".card .btn","href"),"https://t.me/sologram_crm_bot");
    await page.selectOption("#topic","0");
    assert.ok(!await page.isVisible("#support-person"));
    assert.match(await page.getAttribute(".card .btn","href"),/^https:\/\/t.me\/AuthMatrix\?text=/);
    await check("task journeys");
    console.log("PASS", engine.name(), "task journeys");
    await page.setViewportSize({width:320,height:680});
    await page.goto(base);
    await page.click('[aria-controls="case-sales"]');
    await page.reload();
    assert.ok(await page.isVisible("#case-sales"));
    assert.ok(await page.locator('[aria-controls="case-sales"]').evaluate(button => {
      const item = button.getBoundingClientRect();
      const strip = button.parentElement.getBoundingClientRect();
      return item.left >= strip.left - 1 && item.right <= strip.right + 1;
    }));
    await page.click("#case-selection button");
    assert.ok(await page.isVisible("#case-beauty"));
    await page.evaluate(() => {
      window.events = [];
      window.ym = (...args) => window.events.push(args[2]);
    });
    await page.click(".preview");
    await closeDemo();
    assert.deepEqual(await page.evaluate(()=>window.events),[]);
    await page.click("#cookies");
    await page.click(".sg-cookie .y");
    await page.click(".preview");
    await closeDemo();
    await page.waitForFunction(() => window.events.includes("demo_exit"));
    const goals = await page.evaluate(()=>window.events);
    assert.ok(goals.includes("demo_start") && goals.includes("demo_step") && goals.includes("demo_exit"));
    await page.click("#cookies");
    await page.click(".sg-cookie .n");
    await page.waitForLoadState();
    await page.clock.install({time:new Date(2026,11,30,12)});
    await page.click(".preview");
    await page.locator(".demo-screen button").first().click();
    assert.match(await page.textContent(".demo-date"), /1 января 2027/);
    await closeDemo();
    for (const width of [320, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(base);
      await page.clock.runFor(6200);
      assert.equal(await page.textContent("#receipts"), "570 Br");
      await page.click("#play");
      const samples = new Set();
      const bounds = await page.locator(".result").boundingBox();
      for (let i = 0; i < 10; i++) {
        samples.add(await page.textContent("#receipts"));
        assert.ok(await page.locator(".sample").evaluate((el) => el.scrollWidth <= el.clientWidth));
        assert.deepEqual(await page.locator(".result").boundingBox(), bounds);
        await page.clock.runFor(6000);
      }
      assert.equal(samples.size, 10);
      await page.click("#play");
      const stopped = await page.textContent(".showcase");
      await page.clock.runFor(9000);
      assert.equal(await page.textContent(".showcase"), stopped);
    }
    console.log("PASS", engine.name(), "receipt samples and pause");
  } finally {
    await browser.close();
  }
}
server.close();
