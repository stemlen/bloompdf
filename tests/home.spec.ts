import { writeFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PDFDocument as Cantoo } from "@cantoo/pdf-lib";
import { fx, pdfPages, processAndDownload, trackErrors } from "./helpers";

test.describe("starting from a file on the home page", () => {
  test("a PDF is carried into the chosen tool", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    await page.getByTestId("start-input").setInputFiles(fx("sample.pdf"));
    const panel = page.getByTestId("start-result");
    await expect(panel.getByText("sample.pdf")).toBeVisible();
    await panel.getByRole("button", { name: /Compress PDF/ }).click();
    await expect(page).toHaveURL(/compress-pdf/);
    await expect(page.getByText(/3 pages/)).toBeVisible({ timeout: 20_000 });
    const out = await processAndDownload(page);
    expect(await pdfPages(out.bytes)).toBe(3);

    // …and the result can go straight on to another tool.
    await page.getByTestId("result-card").getByRole("button", { name: /Merge PDF/ }).click();
    await expect(page.getByText("sample_compressed.pdf")).toBeVisible({ timeout: 20_000 });
    expect(errors).toEqual([]);
  });

  test("older tools receive the file too", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("start-input").setInputFiles(fx("sample.pdf"));
    await page.getByTestId("start-result").getByRole("button", { name: /Rotate PDF/ }).click();
    await expect(page.getByRole("button", { name: "Turn right" })).toBeVisible({ timeout: 20_000 });
  });

  test("several PDFs offer joining, a photo offers JPG to PDF, a Word file offers Word to PDF", async ({ page }) => {
    await page.goto("/");
    const panel = page.getByTestId("start-result");
    await page.getByTestId("start-input").setInputFiles([fx("sample.pdf"), fx("form.pdf")]);
    await expect(panel.getByRole("button", { name: /Merge PDF/ })).toBeVisible();
    await expect(panel.getByRole("button", { name: /Compress/ })).toHaveCount(0);
    await panel.getByRole("button", { name: "Change" }).click();
    await page.getByTestId("start-input").setInputFiles(fx("small.png"));
    await expect(panel.getByRole("button", { name: /JPG to PDF/ })).toBeVisible();
    await panel.getByRole("button", { name: "Change" }).click();
    await page.getByTestId("start-input").setInputFiles(fx("sample.docx"));
    await expect(panel.getByRole("button", { name: /Word to PDF/ })).toBeVisible();
  });

  test("a locked PDF is sent to Unlock first", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("start-input").setInputFiles(fx("encrypted.pdf"));
    await page.getByRole("button", { name: "Unlock this PDF" }).click();
    await page.getByTestId("password").fill("bloom123");
    const out = await processAndDownload(page);
    expect(await pdfPages(out.bytes)).toBe(1);
  });

  test("mixed files explain what to do", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("start-input").setInputFiles([fx("sample.pdf"), fx("sample.docx")]);
    await expect(page.getByRole("alert").filter({ hasText: "can't be used together" })).toBeVisible();
  });
});

test("a PDF that only restricts editing unlocks without a password", async ({ page }) => {
  const doc = await Cantoo.create();
  doc.addPage([400, 400]).drawText("Statement", { x: 40, y: 300 });
  doc.encrypt({ userPassword: "", ownerPassword: "bank-owner", permissions: { modifying: false, printing: false } });
  const path = test.info().outputPath("statement.pdf");
  writeFileSync(path, await doc.save());
  await page.goto("/tools/unlock-pdf");
  await page.getByTestId("file-input").setInputFiles(path);
  const out = await processAndDownload(page);
  expect(await pdfPages(out.bytes)).toBe(1);
});

test("search understands everyday words", async ({ page }) => {
  await page.goto("/");
  const box = page.getByLabel("Filter the tools");
  for (const [typed, tool] of [["make smaller", "Compress PDF"], ["sign a form", "Fill & Sign PDF"], ["remove password", "Unlock PDF"], ["photo", "JPG to PDF"], ["upside down", "Rotate PDF"]]) {
    await box.fill(typed);
    await expect(page.locator("#results").getByRole("link").filter({ hasText: tool })).toBeVisible();
  }
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByRole("combobox").fill("join");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/merge-pdf/);
});

test("merge can be reordered with buttons", async ({ page }) => {
  await page.goto("/tools/merge-pdf");
  await page.getByTestId("file-input").setInputFiles([fx("sample.pdf"), fx("form.pdf")]);
  await expect(page.getByText("3 pages", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Move form.pdf earlier" }).click();
  await expect(page.locator("ol > li").first()).toContainText("form.pdf");
});

for (const theme of ["light", "dark"] as const) {
  for (const route of ["/", "/about", "/contact", "/blog", "/blog/pdf-compression-how-it-works", "/privacy-policy", "/tools/merge-pdf", "/tools/text-to-pdf"]) {
    test(`accessibility ${theme} ${route}`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto(route);
      await page.waitForTimeout(800);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => n.target + " " + (n.any[0]?.message ?? "")).join(" | ")}`)).toEqual([]);
    });
  }
}

for (const [slug, file] of [["compress-pdf", "sample.pdf"], ["split-pdf", "sample.pdf"], ["organize-pdf", "sample.pdf"], ["pdf-forms", "form.pdf"], ["add-watermark", "sample.pdf"], ["crop-pdf", "sample.pdf"], ["jpg-to-pdf", "small.png"], ["ocr-pdf", "sample.pdf"], ["remove-pages", "sample.pdf"], ["extract-pages", "sample.pdf"], ["rotate-pdf", "sample.pdf"], ["add-page-numbers", "sample.pdf"], ["repair-pdf", "sample.pdf"], ["merge-pdf", "sample.pdf"], ["pdf-to-jpg", "sample.pdf"], ["protect-pdf", "sample.pdf"], ["excel-to-pdf", "sample.xlsx"], ["markdown-to-pdf", "sample.md"]]) {
  test(`accessibility with a file open: ${slug}`, async ({ page }) => {
    await page.goto(`/tools/${slug}`);
    await page.locator('input[type="file"]').first().setInputFiles(fx(file));
    await page.waitForTimeout(3000);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => n.target).join(" | ")}`)).toEqual([]);
  });
}
