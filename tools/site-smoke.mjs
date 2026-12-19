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
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(4000);
    page.setDefaultNavigationTimeout(15000);
    await page.route("https://**", (route) => route.abort());
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const check = async (label) => {
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll("body *")]
          .filter(
            (e) =>
              e.getBoundingClientRect().right > innerWidth + 1 && e.clientWidth && !e.closest(".flight,dialog"),
          )
          .map((e) => e.tagName + "." + e.className),
      );
      assert.deepEqual(bad, [], label + " overflow " + bad);
      assert.deepEqual(errors, []);
    };
    for (const width of [320, 360, 390, 430, 768, 820, 1024, 1100, 1440]) {
      await page.setViewportSize({ width, height: width < 390 ? 680 : 844 });
      await page.goto(base);
      if (await page.locator(".sg-cookie .n").count()) {
        await check("cookie");
        await page.locator(".sg-cookie .n").click();
      }
      await check("home " + width);
      await page.click(".preview");
      assert.ok(await page.isVisible("#demo"));
      assert.ok(await page.locator(".demo-screen .incoming").evaluate(node => {
        const color = getComputedStyle(node).color;
        return color === getComputedStyle(document.querySelector(".hero p")).color;
      }));
      await page.click(".demo-close");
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
        await page.locator(".sticky-cta").waitFor({ state: "hidden" });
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
              if (key === "rent") assert.ok(result.includes(width === 320 ? "240 ₾" : "360 ₾"));
              await actions.first().click();
              assert.equal(await page.locator("#demo progress").getAttribute("value"), "1");
              await page.click(".demo-close");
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
        const close = page.locator("dialog[open] button");
        assert.ok(await close.evaluate(button => {
          const rgb = color => color.match(/\d+/g).slice(0,3).map(Number);
          const foreground = rgb(getComputedStyle(button).color);
          const surface = rgb(getComputedStyle(button.closest("dialog")).backgroundColor);
          return foreground.every((value, i) => value - surface[i] > 120);
        }), "White screenshot controls need a dark surface");
        await close.click();
        await page.click(".preview");
        assert.ok(await page.locator(".demo-screen .incoming").evaluate(node =>
          getComputedStyle(node).color === getComputedStyle(document.querySelector(".hero p")).color));
        await page.click(".demo-close");
        const pages = await page.locator('a[href^="country-"], a[href^="for-"], a[href="stars.html"]').evaluateAll(links => links.map(a=>a.href));
        assert.equal(new Set(pages).size,21);
        if (width === 320) {
          for (const url of pages) {
            await page.goto(url);
            assert.equal(await page.getAttribute("html","data-theme"),"dark");
            if (url.includes("country-")) {
              assert.ok(await page.isVisible("#city-time"));
              assert.match(await page.innerText(".city"), /\d{1,2}:\d{2}/);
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
        for (const hash of targets) assert.equal(await page.locator(hash).count(), 1, hash);
        for (const q of ["чистой базы", "импорт", "Stars", "закрыть бизнес", "абонемент"]) {
          await page.fill("#query", q);
          assert.ok(await page.locator("#matches a").count(), q);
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
    await page.goto(base);
    await page.evaluate(() => {
      window.events = [];
      window.ym = (...args) => window.events.push(args[2]);
    });
    await page.click(".preview");
    await page.click(".demo-close");
    assert.deepEqual(await page.evaluate(()=>window.events),[]);
    await page.click("#cookies");
    await page.click(".sg-cookie .y");
    await page.click(".preview");
    await page.click(".demo-close");
    assert.ok((await page.evaluate(()=>window.events)).includes("demo_start"));
    await page.click("#cookies");
    await page.click(".sg-cookie .n");
    await page.waitForLoadState();
    await page.clock.install();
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
