import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { blogPosts, getGuideForTool } from "../src/lib/blogPosts";
import { tools } from "../src/lib/tools";

const root = join(__dirname, "..");
const out = join(root, "out");
const guides = blogPosts.filter((p) => p.answer);

/** Every page of the built site, by address. */
const pages = new Map<string, string>();
for (const dir of ["", "blog", "tools"]) {
  for (const f of readdirSync(join(out, dir)).filter((f) => f.endsWith(".html") && f !== "404.html")) {
    pages.set(`/${dir ? `${dir}/` : ""}${f === "index.html" ? "" : f.replace(".html", "")}`, readFileSync(join(out, dir, f), "utf8"));
  }
}
const indexed = [...pages].filter(([path]) => path !== "/tools/edit-pdf");
const decode = (s = "") => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const pick = (html: string, re: RegExp) => decode(html.match(re)?.[1]);

test("every tool has a guide with pictures", () => {
  for (const tool of tools) {
    const guide = getGuideForTool(tool.slug);
    expect(guide, tool.slug).toBeTruthy();
    expect(guide!.steps!.some((s) => s.image), tool.slug).toBe(true);
  }
});

test("every guide picture exists, is described and is used", () => {
  const used = new Set<string>();
  for (const p of guides) {
    const inText = [...p.content.matchAll(/^!\[(.+)\]\((.+)\)$/gm)].map((m) => ({ alt: m[1], image: m[2] }));
    for (const s of [...(p.steps ?? []), ...inText]) {
      if (!s.image) continue;
      used.add(s.image);
      expect(existsSync(join(root, "public/guides", `${s.image}.webp`)), s.image).toBe(true);
      expect(s.alt?.length ?? 0, `${p.slug}: ${s.image}`).toBeGreaterThan(15);
    }
  }
  const all = readdirSync(join(root, "public/guides")).map((f) => f.replace(".webp", ""));
  expect(all.filter((n) => !used.has(n)), "pictures nobody sees").toEqual([]);
});

test("titles, descriptions, canonical links and share pictures", () => {
  const titles = new Map<string, string>();
  const problems: string[] = [];
  for (const [path, html] of indexed) {
    const title = pick(html, /<title>(.*?)<\/title>/);
    const description = pick(html, /<meta name="description" content="(.*?)"/);
    const canonical = pick(html, /<link rel="canonical" href="(.*?)"/);
    const image = pick(html, /<meta property="og:image" content="(.*?)"/);
    if (titles.has(title)) problems.push(`${path}: same title as ${titles.get(title)}`);
    titles.set(title, path);
    const own = !path.startsWith("/blog/") || guides.some((g) => path === `/blog/${g.slug}`);
    if (own && (title.length < 20 || title.length > 60)) problems.push(`${path}: title has ${title.length} characters`);
    if (own && (description.length < 110 || description.length > 160)) problems.push(`${path}: description has ${description.length} characters`);
    if (canonical !== `https://bloompdf.app${path === "/" ? "" : path}`) problems.push(`${path}: canonical is ${canonical}`);
    if (!existsSync(join(out, image.replace("https://bloompdf.app", "")))) problems.push(`${path}: share picture ${image} is missing`);
    if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) problems.push(`${path}: needs exactly one h1`);
  }
  expect(problems).toEqual([]);
});

test("structured data is valid and matches the page", () => {
  for (const g of guides) {
    const html = pages.get(`/blog/${g.slug}`)!;
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const graph = blocks.flatMap((b) => b["@graph"] ?? [b]);
    const types = graph.map((n) => n["@type"]);
    expect(types, g.slug).toEqual(expect.arrayContaining(["BlogPosting", "BreadcrumbList", "FAQPage"]));
    if (g.steps) expect(graph.find((n) => n["@type"] === "HowTo").step, g.slug).toHaveLength(g.steps.length);
    const text = decode(html.replace(/<script[\s\S]*?<\/script>/g, ""));
    for (const f of g.faqs!) expect(text, g.slug).toContain(f.a);
  }
});

test("our editor is called the AI PDF editor, and pages about it say what the AI is sent", () => {
  const wrong: string[] = [];
  for (const [path, html] of indexed) {
    const text = decode(html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " "));
    for (const m of text.matchAll(/(?:BloomPDF|Open the|in the|our) PDF editor\b|BloomPDF editor\b/gi)) wrong.push(`${path}: ${text.slice(m.index - 20, m.index + 40)}`);
  }
  expect(wrong).toEqual([]);
  for (const path of ["/", "/ai-pdf-editor", "/privacy-policy", "/blog/is-it-safe-to-use-ai-on-a-pdf"]) expect(pages.get(path), path).toMatch(/text of the pages (it|the AI) reads/);
  for (const g of blogPosts.filter((p) => p.category === "Use AI on a PDF")) expect(pages.get(`/blog/${g.slug}`), g.slug).toMatch(/sent|Sarvam|is-it-safe-to-use-ai-on-a-pdf/);
});

test("the AI PDF editor page is accessible, fits a phone and opens the editor", async ({ page }) => {
  for (const theme of ["light", "dark"]) {
    await page.goto("/ai-pdf-editor");
    await page.evaluate((t) => localStorage.setItem("theme", t), theme);
    await page.reload();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${theme}: ${v.id} ${v.nodes[0].target}`)).toEqual([]);
  }
  await expect(page.getByRole("link", { name: "Open the AI PDF editor" })).toHaveAttribute("href", "https://editor.bloompdf.app/");
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(376);
});

test("every link inside the site works", () => {
  const broken = new Set<string>();
  for (const [path, html] of indexed) {
    for (const [, raw] of html.matchAll(/<a[^>]+href="(\/[^"]*|#[^"]*)"/g)) {
      const [target, hash] = decode(raw).split("#");
      const to = (target || path).replace(/(.)\/$/, "$1");
      const page = pages.get(to);
      if (!page && !existsSync(join(out, to))) broken.add(`${path} -> ${raw}`);
      else if (hash && page && !page.includes(`id="${hash}"`)) broken.add(`${path} -> ${raw} (no such place on the page)`);
    }
  }
  expect([...broken]).toEqual([]);
});

test("every page can be reached from at least three others", () => {
  const links = new Map<string, number>();
  for (const [from, html] of indexed) {
    for (const to of new Set([...html.matchAll(/<a[^>]+href="(\/[^"#]*)/g)].map((m) => m[1]))) if (to !== from) links.set(to, (links.get(to) ?? 0) + 1);
  }
  expect(indexed.map(([p]) => p).filter((p) => (links.get(p) ?? 0) < 3)).toEqual([]);
  const all = pages.get("/all-pages")!;
  expect(indexed.map(([p]) => p).filter((p) => p !== "/all-pages" && !all.includes(`href="${p}"`))).toEqual([]);
});

test("sitemap, feed and llms.txt list every page that exists", () => {
  const map = [...readFileSync(join(out, "sitemap.xml"), "utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].replace("https://bloompdf.app", "") || "/");
  expect([...map].sort()).toEqual(indexed.map(([p]) => p).sort());
  const llms = readFileSync(join(out, "llms.txt"), "utf8");
  const feed = readFileSync(join(out, "feed.xml"), "utf8");
  for (const p of blogPosts) {
    expect(llms).toContain(`/blog/${p.slug})`);
    expect(feed).toContain(`/blog/${p.slug}</link>`);
  }
});

for (const theme of ["light", "dark"] as const) {
  test(`guides are accessible (${theme})`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    for (const slug of ["best-ai-pdf-editors-2027", "how-to-edit-a-pdf-with-ai", "how-to-edit-a-pdf", "how-to-edit-a-pdf-on-your-phone"]) {
      await page.goto(`/blog/${slug}`);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${slug}: ${v.id} ${v.nodes[0].target}`)).toEqual([]);
    }
  });
}

test("guide fits a phone and its pictures load", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const slug of ["best-ai-pdf-editors-2027", "ai-prompts-for-pdf-editing", "how-to-edit-a-pdf", "how-to-edit-a-pdf-on-your-phone", "how-to-convert-markdown-to-pdf"]) {
    await page.goto(`/blog/${slug}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), slug).toBeLessThanOrEqual(376);
    for (const img of await page.locator("main img").all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth), { message: slug }).toBeGreaterThan(0);
    }
  }
});
