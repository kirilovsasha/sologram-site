// Run from the site root with Playwright and its Chromium browser installed.
import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const source = await readFile("img/logo.svg", "utf8");
  // For print and small icons the unpainted gap defines the fold.
  const variants = await page.evaluate(svg => {
    function flat(ink) {
      const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
      const plane = doc.querySelector(".sg-plane");
      const ribbon = doc.querySelector("g > path");
      const wing = plane.lastElementChild;
      doc.querySelector("#sg-wing").remove();
      doc.querySelector("#sg-ribbon").remove();
      ribbon.setAttribute("fill", ink || "#F4FDFF");
      plane.firstElementChild.setAttribute("fill", ink || "#F4FDFF");
      plane.children[1].remove();
      wing.setAttribute("d", "M84 17 55 34 72 43Z");
      wing.setAttribute("fill", ink || "#76E5FF");
      if (ink) {
        // A single ink pass avoids color seams where the wing meets the ribbon.
        const contours = [...doc.querySelectorAll("path")].map(path => path.getAttribute("d"));
        ribbon.setAttribute("d", contours.join(" "));
        plane.remove();
        doc.querySelector("defs").remove();
        doc.querySelector("rect").remove();
      } else {
        doc.querySelector("rect").setAttribute("rx", "24");
        doc.querySelector("g").setAttribute("transform", "translate(-3 -3) scale(1.06)");
      }
      return new XMLSerializer().serializeToString(doc.documentElement).replace(/^ +\n/gm, "");
    }
    return { small:flat(), navy:flat("#0C2145"), white:flat("#FFFFFF") };
  }, source);

  for (const [name, svg] of Object.entries({ full:source, ...variants })) {
    if (name !== "full") await writeFile("img/logo-" + name + ".svg", svg + "\n");
    await page.evaluate(async ({name, src}) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      const master = document.createElement("canvas");
      master.width = master.height = 1024;
      master.getContext("2d").drawImage(image, 0, 0, 1024, 1024);
      window.logos ??= {};
      window.logos[name] = master;
    }, {name, src:"data:image/svg+xml;base64," + Buffer.from(svg).toString("base64")});
  }

  async function render(size, variant = "full", format = "png") {
    const data = await page.evaluate(({size, variant, format}) => {
      const rounded = variant === "tab";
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
      ctx.drawImage(window.logos[rounded ? "full" : variant], inset, inset, size - inset * 2, size - inset * 2);
      return canvas.toDataURL("image/" + format, 1);
    }, {size, variant, format});
    if (!data.startsWith("data:image/" + format + ";base64,")) throw Error("Unexpected image type");
    return Buffer.from(data.split(",")[1], "base64");
  }

  for (const size of [128, 256]) {
    await writeFile("img/logo-" + size + ".webp", await render(size, "full", "webp"));
  }
  await writeFile("img/mark-640.webp", await render(640, "full", "webp"));
  await writeFile("img/logo-512.png", await render(512));
  await writeFile("img/telegram-avatar.png", await render(1024));
  await writeFile("apple-touch-icon.png", await render(180));

  for (const ink of ["navy", "white"]) {
    await writeFile("img/logo-" + ink + ".png", await render(1024, ink));
  }

  // ICO directory followed by one PNG per size.
  const sizes = [16, 24, 32, 48];
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  const frames = [];
  let offset = header.length;
  for (const [i, size] of sizes.entries()) {
    const frame = await render(size, size <= 24 ? "small" : "tab");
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
