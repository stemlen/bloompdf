import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";

export const fx = (name: string) => join(__dirname, "fixtures", name);

/** Collects console errors and uncaught exceptions for the page. */
export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    // Network noise from analytics/ads in a sandbox isn't an app error.
    if (/googletagmanager|google-analytics|pagead|Failed to load resource/i.test(t)) return;
    // Playwright's own probe into our script-less sandbox iframes.
    if (/Blocked script execution in '(about:srcdoc|http)/.test(t)) return;
    errors.push(`console: ${t}`);
  });
  return errors;
}

export async function openTool(page: Page, slug: string) {
  await page.goto(`/tools/${slug}`);
  await expect(page.locator("h1").first()).toBeVisible();
}

export async function upload(page: Page, files: string | string[]) {
  await page.getByTestId("file-input").first().setInputFiles(files);
}

/** Clicks the main action, waits for the result card and returns the downloaded bytes. */
export async function processAndDownload(page: Page, opts: { timeout?: number } = {}) {
  await page.getByTestId("process-btn").click();
  await expect(page.getByTestId("result-card")).toBeVisible({ timeout: opts.timeout ?? 150_000 });
  return download(page, page.getByTestId("download-btn"));
}

export async function download(page: Page, trigger: { click: () => Promise<void> }) {
  const [dl] = await Promise.all([page.waitForEvent("download"), trigger.click()]);
  const p = await dl.path();
  const bytes = new Uint8Array(readFileSync(p!));
  // Keep a copy for manual inspection.
  const dir = join(__dirname, "..", "test-results", "outputs");
  mkdirSync(dir, { recursive: true });
  const slug = test.info().title.replace(/[^a-z0-9]+/gi, "-").slice(0, 40);
  writeFileSync(join(dir, `${slug}__${dl.suggestedFilename()}`), bytes);
  return { name: dl.suggestedFilename(), bytes };
}

export function magic(bytes: Uint8Array) {
  const head = Buffer.from(bytes.slice(0, 5)).toString("latin1");
  if (head.startsWith("%PDF")) return "pdf";
  if (head.startsWith("PK")) return "zip";
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "jpg";
  if (bytes[0] === 0x89 && head.slice(1, 4) === "PNG") return "png";
  return "unknown";
}

export async function pdfPages(bytes: Uint8Array, password?: string) {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: !!password });
  return doc.getPageCount();
}

export async function zipEntries(bytes: Uint8Array) {
  const zip = await JSZip.loadAsync(bytes);
  return Object.keys(zip.files);
}

export async function zipText(bytes: Uint8Array, path: string) {
  const zip = await JSZip.loadAsync(bytes);
  return (await zip.file(path)?.async("string")) ?? "";
}
