import { expect, test, type Page } from "@playwright/test";
import { join } from "node:path";
import { openTool, processAndDownload, upload, zipEntries, zipText } from "./helpers";

/** Converts a file from tests/pdfs, which come from the editor's own tests, and checks that the converter found everything it asked for. */
async function toWord(page: Page, file: string) {
  const missing: string[] = [];
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith("http://localhost")) missing.push(new URL(r.url()).pathname);
  });
  const warnings: string[] = [];
  page.on("console", (m) => {
    if (/couldn't load/i.test(m.text())) warnings.push(m.text());
  });
  const loaded: string[] = [];
  page.on("request", (r) => loaded.push(new URL(r.url()).pathname));
  await openTool(page, "pdf-to-word");
  await upload(page, join(__dirname, "pdfs", file));
  const { bytes } = await processAndDownload(page);
  expect(missing).toEqual([]);
  expect(warnings).toEqual([]);
  return { bytes, loaded, xml: await zipText(bytes, "word/document.xml") };
}

test("PDF to Word shapes Hindi with the editor's own font and sends it along", async ({ page }) => {
  const { bytes, loaded, xml } = await toWord(page, "hindi-form.pdf");
  expect(loaded).toContain("/engine/harfbuzz/index.mjs");
  expect(loaded).toContain("/engine/fonts/devanagari.ttf");
  expect(xml).toContain("Bloom Devanagari");
  expect(xml).toMatch(/[\u0900-\u097f]{3}/);
  expect((await zipEntries(bytes)).some((f) => f.endsWith(".odttf"))).toBe(true);
});

test("PDF to Word keeps drawings made of patterns", async ({ page }) => {
  const { bytes } = await toWord(page, "patterns.pdf");
  expect((await zipEntries(bytes)).filter((f) => f.startsWith("word/media/")).length).toBeGreaterThan(3);
});

test("PDF to Word reads a PDF that limits copying", async ({ page }) => {
  const { xml } = await toWord(page, "owner-protected.pdf");
  expect(xml).toContain("Section heading level two");
});
