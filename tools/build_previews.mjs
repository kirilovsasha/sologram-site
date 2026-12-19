// Run from the site root with Playwright and its Chromium browser installed.
import { chromium } from "playwright";
import { mkdir, readdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

await mkdir("img/previews", { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion:"reduce" });
  await page.addInitScript(() => {
    localStorage.setItem("sg_cookie_consent", "no");
    localStorage.setItem("sg_theme", "light");
  });
  await page.goto(pathToFileURL(resolve("index.html")).href);
  await page.evaluate(() => {
    const brand = document.querySelector(".brand");
    document.querySelector(".intro").prepend(brand);
  });
  await page.addStyleTag({content:`
    header,main>section:not(.hero),footer,.actions,.country-link,#play,.theme-toggle{display:none!important}
    .hero{height:630px;padding-top:35px}
    .intro .brand{font-size:32px;gap:14px;margin-bottom:38px}
    .intro .brand img{width:52px;height:52px;border-radius:15px}
    .hero p{margin-bottom:28px}
    .perks{font-size:18px}
    .flight{inset:-2% -7% 0 -12%}
  `});
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll(".hero img")].map(img => img.decode()));
  });
  await page.screenshot({path:"og.png"});
  for (const file of (await readdir(".")).filter(name => /^for-.*\.html$/.test(name))) {
    await page.goto(pathToFileURL(resolve(file)).href);
    await page.evaluate(() => {
      const pick = selector => document.querySelector(selector);
      const brand = pick(".brand");
      const title = pick("h1");
      const description = pick(".business-intro h2");
      const icon = pick(".business-intro img");
      const screen = pick(".walkthrough img");
      const copy = document.createElement("main");
      copy.append(brand, title, description);
      document.body.replaceChildren(copy, screen, icon);
    });
    await page.addStyleTag({content:`
      body{background:url(img/sky.svg) center bottom/100% 55% no-repeat,radial-gradient(circle at 82% 45%,#9ecfff,#eaf5ff 54%,#fff);width:1200px;height:630px;position:relative}
      main{width:725px;padding:92px 0 0 68px}
      .brand{font-size:30px;gap:16px}
      .brand img{width:58px;height:58px}
      h1{font:700 62px/1.1 Onest;color:#105ecf;letter-spacing:-.04em;margin:60px 0 28px;text-wrap:balance}
      h2{color:#0c2145;font:600 35px/1.22 Onest;text-wrap:balance;margin:0}
      body>img:first-of-type{position:absolute;right:114px;top:50px;width:263px;height:auto;transform:rotate(5deg);border:8px solid #142b48;border-radius:36px;box-shadow:0 24px 50px #264e903d}
      body>img:last-of-type{position:absolute;right:18px;top:350px;width:192px;height:auto}
    `});
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(img => img.decode()));
      if (document.querySelector("main").getBoundingClientRect().bottom > 610) throw Error("Preview copy overflow");
    });
    await page.screenshot({path:"img/previews/" + file.replace(".html",".jpg"), quality:91, type:"jpeg"});
  }
} finally {
  await browser.close();
}
