// Takes the step-by-step pictures used in the guides (public/guides), by doing
// each task for real: the tools on the built site, and the PDF editor on
// editor.bloompdf.app. A ring marks the control each step talks about.
//
// Run: npm run build && npm run guides:images            (everything)
//      npm run guides:images -- merge-pdf edit-text       (only these)
// Set EDITOR_URL to use another copy of the editor.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "@playwright/test";
import sharp from "sharp";
import * as S from "./sample-docs.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "guides");
const manifestPath = join(root, "src", "lib", "guides", "images.json");
const tmp = mkdtempSync(join(tmpdir(), "bloom-guides-"));
mkdirSync(out, { recursive: true });
mkdirSync(dirname(manifestPath), { recursive: true });
const PORT = 4198;
const EDITOR = globalThis.process.env.EDITOR_URL ?? "https://editor.bloompdf.app";
const only = globalThis.process.argv.slice(2);
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : {};

const file = (name, data) => { const p = join(tmp, name); writeFileSync(p, data); return p; };
const F = {
  report: file("Trail report 2026.pdf", await S.report(3, false)),
  big: file("Trail report with photos.pdf", await S.report(3, true)),
  long: file("Trail report draft.pdf", await S.report(8, false)),
  form: file("Room booking.pdf", await S.formPdf()),
  agreement: file("Studio agreement.pdf", await S.agreementPdf()),
  prices: file("Plant sale 2027.pdf", await S.pricesPdf()),
  scan: file("Garden club notes.pdf", await S.scannedPdf()),
  photo: file("Notes on the table.jpg", await S.paperPhoto()),
  sideways: file("Sideways pages.pdf", await S.sidewaysPdf()),
  damaged: file("Damaged report.pdf", await S.damagedPdf()),
  docx: file("Spring programme.docx", await S.letterDocx()),
  xlsx: file("Trail budget.xlsx", await S.budgetXlsx()),
  pptx: file("Volunteer day.pptx", await S.slidesPptx()),
  md: file("volunteer-day.md", S.NOTES_MD),
  txt: file("letter.txt", S.LETTER_TXT),
  html: file("lentil-soup.html", S.RECIPE_HTML),
  view1: file("Ridge at noon.jpg", await S.photo(0)),
  view2: file("Ridge at dusk.jpg", await S.photo(1)),
  view3: file("Meadow.jpg", await S.photo(2)),
  logo: join(root, "public", "logo.png"),
};

// ── Helpers ─────────────────────────────────────────────────────────────────
async function mark(page, target, pad = 6) {
  await page.evaluate(() => document.querySelectorAll("[data-guide-ring]").forEach((e) => e.remove()));
  if (!target) return;
  await target.scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  const b = await target.boundingBox();
  await page.evaluate(({ b, pad }) => {
    const d = document.createElement("div");
    d.dataset.guideRing = "";
    d.style.cssText = `position:absolute;left:${b.x + scrollX - pad}px;top:${b.y + scrollY - pad}px;width:${b.width + pad * 2}px;height:${b.height + pad * 2}px;border:3px solid #BE1E4B;border-radius:12px;box-shadow:0 0 0 2px #fff;z-index:2147483647;pointer-events:none;box-sizing:border-box`;
    document.body.append(d);
  }, { b, pad });
}

async function save(name, png, width = 1600) {
  const info = await sharp(png).resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toFile(join(out, `${name}.webp`));
  manifest[name] = [info.width, info.height];
  console.log("  ✓", name, `${info.width}×${info.height}`, `${Math.round(info.size / 1024)} KB`);
}

/** A picture of the tool on the page. */
async function shot(page, name, target, pad) {
  await mark(page, target, pad);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(500);
  await save(name, await page.getByTestId("tool-frame").screenshot());
  await mark(page, null);
}
/** A picture of the whole editor window. */
async function view(page, name, target, pad) {
  await mark(page, target, pad);
  await page.waitForTimeout(400);
  await save(name, await page.screenshot(), page.viewportSize().width < 600 ? 780 : 1600);
  await mark(page, null);
}

const btn = (page, name) => page.getByRole("button", { name, exact: typeof name === "string" }).first();
async function open(page, slug, files) {
  await page.goto(`http://localhost:${PORT}/tools/${slug}`);
  await page.locator('input[type="file"]').first().setInputFiles(files);
  await page.waitForTimeout(1800);
}
async function finish(page, name, run, done) {
  await run.click();
  await done.waitFor({ timeout: 90_000 });
  await page.waitForTimeout(900);
  const dl = page.getByTestId("download-btn").or(page.getByRole("button", { name: /^Download/ })).first();
  await shot(page, name, dl);
}
const card = (page) => page.getByTestId("result-card");
const process = (page) => page.getByTestId("process-btn");

async function edit(page, doc = F.report) {
  await page.goto(EDITOR);
  await page.locator('input[type="file"]').first().setInputFiles(doc);
  await page.waitForURL(/editor$/);
  await page.getByTestId("page-canvas").locator("canvas").first().waitFor();
  await page.waitForTimeout(1500);
}
const pick = async (page, id) => { await page.locator(`button[data-tool="${id}"]`).first().click(); await page.waitForTimeout(500); };
const canvas = (page) => page.getByTestId("page-canvas");
const panel = (page) => page.getByTestId("options-panel");
/** PDF coordinates (origin bottom left, A4) to a point on screen. */
async function at(page, x, y) {
  const b = await canvas(page).boundingBox();
  return [b.x + (x * b.width) / 595, b.y + ((842 - y) * b.height) / 842];
}
/** Something to ring that is only an area of the page. */
const area = async (page, x1, y1, x2, y2) => {
  const [a, b] = await at(page, x1, y1);
  const [c, d] = await at(page, x2, y2);
  return { scrollIntoViewIfNeeded: async () => {}, boundingBox: async () => ({ x: a, y: b, width: c - a, height: d - b }) };
};
const clickAt = async (page, x, y) => page.mouse.click(...(await at(page, x, y)));
async function drag(page, from, to, steps = 16) {
  await page.mouse.move(...(await at(page, ...from)));
  await page.mouse.down();
  await page.mouse.move(...(await at(page, ...to)), { steps });
  await page.mouse.up();
  await page.waitForTimeout(300);
}
const tool = (page, id) => page.locator(`button[data-tool="${id}"]`).first();
const downloadButton = (page) => page.getByTitle(/^Download original/);

// ── The tools ───────────────────────────────────────────────────────────────
const TOOLS = {
  async "merge-pdf"(p) {
    await open(p, "merge-pdf", [F.report, F.agreement, F.form]);
    await shot(p, "merge-pdf-order", btn(p, "Move Studio agreement.pdf later"));
    await finish(p, "merge-pdf-done", process(p), card(p));
  },
  async "split-pdf"(p) {
    await open(p, "split-pdf", F.long);
    await p.getByPlaceholder(/1-5/).or(p.getByLabel(/Pages for each new file/)).first().fill("1-3, 4-8");
    await shot(p, "split-pdf-ranges", p.getByPlaceholder(/1-5/).or(p.getByLabel(/Pages for each new file/)).first());
    await finish(p, "split-pdf-done", btn(p, "Split PDF"), p.getByText("Your PDF is split"));
  },
  async "remove-pages"(p) {
    await open(p, "remove-pages", F.long);
    await p.getByRole("checkbox").nth(1).click();
    await p.getByRole("checkbox").nth(4).click();
    await shot(p, "remove-pages-choose", p.getByRole("checkbox").nth(1));
    await finish(p, "remove-pages-done", btn(p, /^Remove 2 Pages/), p.getByText("The pages are gone"));
  },
  async "extract-pages"(p) {
    await open(p, "extract-pages", F.long);
    const range = p.getByRole("textbox").first();
    await range.fill("2, 5-6");
    await p.waitForTimeout(600);
    await shot(p, "extract-pages-choose", range);
    await finish(p, "extract-pages-done", btn(p, /^Extract \d+ Pages?/), p.getByText("Your pages are ready"));
  },
  async "organize-pdf"(p) {
    await open(p, "organize-pdf", F.long);
    await p.locator('img[alt="Page"]').nth(7).waitFor();
    await p.locator('img[alt="Page"] >> ..').nth(3).click();
    await shot(p, "organize-pdf-move", btn(p, "Earlier"));
    await finish(p, "organize-pdf-done", btn(p, "Save new PDF"), p.getByText("Your PDF is ready"));
  },
  async "scan-to-pdf"(p) {
    await p.goto(`http://localhost:${PORT}/tools/scan-to-pdf`);
    await p.getByText("find the edges and straighten").waitFor({ timeout: 90_000 });
    await p.locator('input[type="file"]').first().setInputFiles(F.photo);
    await p.waitForTimeout(6000);
    await shot(p, "scan-to-pdf-corners", null);
    await btn(p, "Clean up").click();
    await p.waitForTimeout(4000);
    await shot(p, "scan-to-pdf-clean", btn(p, "Clean up"));
  },
  async "compress-pdf"(p) {
    await open(p, "compress-pdf", F.big);
    await p.getByText(/about \d/).first().waitFor({ timeout: 30_000 });
    await shot(p, "compress-pdf-level", btn(p, /^Balanced/));
    await finish(p, "compress-pdf-done", process(p), card(p));
  },
  async "repair-pdf"(p) {
    await open(p, "repair-pdf", F.damaged);
    await p.getByText("What we found").waitFor({ timeout: 30_000 });
    await shot(p, "repair-pdf-check", btn(p, /^Quick repair/));
    await finish(p, "repair-pdf-done", btn(p, "Repair PDF"), p.getByText("Your PDF is repaired"));
  },
  async "ocr-pdf"(p) {
    await open(p, "ocr-pdf", F.scan);
    await shot(p, "ocr-pdf-language", btn(p, /English/));
    await finish(p, "ocr-pdf-done", btn(p, "Read the text"), p.getByText("Your text is ready"));
  },
  async "jpg-to-pdf"(p) {
    await open(p, "jpg-to-pdf", [F.view1, F.view2, F.view3]);
    await shot(p, "jpg-to-pdf-order", btn(p, "Move Ridge at dusk.jpg earlier"));
    await finish(p, "jpg-to-pdf-done", p.locator("#img-to-pdf-convert-btn"), p.locator("#img-to-pdf-download-btn"));
  },
  async "word-to-pdf"(p) {
    await open(p, "word-to-pdf", F.docx);
    await shot(p, "word-to-pdf-settings", process(p));
    await finish(p, "word-to-pdf-done", process(p), card(p));
  },
  async "powerpoint-to-pdf"(p) {
    await open(p, "powerpoint-to-pdf", F.pptx);
    await shot(p, "powerpoint-to-pdf-settings", btn(p, /^High/));
    await finish(p, "powerpoint-to-pdf-done", process(p), card(p));
  },
  async "excel-to-pdf"(p) {
    await open(p, "excel-to-pdf", F.xlsx);
    await shot(p, "excel-to-pdf-sheets", p.getByRole("switch", { name: /Fit columns/ }).or(p.getByText("Fit columns to page width")).first());
    await finish(p, "excel-to-pdf-done", process(p), card(p));
  },
  async "html-to-pdf"(p) {
    await open(p, "html-to-pdf", F.html);
    await shot(p, "html-to-pdf-preview", btn(p, "A4"));
    await finish(p, "html-to-pdf-done", process(p), card(p));
  },
  async "markdown-to-pdf"(p) {
    await open(p, "markdown-to-pdf", F.md);
    await shot(p, "markdown-to-pdf-write", p.getByLabel("Style"));
    await shot(p, "markdown-to-pdf-save", btn(p, "Download PDF"));
  },
  async "text-to-pdf"(p) {
    await open(p, "text-to-pdf", F.txt);
    await btn(p, "Serif").click();
    await shot(p, "text-to-pdf-style", btn(p, "Serif"));
    await finish(p, "text-to-pdf-done", process(p), card(p));
  },
  async "pdf-to-jpg"(p) {
    await open(p, "pdf-to-jpg", F.report);
    await shot(p, "pdf-to-jpg-format", btn(p, /^JPG/));
    await finish(p, "pdf-to-jpg-done", process(p), card(p));
  },
  async "pdf-to-word"(p) {
    await open(p, "pdf-to-word", F.agreement);
    await shot(p, "pdf-to-word-start", process(p));
    await finish(p, "pdf-to-word-done", process(p), card(p));
  },
  async "pdf-to-powerpoint"(p) {
    await open(p, "pdf-to-powerpoint", F.report);
    await shot(p, "pdf-to-powerpoint-quality", btn(p, "Standard"));
    await finish(p, "pdf-to-powerpoint-done", process(p), card(p));
  },
  async "pdf-to-excel"(p) {
    await open(p, "pdf-to-excel", F.prices);
    await shot(p, "pdf-to-excel-options", p.getByRole("switch", { name: /Convert numbers/ }).or(p.getByText("Convert numbers")).first());
    await finish(p, "pdf-to-excel-done", process(p), card(p));
  },
  async "pdf-to-pdfa"(p) {
    await open(p, "pdf-to-pdfa", F.agreement);
    await shot(p, "pdf-to-pdfa-level", btn(p, /^PDF\/A-2b/));
    await finish(p, "pdf-to-pdfa-done", process(p), card(p));
  },
  async "rotate-pdf"(p) {
    await open(p, "rotate-pdf", F.sideways);
    await btn(p, /^Selected/).click();
    await p.locator('[data-testid="tool-frame"] img').nth(1).click();
    await p.locator('[data-testid="tool-frame"] img').nth(3).click();
    await btn(p, "Turn right").click();
    await p.waitForTimeout(500);
    await shot(p, "rotate-pdf-turn", btn(p, "Turn right"));
    await finish(p, "rotate-pdf-done", btn(p, /^Rotate \d+ Pages?/), p.getByText("Your pages are turned"));
  },
  async "add-page-numbers"(p) {
    await open(p, "add-page-numbers", F.long);
    await p.getByLabel("What to print").fill("Page {n} of {total}");
    await btn(p, "Bottom centre").click();
    await p.waitForTimeout(800);
    await shot(p, "add-page-numbers-place", btn(p, "Bottom centre"));
    await finish(p, "add-page-numbers-done", btn(p, "Add Page Numbers"), p.getByText("Page numbers added"));
  },
  async "add-watermark"(p) {
    await open(p, "add-watermark", F.agreement);
    await p.getByLabel("Words").fill("DRAFT");
    await p.waitForTimeout(800);
    await shot(p, "add-watermark-words", p.getByLabel("Words"));
    await finish(p, "add-watermark-done", btn(p, "Add Watermark"), p.getByText("Watermark added"));
  },
  async "crop-pdf"(p) {
    await open(p, "crop-pdf", F.agreement);
    for (const side of ["top", "bottom", "left", "right"]) await p.getByLabel(`Trim from the ${side}, percent`).fill("6");
    await p.waitForTimeout(600);
    await shot(p, "crop-pdf-frame", p.getByLabel("Trim from the top, percent"));
    await finish(p, "crop-pdf-done", btn(p, "Crop PDF"), p.getByText("Your PDF is cropped"));
  },
  async "pdf-forms"(p) {
    await open(p, "pdf-forms", F.form);
    await p.getByTestId("field-full_name").fill("Amara Osei");
    await p.getByTestId("field-phone").fill("555 0142");
    await p.getByTestId("field-date_needed").fill("Saturday 14 March");
    await p.getByLabel("Room", { exact: true }).selectOption("Garden room");
    await p.getByLabel("Chairs").check();
    await shot(p, "pdf-forms-fill", p.getByTestId("field-full_name"));
    await btn(p, "Type").click();
    await p.getByLabel("Typed signature").fill("Amara Osei");
    await btn(p, /Place signature/).click();
    const box = await p.getByAltText("Page 1").boundingBox();
    await p.getByAltText("Page 1").click({ position: { x: box.width * 0.46, y: box.height * 0.67 } });
    await shot(p, "pdf-forms-sign", p.getByLabel("Typed signature"));
    await finish(p, "pdf-forms-done", process(p), card(p));
  },
  async "protect-pdf"(p) {
    await open(p, "protect-pdf", F.agreement);
    await p.getByTestId("password").fill("a-long-sample-phrase");
    await p.getByTestId("password-confirm").fill("a-long-sample-phrase");
    await shot(p, "protect-pdf-password", p.getByTestId("password"));
    await process(p).click();
    await card(p).waitFor();
    const [dl] = await Promise.all([p.waitForEvent("download"), p.getByTestId("download-btn").click()]);
    const locked = join(tmp, "Studio agreement locked.pdf");
    await dl.saveAs(locked);
    await shot(p, "protect-pdf-done", p.getByTestId("download-btn"));
    await open(p, "unlock-pdf", locked);
    await p.getByTestId("password").fill("a-long-sample-phrase");
    await shot(p, "unlock-pdf-password", p.getByTestId("password"));
    await finish(p, "unlock-pdf-done", process(p), card(p));
  },
};

// ── The PDF editor ──────────────────────────────────────────────────────────
const TITLE = [120, 770];
async function signature(p) {
  await pick(p, "sign");
  await btn(p, "Create signature").click();
  const d = p.getByRole("dialog", { name: "Create signature" });
  await d.getByRole("button", { name: "Type", exact: true }).click();
  await d.getByPlaceholder("Type your name").fill("Amara Osei");
  await p.waitForTimeout(600);
  return d;
}
const EDITOR_SHOTS = {
  async "edit-pdf"(p) {
    await p.goto(EDITOR);
    await p.waitForTimeout(800);
    await view(p, "edit-pdf-start", p.getByText("Choose a PDF", { exact: true }).last());
    await edit(p);
    await view(p, "edit-pdf-toolbar", p.getByRole("toolbar").first().or(tool(p, "text")).first());
    await clickAt(p, ...TITLE);
    await p.getByLabel("Edit line").waitFor();
    await p.keyboard.press("ControlOrMeta+a");
    await p.keyboard.type("Trail report 2027");
    await p.keyboard.press("Enter");
    await p.waitForTimeout(800);
    await view(p, "edit-pdf-download", downloadButton(p));
  },
  async "edit-text"(p) {
    await edit(p);
    await clickAt(p, ...TITLE);
    await p.getByLabel("Edit line").waitFor();
    await view(p, "edit-text-click", p.getByLabel("Edit line"));
    await p.keyboard.press("ControlOrMeta+a");
    await p.keyboard.type("Trail report 2027");
    await view(p, "edit-text-type", p.getByLabel("Edit line"));
    await p.keyboard.press("Enter");
    await p.waitForTimeout(700);
    await view(p, "edit-text-done", btn(p, "Undo"));
  },
  async "change-font"(p) {
    await edit(p, F.agreement);
    await clickAt(p, 120, 770);
    await p.getByLabel("Edit line").waitFor();
    await p.keyboard.press("ControlOrMeta+a");
    await view(p, "change-font-options", panel(p).locator("select").first());
    await panel(p).locator("select").first().selectOption("Times New Roman");
    await p.getByLabel("Size", { exact: true }).fill("30");
    await btn(p, "Text color #3B82F6").click();
    await view(p, "change-font-color", btn(p, "Text color #3B82F6"));
    await p.getByLabel("Edit line").focus();
    await p.keyboard.press("Enter");
    await p.waitForTimeout(700);
    await view(p, "change-font-done", null);
  },
  async "add-text"(p) {
    await edit(p, F.agreement);
    await pick(p, "addtext");
    await clickAt(p, 60, 272);
    const box = p.getByTestId("text-box-input");
    await box.fill("5. Extras\nParking space 12 is included.");
    await view(p, "add-text-box", box);
    await btn(p, "Bold").click();
    await view(p, "add-text-style", btn(p, "Bold"));
    await canvas(p).click({ position: { x: 20, y: 20 } });
    await view(p, "add-text-done", p.getByTestId("text-box-preview").first());
  },
  async "add-image"(p) {
    await edit(p, F.agreement);
    await view(p, "add-image-button", btn(p, "Add image"));
    await p.locator('input[type=file][accept="image/*"]').first().setInputFiles(F.logo);
    const img = p.locator('img[alt="floating"]');
    await img.waitFor();
    await p.waitForTimeout(600);
    const b = await img.boundingBox();
    const [x, y] = await at(p, 480, 740);
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await p.mouse.down();
    await p.mouse.move(x, y, { steps: 12 });
    await p.mouse.up();
    await p.waitForTimeout(500);
    await view(p, "add-image-place", img, 14);
  },
  async "replace-image"(p) {
    await edit(p);
    await clickAt(p, 300, 580);
    await p.getByText("Image Properties").waitFor();
    await view(p, "replace-image-select", btn(p, "Replace Image"));
    const [ch] = await Promise.all([p.waitForEvent("filechooser"), btn(p, "Replace Image").click()]);
    await ch.setFiles(F.view2);
    await p.waitForTimeout(1800);
    await view(p, "replace-image-done", null);
    await clickAt(p, 300, 580);
    await btn(p, "Delete (Save to Bin)").click();
    await p.waitForTimeout(1200);
    await view(p, "replace-image-bin", btn(p, "Restore"));
  },
  async highlight(p) {
    await edit(p);
    await pick(p, "highlight");
    await view(p, "highlight-tool", tool(p, "highlight"));
    await clickAt(p, 200, 403);
    await clickAt(p, 200, 386);
    await p.waitForTimeout(700);
    await view(p, "highlight-done", null);
  },
  async draw(p) {
    await edit(p);
    await pick(p, "draw");
    await p.getByTitle("Arrow", { exact: true }).click();
    await view(p, "draw-shapes", p.getByTitle("Arrow", { exact: true }));
    await drag(p, [290, 700], [372, 650]);
    await p.getByTitle("Rectangle", { exact: true }).click();
    await drag(p, [50, 418], [545, 341]);
    await view(p, "draw-done", null);
    await pick(p, "erase");
    await view(p, "draw-erase", tool(p, "erase"));
  },
  async sign(p) {
    await edit(p, F.agreement);
    const d = await signature(p);
    await view(p, "sign-create", d.getByPlaceholder("Type your name"));
    await d.getByRole("button", { name: "Save to library" }).click();
    await p.waitForTimeout(700);
    const c = panel(p).locator("[draggable=true]").first();
    await view(p, "sign-library", c);
    const b = await canvas(p).boundingBox();
    await canvas(p).evaluate((e) => { let n = e.parentElement; while (n) { n.scrollTop = 1e5; n = n.parentElement; } });
    await p.waitForTimeout(400);
    await p.mouse.click(...(await at(p, 150, 112)));
    await p.waitForTimeout(600);
    if (!(await canvas(p).getByRole("img", { name: "Signature" }).count())) await c.dragTo(canvas(p), { targetPosition: { x: b.width * 0.25, y: b.height * 0.86 } });
    await p.waitForTimeout(600);
    await view(p, "sign-placed", canvas(p).getByRole("img", { name: "Signature" }), 12);
  },
  async link(p) {
    await edit(p, F.agreement);
    await clickAt(p, 210, 727);
    await p.getByLabel("Edit line").waitFor();
    await p.keyboard.press("ControlOrMeta+a");
    await view(p, "link-select", btn(p, "Add Link to Selection"));
    await btn(p, "Add Link to Selection").click();
    await p.getByPlaceholder("https://example.com").fill("https://example.com/alder-bridge");
    await view(p, "link-address", p.getByPlaceholder("https://example.com"));
    await btn(p, "Save").click();
    await p.waitForTimeout(800);
  },
  async redact(p) {
    await edit(p, F.agreement);
    await pick(p, "redact");
    await drag(p, [184, 714], [320, 694]);
    await drag(p, [184, 690], [320, 670]);
    await view(p, "redact-mark", await area(p, 184, 714, 320, 670), 8);
    await view(p, "redact-confirm", btn(p, /Remove marked content/));
    await btn(p, /Remove marked content/).click();
    await p.waitForTimeout(800);
    const c = p.getByRole("dialog").getByRole("button").last();
    if (await c.count()) { await view(p, "redact-dialog", null); await c.click(); }
    await p.waitForTimeout(1500);
    await view(p, "redact-done", null);
  },
  async "find-replace"(p) {
    await edit(p, F.agreement);
    await btn(p, "Toggle Find & Replace").click();
    await p.getByPlaceholder("Search text in PDF…").fill("tenant");
    await p.waitForTimeout(900);
    await view(p, "find-replace-find", p.getByPlaceholder("Search text in PDF…"));
    await p.getByPlaceholder("Replace with…").fill("renter");
    await view(p, "find-replace-replace", btn(p, "Replace All"));
    await btn(p, "Replace All").click();
    await p.waitForTimeout(1500);
    await view(p, "find-replace-done", null);
  },
  async "edit-scanned"(p) {
    await edit(p, F.scan);
    await view(p, "edit-scanned-ocr", btn(p, "Recognize Text (OCR)"));
    await btn(p, "Recognize Text (OCR)").click();
    await p.waitForTimeout(15000);
    await view(p, "edit-scanned-read", null);
    const box = await canvas(p).boundingBox();
    await p.mouse.click(box.x + box.width * 0.3, box.y + (box.height * 375) / 940);
    await p.getByLabel("Edit line").waitFor();
    await view(p, "edit-scanned-edit", p.getByLabel("Edit line"));
    await p.keyboard.press("ControlOrMeta+a");
    await p.keyboard.type("The key is with Luca until the end of June.");
    await p.keyboard.press("Enter");
    await p.waitForTimeout(1500);
    await view(p, "edit-scanned-done", null);
  },
  async "insert-pages"(p) {
    await edit(p);
    await btn(p, "Add pages").click();
    await p.waitForTimeout(500);
    await view(p, "insert-pages-add", p.getByRole("menuitem", { name: "Merge PDF" }));
    await p.keyboard.press("Escape");
    await btn(p, "Page options").click();
    await p.waitForTimeout(400);
    await view(p, "insert-pages-options", null);
    await p.keyboard.press("Escape");
    await btn(p, "Expand sidebar").click();
    await p.waitForTimeout(1200);
    await view(p, "insert-pages-grid", p.getByTestId("page-thumb").nth(1), 4);
  },
  async "save-as"(p) {
    await edit(p);
    await p.getByTitle("Download options").click();
    await p.waitForTimeout(400);
    await view(p, "save-as-menu", p.getByRole("menuitem", { name: /^Word document/ }));
    await p.getByRole("menuitem", { name: /^Smaller PDF/ }).click();
    await p.waitForTimeout(1200);
    await view(p, "save-as-smaller", null);
    await p.keyboard.press("Escape");
    await p.waitForTimeout(300);
    if (!(await p.getByRole("menuitem", { name: /^More formats/ }).count())) await p.getByTitle("Download options").click();
    await p.getByRole("menuitem", { name: /^More formats/ }).click();
    await btn(p, "Document convert").click();
    await p.waitForTimeout(600);
    await view(p, "save-as-formats", btn(p, "Document convert"));
  },
  async metadata(p) {
    await edit(p, F.agreement);
    await pick(p, "security");
    const s = p.getByTestId("security-panel");
    await s.getByRole("button", { name: "Clean", exact: true }).click();
    await p.waitForTimeout(400);
    await view(p, "metadata-clean", s.getByRole("button", { name: "Strip metadata" }));
    await s.getByRole("button", { name: "Strip metadata" }).click();
    await s.getByText("Metadata stripped").waitFor();
    await view(p, "metadata-done", s.getByText("Metadata stripped"));
  },
  async "fill-form"(p) {
    await edit(p, F.form);
    await p.waitForTimeout(500);
    const f = p.getByTestId("form-fields").getByRole("textbox").first();
    await f.click();
    await p.keyboard.type("Amara Osei");
    await view(p, "fill-form-editor", f);
  },
};

const PHONE = {
  async "edit-on-phone"(p) {
    await edit(p, F.agreement);
    await view(p, "edit-on-phone-open", null);
    await p.touchscreen.tap(...(await at(p, 130, 770)));
    await p.waitForTimeout(900);
    await view(p, "edit-on-phone-type", p.getByTestId("mobile-format-bar"), 0);
    await p.keyboard.press("Enter");
    await p.waitForTimeout(500);
    await p.getByTitle("Draw", { exact: true }).click();
    await p.waitForTimeout(700);
    await view(p, "edit-on-phone-options", null);
  },
};

// ── Run ─────────────────────────────────────────────────────────────────────
const desk = { viewport: { width: 1240, height: 800 }, deviceScaleFactor: 2 };
const jobs = [
  ...Object.entries(TOOLS).map(([id, run]) => ({ id, run, opts: { viewport: { width: 1100, height: 880 }, deviceScaleFactor: 2 } })),
  ...Object.entries(EDITOR_SHOTS).map(([id, run]) => ({ id, run, opts: desk })),
  ...Object.entries(PHONE).map(([id, run]) => ({ id, run, opts: { ...devices["Pixel 7"], deviceScaleFactor: 2 } })),
].filter((j) => only.length === 0 || only.includes(j.id));

const server = spawn("npx", ["serve", "out", "-l", String(PORT), "--no-clipboard"], { cwd: root, stdio: "ignore", detached: true });
let failed = 0;
try {
  for (let i = 0; i < 40; i++) {
    if (await fetch(`http://localhost:${PORT}`).then((r) => r.ok, () => false)) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  const browser = await chromium.launch();
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let job; (job = jobs.shift()); ) {
        const context = await browser.newContext({ ...job.opts, reducedMotion: "reduce", colorScheme: "light" });
        await context.addInitScript(() => localStorage.setItem("theme", "light"));
        await context.route(/googletagmanager|google-analytics|pagead/, (r) => r.abort());
        const page = await context.newPage();
        page.setDefaultTimeout(20_000);
        page.on("dialog", (d) => d.accept());
        try {
          await job.run(page);
        } catch (e) {
          failed++;
          console.log("  ✗", job.id, e.message.split("\n").slice(0, 3).join(" "));
          await page.screenshot({ path: join(tmp, `${job.id}-failed.png`) }).catch(() => {});
          console.log("    ", join(tmp, `${job.id}-failed.png`));
        }
        await context.close();
      }
    })
  );
  await browser.close();
} finally {
  globalThis.process.kill(-server.pid);
}
writeFileSync(manifestPath, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + "\n");
if (failed) globalThis.process.exit(1);
