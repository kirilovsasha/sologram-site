// Run from the site root with Playwright and its Chromium browser installed.
import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const source = await readFile("img/logo.svg");
  await page.evaluate(async src => {
    const image = new Image();
    image.src = src;
    await image.decode();
    const master = document.createElement("canvas");
    master.width = master.height = 1024;
    master.getContext("2d").drawImage(image, 0, 0, 1024, 1024);
    window.logo = master;
  }, "data:image/svg+xml;base64," + source.toString("base64"));

  async function render(size, rounded = false, format = "png") {
    const data = await page.evaluate(({size, rounded, format}) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      if (rounded) {
        ctx.roundRect(0, 0, size, size, size * 0.26);
        ctx.clip();
      }
      // Use all the available space in the browser tab. Keep the circular
      // crop margin for avatars and home screen icons.
      const inset = rounded ? -size * .065 : 0;
      ctx.drawImage(window.logo, inset, inset, size - inset * 2, size - inset * 2);
      return canvas.toDataURL("image/" + format, 1);
    }, {size, rounded, format});
    if (!data.startsWith("data:image/" + format + ";base64,")) throw Error("Unexpected image type");
    return Buffer.from(data.split(",")[1], "base64");
  }

  for (const size of [128, 256]) {
    await writeFile("img/logo-" + size + ".webp", await render(size, false, "webp"));
  }
  await writeFile("img/logo-512.png", await render(512));
  await writeFile("img/telegram-avatar.png", await render(1024));
  await writeFile("apple-touch-icon.png", await render(180));

  // ICO directory followed by one PNG per size.
  const sizes = [16, 32, 48];
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  const frames = [];
  let offset = header.length;
  for (const [i, size] of sizes.entries()) {
    const frame = await render(size, true);
    const entry = 6 + 16 * i;
    header[entry] = header[entry + 1] = size;
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(frame.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += frame.length;
    frames.push(frame);
    if (size === 48) await writeFile("favicon-48.png", frame);
  }
  await writeFile("favicon.ico", Buffer.concat([header, ...frames]));
} finally {
  await browser.close();
}
