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
    await btn(page, "Merge PDF").click();
    await expect(page.getByText("Merge complete!")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, "Download Merged PDF"));
    expect(await pdfPages(out.bytes)).toBe(4);
    expect(errors).toEqual([]);
  });

  test("split-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "split-pdf");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await btn(page, "Split PDF").click();
    await expect(page.getByText("PDF Split Successfully!")).toBeVisible({ timeout: 60_000 });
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
    await expect(page.getByText("Pages Removed!")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, /^Download PDF/));
    expect(await pdfPages(out.bytes)).toBe(2);
    expect(errors).toEqual([]);
  });

  test("extract-pages", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "extract-pages");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await btn(page, /^Extract \d+ Pages?/).click({ timeout: 30_000 });
    await expect(page.getByText("Extraction Complete!")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, page.locator("button:has(svg.lucide-download)").first());
    expect(await pdfPages(out.bytes)).toBe(3);
    expect(errors).toEqual([]);
  });

  test("organize-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "organize-pdf");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await btn(page, "Apply Changes").click({ timeout: 30_000 });
    await expect(page.getByText("PDF Organized Successfully!")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, "Download Organized PDF"));
    expect(await pdfPages(out.bytes)).toBe(3);
    expect(errors).toEqual([]);
  });

  test("repair-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "repair-pdf");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await expect(page.getByText("Health Analysis Report")).toBeVisible({ timeout: 60_000 });
    await btn(page, "Start Repair").click();
    await expect(page.getByText("Repair Successful!")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, "Download Repaired PDF"));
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
    await btn(page, /90° clockwise/).click({ timeout: 30_000 });
    await btn(page, /^Rotate \d+ Pages?/).click();
    await expect(page.getByText("Rotation Applied!")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, /^Download PDF/));
    const doc = await PDFDocument.load(out.bytes);
    expect(doc.getPage(0).getRotation().angle % 360).toBe(90);
    expect(errors).toEqual([]);
  });

  test("add-page-numbers", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "add-page-numbers");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await expect(page.getByText("Generating preview...")).toHaveCount(0, { timeout: 30_000 });
    await btn(page, "Add Page Numbers").click();
    await expect(page.getByText("Numbers Added!")).toBeVisible({ timeout: 60_000 });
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
    await expect(page.getByText("Watermark Added!")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, "Download PDF"));
    expect(await pdfPages(out.bytes)).toBe(3);
    expect(errors).toEqual([]);
  });

  test("crop-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "crop-pdf");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await expect(page.getByText("Rendering full page preview...")).toHaveCount(0, { timeout: 30_000 });
    await page.locator('input[type="number"]').first().fill("10");
    await btn(page, "Crop PDF").click();
    await expect(page.getByText("PDF Cropped Successfully!")).toBeVisible({ timeout: 60_000 });
    const out = await download(page, btn(page, "Download PDF").first());
    expect(await pdfPages(out.bytes)).toBe(3);
    expect(errors).toEqual([]);
  });

  test("scan-to-pdf (needs network for OpenCV)", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "scan-to-pdf");
    await expect(page.getByText("Upload images to scan")).toBeVisible({ timeout: 90_000 });
    await fileInput(page).setInputFiles(fx("small.png"));
    await expect(btn(page, "Generate PDF")).toBeEnabled({ timeout: 60_000 });
    const out = await download(page, btn(page, "Generate PDF"));
    expect(await pdfPages(out.bytes)).toBe(1);
    expect(errors).toEqual([]);
  });

  test("ocr-pdf (needs network for Tesseract)", async ({ page }) => {
    test.setTimeout(300_000);
    const errors = trackErrors(page);
    await openTool(page, "ocr-pdf");
    await fileInput(page).setInputFiles(fx("sample.pdf"));
    await btn(page, "Start OCR").click({ timeout: 60_000 });
    await expect(page.getByText("OCR Complete!")).toBeVisible({ timeout: 240_000 });
    const out = await download(page, btn(page, "Download PDF"));
    expect(magic(out.bytes)).toBe("pdf");
    expect(errors).toEqual([]);
  });
});
