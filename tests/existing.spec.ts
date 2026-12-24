import { expect, test, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { download, fx, magic, openTool, pdfPages, trackErrors } from "./helpers";

const fileInput = (page: Page) => page.locator('input[type="file"]').first();
const btn = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });

test.describe("existing tools", () => {
  test("merge-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "merge-pdf");
    await fileInput(page).setInputFiles([fx("sample.pdf"), fx("form.pdf")]);
    await expect(page.getByText("Reading…")).toHaveCount(0, { timeout: 30_000 });
    await btn(page, "Merge PDFs").click();
    await expect(page.getByTestId("result-card")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, page.getByTestId("download-btn"));
    expect(await pdfPages(out.bytes)).toBe(4);
    expect(errors).toEqual([]);
  });

  test("split-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "split-pdf");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await btn(page, "Split PDF").click();
    await expect(page.getByText("Your PDF is split")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, page.locator("button:has(svg.lucide-download)").first());
    expect(magic(out.bytes)).toBe("pdf");
    expect(errors).toEqual([]);
  });

  test("remove-pages", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "remove-pages");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await page.getByRole("checkbox").first().click({ timeout: 30_000 });
    await btn(page, /^Remove 1 Page/).click();
    await expect(page.getByText("The pages are gone")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, /^Download PDF/));
    expect(await pdfPages(out.bytes)).toBe(2);
    expect(errors).toEqual([]);
  });

  test("extract-pages", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "extract-pages");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await btn(page, /^Extract \d+ Pages?/).click({ timeout: 30_000 });
    await expect(page.getByText("Your pages are ready")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, page.locator("button:has(svg.lucide-download)").first());
    expect(await pdfPages(out.bytes)).toBe(3);
    expect(errors).toEqual([]);
  });

  test("organize-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "organize-pdf");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await btn(page, "Save new PDF").click({ timeout: 30_000 });
    await expect(page.getByText("Your PDF is ready")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, "Download PDF"));
    expect(await pdfPages(out.bytes)).toBe(3);
    expect(errors).toEqual([]);
  });

  test("repair-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "repair-pdf");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await expect(page.getByText("What we found")).toBeVisible({ timeout: 60_000 });
    // This file is healthy and larger than 2 MB, so nothing structural may be reported.
    await expect(page.getByText(/Missing cross-reference|missing trailer|mismatch/i)).toHaveCount(0);
    await btn(page, "Repair PDF").click();
    await expect(page.getByText("Your PDF is repaired")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, "Download PDF"));
    expect(await pdfPages(out.bytes)).toBe(3);
    expect(errors).toEqual([]);
  });

  test("jpg-to-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "jpg-to-pdf");
    await fileInput(page).setInputFiles([fx("small.png"), fx("photo.png")]);
    await page.locator("#img-to-pdf-convert-btn").click();
    const out = await download(page, page.locator("#img-to-pdf-download-btn"));
    expect(await pdfPages(out.bytes)).toBe(2);
    expect(errors).toEqual([]);
  });

  test("markdown-to-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "markdown-to-pdf");
    await page.getByPlaceholder("Write your Markdown here...").fill("# Title\n\nHello **world**\n\n| a | b |\n|---|---|\n| 1 | 2 |\n");
    const out = await download(page, btn(page, "Download PDF"));
    expect(magic(out.bytes)).toBe("pdf");
    expect(errors).toEqual([]);
  });

  test("rotate-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "rotate-pdf");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await btn(page, "Turn right").click({ timeout: 30_000 });
    await btn(page, /^Rotate \d+ Pages?/).click();
    await expect(page.getByText("Your pages are turned")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, /^Download PDF/));
    const doc = await PDFDocument.load(out.bytes);
    expect(doc.getPage(0).getRotation().angle % 360).toBe(90);
    expect(errors).toEqual([]);
  });

  test("add-page-numbers", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "add-page-numbers");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await expect(page.getByText("Loading preview…")).toHaveCount(0, { timeout: 30_000 });
    await btn(page, "Add Page Numbers").click();
    await expect(page.getByText("Page numbers added")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, "Download PDF"));
    expect(await pdfPages(out.bytes)).toBe(3);
    expect(errors).toEqual([]);
  });

  test("add-watermark", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "add-watermark");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await expect(page.locator('img[alt="Preview"]')).toBeVisible({ timeout: 30_000 });
    await btn(page, "Add Watermark").click();
    await expect(page.getByText("Watermark added")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, "Download PDF"));
    expect(await pdfPages(out.bytes)).toBe(3);
    expect(errors).toEqual([]);
  });

  test("crop-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "crop-pdf");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await expect(page.getByText("Loading pages…")).toHaveCount(0, { timeout: 30_000 });
    await page.locator('input[type="number"]').first().fill("10");
    await btn(page, "Crop PDF").click();
    await expect(page.getByText("Your PDF is cropped")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, "Download PDF").first());
    expect(await pdfPages(out.bytes)).toBe(3);
    expect(errors).toEqual([]);
  });

  test("scan-to-pdf (needs network for OpenCV)", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "scan-to-pdf");
    await expect(page.getByText("find the edges and straighten")).toBeVisible({ timeout: 90_000 });
    await fileInput(page).setInputFiles(fx("small.png"));
    await expect(btn(page, "Save as PDF")).toBeEnabled({ timeout: 60_000 });
    // The photo has to be visible on the crop screen.
    await expect.poll(() => page.locator('img[alt="Original"]').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    const out = await download(page, btn(page, "Save as PDF"));
    expect(await pdfPages(out.bytes)).toBe(1);
    expect(errors).toEqual([]);
  });

  test("ocr-pdf (needs network for Tesseract)", async ({ page }) => {
    test.setTimeout(300_000);
    const errors = trackErrors(page);
    await openTool(page, "ocr-pdf");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await btn(page, "Read the text").click({ timeout: 60_000 });
    await expect(page.getByText("Your text is ready")).toBeVisible({ timeout: 240_000 });
    const out = await download(page, btn(page, "Download PDF"));
    expect(magic(out.bytes)).toBe("pdf");
    expect(errors).toEqual([]);
  });
});
