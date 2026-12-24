import { expect, test } from "@playwright/test";
import { PDFDocument as Cantoo } from "@cantoo/pdf-lib";
import { PDFDocument, PDFName } from "pdf-lib";
import { download, fx, magic, openTool, pdfPages, processAndDownload, trackErrors, upload, zipEntries, zipText } from "./helpers";

test.describe("rebuilt browser-side tools", () => {
  test("compress-pdf shrinks an image-heavy PDF", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "compress-pdf");
    await upload(page, fx("sample.pdf"));
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("pdf");
    expect(await pdfPages(out.bytes)).toBe(3);
    expect(out.bytes.length).toBeLessThan(3_300_000 * 0.6);
    expect(errors).toEqual([]);
  });

  test("compress-pdf target size", async ({ page }) => {
    await openTool(page, "compress-pdf");
    await upload(page, fx("sample.pdf"));
    await page.getByRole("button", { name: /Target size/ }).click();
    await page.getByLabel("Target size").fill("150");
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("pdf");
    // Under the limit, but close to it: the quality should be as good as it can be.
    expect(out.bytes.length).toBeLessThanOrEqual(150_000);
    expect(out.bytes.length).toBeGreaterThan(100_000);
  });

  test("protect-pdf then unlock-pdf round trip", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "protect-pdf");
    await upload(page, fx("sample.pdf"));
    await page.getByTestId("password").fill("Tulip#2026");
    await page.getByTestId("password-confirm").fill("Tulip#2026");
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("pdf");
    await expect(PDFDocument.load(out.bytes)).rejects.toThrow();
    const opened = await Cantoo.load(out.bytes, { password: "Tulip#2026" });
    expect(opened.getPageCount()).toBe(3);

    // Now unlock it in the app.
    const tmp = test.info().outputPath("protected.pdf");
    require("node:fs").writeFileSync(tmp, out.bytes);
    await openTool(page, "unlock-pdf");
    await upload(page, tmp);
    await expect(page.getByText(/· Encrypted$/)).toBeVisible();
    await page.getByTestId("password").fill("wrong");
    await page.getByTestId("process-btn").click();
    await expect(page.getByTestId("error-notice")).toContainText(/password/i);
    await page.getByTestId("password").fill("Tulip#2026");
    const un = await processAndDownload(page);
    expect(await pdfPages(un.bytes)).toBe(3);
    expect(errors).toEqual([]);
  });

  test("unlock-pdf fixture", async ({ page }) => {
    await openTool(page, "unlock-pdf");
    await upload(page, fx("encrypted.pdf"));
    await page.getByTestId("password").fill("bloom123");
    const out = await processAndDownload(page);
    expect(await pdfPages(out.bytes)).toBe(1);
  });

  test("word-to-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "word-to-pdf");
    await upload(page, fx("sample.docx"));
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("pdf");
    expect(await pdfPages(out.bytes)).toBeGreaterThanOrEqual(1);
    expect(errors).toEqual([]);
  });

  test("excel-to-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "excel-to-pdf");
    await upload(page, fx("sample.xlsx"));
    await expect(page.getByText("Budget")).toBeVisible();
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("pdf");
    expect(await pdfPages(out.bytes)).toBeGreaterThanOrEqual(2);
    expect(errors).toEqual([]);
  });

  test("powerpoint-to-pdf", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "powerpoint-to-pdf");
    await upload(page, fx("sample.pptx"));
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("pdf");
    expect(await pdfPages(out.bytes)).toBe(3);
    expect(errors).toEqual([]);
  });

  test("html-to-pdf from file strips scripts", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "html-to-pdf");
    await upload(page, fx("sample.html"));
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("pdf");
    expect(Buffer.from(out.bytes).toString("latin1")).not.toContain("HACKED");
    expect(errors).toEqual([]);
  });

  test("html-to-pdf from pasted code", async ({ page }) => {
    await openTool(page, "html-to-pdf");
    await page.getByRole("button", { name: "Paste code" }).click();
    await page.getByTestId("html-input").fill("<h1>Pasted</h1><p>hello</p>");
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("pdf");
  });

  test("text-to-pdf keeps real text", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "text-to-pdf");
    await upload(page, fx("sample.txt"));
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("pdf");
    expect(await pdfPages(out.bytes)).toBeGreaterThanOrEqual(2);
    expect(errors).toEqual([]);
  });

  test("text-to-pdf handles non-latin text", async ({ page }) => {
    await openTool(page, "text-to-pdf");
    await upload(page, fx("unicode.txt"));
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("pdf");
  });

  test("pdf-to-jpg zip", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "pdf-to-jpg");
    await upload(page, fx("sample.pdf"));
    await expect(page.getByText("3 pages")).toBeVisible();
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("zip");
    const entries = await zipEntries(out.bytes);
    expect(entries.filter((e) => e.endsWith(".jpg"))).toHaveLength(3);
    expect(errors).toEqual([]);
  });

  test("pdf-to-jpg single png page", async ({ page }) => {
    await openTool(page, "pdf-to-jpg");
    await upload(page, fx("sample.pdf"));
    await expect(page.getByText("3 pages")).toBeVisible();
    await page.getByRole("button", { name: /^PNG/ }).click();
    await page.getByRole("button", { name: "Choose pages" }).click();
    await page.getByLabel("Page range").fill("2");
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("png");
  });

  test("pdf-to-word", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "pdf-to-word");
    await upload(page, fx("sample.pdf"));
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("zip");
    const xml = await zipText(out.bytes, "word/document.xml");
    expect(xml).toContain("Quarterly Garden Report");
    expect(xml).toContain("Sales by Region");
    expect(errors).toEqual([]);
  });

  test("pdf-to-excel", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "pdf-to-excel");
    await upload(page, fx("sample.pdf"));
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("zip");
    const shared = await zipText(out.bytes, "xl/sharedStrings.xml");
    expect(shared).toContain("North");
    expect(errors).toEqual([]);
  });

  test("pdf-to-powerpoint", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "pdf-to-powerpoint");
    await upload(page, fx("sample.pdf"));
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("zip");
    const entries = await zipEntries(out.bytes);
    expect(entries.filter((e) => /^ppt\/slides\/slide\d+\.xml$/.test(e))).toHaveLength(3);
    expect(errors).toEqual([]);
  });

  test("pdf-to-pdfa", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "pdf-to-pdfa");
    await upload(page, fx("sample.pdf"));
    const out = await processAndDownload(page);
    expect(magic(out.bytes)).toBe("pdf");
    const text = Buffer.from(out.bytes).toString("latin1");
    expect(text).toContain("pdfaid:part");
    const doc = await PDFDocument.load(out.bytes);
    expect(doc.catalog.has(PDFName.of("OutputIntents"))).toBe(true);
    expect(doc.catalog.has(PDFName.of("Metadata"))).toBe(true);
    expect(errors).toEqual([]);
  });

  test("pdf-forms fill and sign", async ({ page }) => {
    const errors = trackErrors(page);
    await openTool(page, "pdf-forms");
    await upload(page, fx("form.pdf"));
    await page.getByTestId("field-full_name").fill("Asha Bloom");
    await page.getByTestId("field-email").fill("asha@example.com");
    await page.getByRole("button", { name: "Type" }).click();
    await page.getByLabel("Typed signature").fill("Asha Bloom");
    await page.getByRole("button", { name: /Place signature/ }).click();
    await page.getByAltText("Page 1").click({ position: { x: 300, y: 600 } });
    const out = await processAndDownload(page);
    const doc = await PDFDocument.load(out.bytes);
    expect(doc.getForm().getTextField("full_name").getText()).toBe("Asha Bloom");
    expect(errors).toEqual([]);
  });

  test("friendly error for a fake PDF", async ({ page }) => {
    await openTool(page, "compress-pdf");
    await upload(page, fx("not-a-pdf.pdf"));
    await page.getByTestId("process-btn").click();
    await expect(page.getByTestId("error-notice")).toContainText(/valid PDF|damaged/i);
  });
});
