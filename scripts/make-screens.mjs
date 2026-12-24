// Takes the product screenshots shown on the home page (public/screens), using
// the built site and sample documents made here.
// Run: npm run build && npm run screens && npm run build
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { formPdf, letterDocx, report } from "./sample-docs.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "screens");
const tmp = mkdtempSync(join(tmpdir(), "bloom-screens-"));
mkdirSync(out, { recursive: true });
const PORT = 4199;

const file = (name, data) => { const p = join(tmp, name); writeFileSync(p, data); return p; };
const DOCS = {
  report: file("Trail report 2026.pdf", await report(3, true)),
  pages: file("Trail report 2026.pdf".replace(".pdf", " draft.pdf"), await report(8, false)),
  form: file("Room booking.pdf", await formPdf()),
  letter: file("Spring programme.docx", await letterDocx()),
};

const SHOTS = {
  async compress(page) {
    await page.goto("/tools/compress-pdf");
    await page.getByTestId("file-input").setInputFiles(DOCS.report);
    await page.getByText(/3 pages/).waitFor();
    await page.getByTestId("process-btn").click();
    await page.getByTestId("result-card").waitFor();
    console.log("  compress:", (await page.getByTestId("result-card").innerText()).split("\n").slice(0, 6).join(" | "));
  },
  async forms(page) {
    await page.goto("/tools/pdf-forms");
    await page.getByTestId("file-input").setInputFiles(DOCS.form);
    await page.getByTestId("field-full_name").fill("Amara Osei");
    await page.getByTestId("field-phone").fill("555 0142");
    await page.getByTestId("field-date_needed").fill("Saturday 14 March");
    await page.getByLabel("Room", { exact: true }).selectOption("Garden room");
    await page.getByLabel("Chairs").check();
    await page.getByLabel("Parking").check();
    await page.getByRole("button", { name: "Type", exact: true }).click();
    await page.getByLabel("Typed signature").fill("Amara Osei");
    await page.getByRole("button", { name: /Place signature/ }).click();
    const box = await page.getByAltText("Page 1").boundingBox();
    await page.getByAltText("Page 1").click({ position: { x: box.width * 0.46, y: box.height * 0.67 } });
    await page.getByTestId("field-full_name").scrollIntoViewIfNeeded();
  },
  async organize(page) {
    await page.goto("/tools/organize-pdf");
    await page.locator('input[type="file"]').first().setInputFiles(DOCS.pages);
    await page.locator('img[alt="Page"]').nth(7).waitFor();
    await page.locator('img[alt="Page"] >> ..').nth(3).click();
  },
  async word(page) {
    await page.goto("/tools/word-to-pdf");
    await page.getByTestId("file-input").setInputFiles(DOCS.letter);
    await page.getByTestId("process-btn").click();
    await page.getByTestId("result-card").waitFor();
  },
};

const server = spawn("npx", ["serve", "out", "-l", String(PORT), "--no-clipboard"], { cwd: root, stdio: "ignore", detached: true });
try {
  for (let i = 0; i < 40; i++) {
    if (await fetch(`http://localhost:${PORT}`).then((r) => r.ok, () => false)) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  const browser = await chromium.launch();
  await Promise.all(
    ["light", "dark"].flatMap((theme) =>
      Object.entries(SHOTS).map(async ([id, prepare]) => {
        const context = await browser.newContext({ baseURL: `http://localhost:${PORT}`, viewport: { width: 1200, height: 940 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
        await context.addInitScript((t) => localStorage.setItem("theme", t), theme);
        const page = await context.newPage();
        await prepare(page);
        await page.mouse.move(0, 0);
        await page.waitForTimeout(1500);
        const png = await page.getByTestId("tool-frame").screenshot();
        await sharp(png).resize(1600, 1000, { fit: "cover", position: "top" }).webp({ quality: 84 }).toFile(join(out, `${id}-${theme}.webp`));
        console.log("  ✓", `${id}-${theme}.webp`);
        await context.close();
      })
    )
  );
  await browser.close();
} finally {
  process.kill(-server.pid);
}
