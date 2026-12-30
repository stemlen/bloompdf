import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { writeFileSync } from "node:fs";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { fx, openTool, pdfPages, processAndDownload, trackErrors, upload, zipEntries, zipText } from "./helpers";

/** Three pages that say Apple, Banana and Cherry. */
async function fruit() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const word of ["Apple", "Banana", "Cherry"]) doc.addPage([400, 500]).drawText(`${word} is the word on this page`, { x: 40, y: 400, size: 16, font });
  const path = test.info().outputPath("fruit.pdf");
  writeFileSync(path, await doc.save());
  return path;
}

const bin = (page: Page, n: number) => page.getByRole("button", { name: `Delete page ${n}`, exact: true });

async function open(page: Page, slug: string) {
  await openTool(page, slug);
  await upload(page, await fruit());
  await expect(page.getByText(/3 pages/)).toBeVisible();
}

test("a page can be deleted before converting to Word", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page, "pdf-to-word");
  // Hidden until the page is pointed at, then in its top right corner.
  await expect(bin(page, 2)).toHaveCSS("opacity", "0");
  await page.getByAltText("Page 2").hover();
  await expect(bin(page, 2)).toHaveCSS("opacity", "1");
  const [button, picture] = await Promise.all([bin(page, 2).boundingBox(), page.getByAltText("Page 2").boundingBox()]);
  expect(picture!.x + picture!.width - (button!.x + button!.width)).toBeLessThan(14);
  expect(button!.y - picture!.y).toBeLessThan(14);
  await bin(page, 2).click();
  await expect(page.getByText(/· 2 pages/)).toBeVisible();
  await expect(page.getByText("1 page removed.")).toBeVisible();

  const out = await processAndDownload(page);
  const text = await zipText(out.bytes, "word/document.xml");
  expect(text).toContain("Apple");
  expect(text).toContain("Cherry");
  expect(text).not.toContain("Banana");
  await expect(page.locator("[data-remove-page]")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("deleting can be undone, works from the keyboard and leaves one page", async ({ page }) => {
  await open(page, "pdf-to-word");
  await bin(page, 1).focus();
  await expect(bin(page, 1)).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  await expect(bin(page, 1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/· 1 page$/)).toBeVisible();
  await expect(page.locator("[data-remove-page]")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText(/· 2 pages/)).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id} ${v.nodes[0].target}`)).toEqual([]);
  const text = await zipText((await processAndDownload(page)).bytes, "word/document.xml");
  expect(text).not.toContain("Apple");
  expect(text).toContain("Banana");
  expect(text).toContain("Cherry");
});

for (const slug of ["compress-pdf", "pdf-to-pdfa"]) {
  test(`${slug} leaves deleted pages out`, async ({ page }) => {
    await open(page, slug);
    await page.getByAltText("Page 3").hover();
    await bin(page, 3).click();
    const { bytes } = await processAndDownload(page);
    expect(await pdfPages(bytes)).toBe(2);
  });
}

test("protect-pdf, Excel and PowerPoint leave deleted pages out", async ({ page }) => {
  await open(page, "pdf-to-powerpoint");
  await bin(page, 1).focus();
  await page.keyboard.press("Enter");
  expect((await zipEntries((await processAndDownload(page)).bytes)).filter((f) => /slides\/slide\d+\.xml$/.test(f))).toHaveLength(2);

  await open(page, "pdf-to-excel");
  await bin(page, 1).focus();
  await page.keyboard.press("Enter");
  const sheet = await zipText((await processAndDownload(page)).bytes, "xl/sharedStrings.xml");
  expect(sheet).not.toContain("Apple");
  expect(sheet).toContain("Banana");

  await open(page, "protect-pdf");
  await bin(page, 1).focus();
  await page.keyboard.press("Enter");
  await page.getByTestId("password").fill("Tulip#2026");
  await page.getByTestId("password-confirm").fill("Tulip#2026");
  expect(await pdfPages((await processAndDownload(page)).bytes, "yes")).toBe(2);
});

test("PDF to JPG keeps the chosen pages chosen when another one is deleted", async ({ page }) => {
  await open(page, "pdf-to-jpg");
  await page.getByAltText("Page 3").click();
  await expect(page.getByLabel("Page range")).toHaveValue("3");
  await page.getByAltText("Page 1").hover();
  await bin(page, 1).click();
  await expect(page.getByLabel("Page range")).toHaveValue("2");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByLabel("Page range")).toHaveValue("3");
});

test.describe("on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test("the delete button is always there", async ({ page }) => {
    await openTool(page, "pdf-to-word");
    await upload(page, fx("sample.pdf"));
    await expect(bin(page, 1)).toHaveCSS("opacity", "1");
    await bin(page, 1).tap();
    await expect(page.getByText(/· 2 pages/)).toBeVisible();
  });
});
