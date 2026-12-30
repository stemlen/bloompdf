/**
 * Makes the 1200x630 pictures shown when a page is shared, from the guides' own
 * screenshots. Run after changing a title or a screenshot: npm run guides:share
 */
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public/og");
mkdirSync(outDir, { recursive: true });
const data = (path, type) => `data:${type};base64,${readFileSync(join(root, path)).toString("base64")}`;

// Reads the pages Next has built, so titles always match the site.
const out = join(root, "out");

const decode = (s) => s.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const guides = readdirSync(join(out, "blog")).filter((f) => f.endsWith(".html")).map((f) => {
  const html = readFileSync(join(out, "blog", f), "utf8");
  const pictures = [...html.matchAll(/<img[^>]+src="\/guides\/([a-z0-9-]+)\.webp"/g)].map((m) => m[1]);
  return { name: f.replace(".html", ""), title: decode(html.match(/<h1[^>]*>(.*?)<\/h1>/s)[1]), picture: pictures[1] ?? pictures[0] };
});
const pages = [
  { name: "home", title: "Free AI PDF editor and PDF tools", picture: "ai-rewrite" },
  { name: "ai-pdf-editor", title: "Free AI PDF editor", picture: "ai-rewrite" },
  { name: "guides", title: "PDF guides, step by step, with pictures", picture: "edit-text-type" },
  ...guides,
].filter((p) => !process.argv[2] || process.argv.slice(2).includes(p.name));

const logo = data("public/brand/bloompdf-logo.png", "image/png");
const font = data("src/fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2", "font/woff2");
const browser = await chromium.launch();

async function work(queue) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (let p; (p = queue.shift()); ) {
    const phone = p.name.includes("phone") && p.picture;
    const size = p.picture ? (p.title.length > 46 ? 50 : 60) : 76;
    await page.setContent(`<style>
      @font-face { font-family: A; src: url(${font}); font-weight: 200 800; }
      * { margin: 0; box-sizing: border-box; }
      body { width: 1200px; height: 630px; background: #fff; font-family: A; color: #1d1a1b; position: relative; overflow: hidden; border-top: 12px solid #BE1E4B; }
      .text { position: absolute; left: 64px; top: 56px; bottom: 56px; width: ${p.picture ? 500 : 1000}px; display: flex; flex-direction: column; justify-content: space-between; }
      h1 { font-size: ${size}px; line-height: 1.1; letter-spacing: -.02em; font-weight: 700; text-wrap: balance; }
      .logo { height: 56px; align-self: flex-start; }
      .shot { position: absolute; border: 1px solid #cfc8ca; border-radius: 12px; }
      .wide { left: 620px; top: 70px; height: 620px; }
      .tall { left: 760px; top: 60px; width: 320px; }
    </style><div class="text"><h1></h1><img class="logo" src="${logo}"></div>${p.picture ? `<img class="shot ${phone ? "tall" : "wide"}" src="${data(`public/guides/${p.picture}.webp`, "image/webp")}">` : ""}`);
    await page.locator("h1").evaluate((el, t) => (el.textContent = t), p.title);
    await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
    await sharp(await page.screenshot()).jpeg({ quality: 82, mozjpeg: true }).toFile(join(outDir, `${p.name}.jpg`));
  }
}
const total = pages.length;
await Promise.all([1, 2, 3, 4].map(() => work(pages)));
await browser.close();
console.log(`${total} share pictures in public/og`);
