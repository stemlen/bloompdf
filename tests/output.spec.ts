/** Opens the files our tools make and checks what is really inside them. */
import { expect, test, type Page } from "@playwright/test";
import { Document, ExternalHyperlink, Packer, Paragraph, TextRun } from "docx";
import ExcelJS from "exceljs";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, PDFRef, PDFString, StandardFonts, decodePDFRawStream, rgb } from "pdf-lib";
import sharp from "sharp";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { eraseUnlistedPages } from "../src/lib/keepPages";
import { extractPages } from "../src/lib/extractPages";
import { jpegOrientation } from "../src/lib/imageToPdf";
import { organizePDF } from "../src/lib/organizePdf";
import { removePagesFromPDF } from "../src/lib/removePages";
import { splitPDF } from "../src/lib/splitPdf";
import { download, fx, openTool, processAndDownload, trackErrors, upload, zipEntries, zipText } from "./helpers";

const file = (name: string, buffer: Uint8Array, mimeType = "application/pdf") => ({ name, mimeType, buffer: Buffer.from(buffer) });
const asFile = (bytes: Uint8Array) => new File([bytes as BlobPart], "secret.pdf", { type: "application/pdf" });
const btn = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" }).first();

/** What a reader would copy from each page. */
async function pageTexts(bytes: Uint8Array): Promise<string[]> {
  const pdfjs = await import(pathToFileURL(join(__dirname, "../node_modules/pdfjs-dist/legacy/build/pdf.mjs")).href);
  const doc = await pdfjs.getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const out: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const { items } = await (await doc.getPage(i)).getTextContent();
    out.push(items.map((t: { str: string; hasEOL: boolean }) => t.str + (t.hasEOL ? "\n" : "")).join(""));
  }
  return out;
}

/** Every string and every unpacked stream in the file, so nothing can hide. */
async function everything(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes);
  let all = "";
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream) {
      all += obj.dict.toString();
      try {
        all += Buffer.from(decodePDFRawStream(obj).decode()).toString("latin1");
      } catch {}
    } else all += obj.toString();
  }
  // Text is often written as hex codes.
  return all + all.replace(/<([0-9A-Fa-f]{2,})>/g, (_, h: string) => Buffer.from(h, "hex").toString("latin1"));
}

/** Three pages with a bookmark, a form field, a note and accessibility tags on each, and a link from page 1 to page 2. */
async function linkedPdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const ctx = doc.context;
  const words = ["ALPHA", "BRAVO", "CHARLIE"];
  const pages = words.map((w) => {
    const page = doc.addPage([300, 300]);
    page.drawText(`${w} body text`, { x: 30, y: 200, size: 14, font });
    return page;
  });
  const form = doc.getForm();
  words.forEach((w, i) => {
    const field = form.createTextField(`field.${w}`);
    field.setText(`${w} answer`);
    field.addToPage(pages[i], { x: 30, y: 100, width: 120, height: 20 });
    pages[i].node.addAnnot(ctx.register(ctx.obj({ Type: "Annot", Subtype: "Text", Rect: [0, 0, 10, 10], Contents: PDFString.of(`${w} note`) })));
  });
  pages[0].node.addAnnot(ctx.register(ctx.obj({ Type: "Annot", Subtype: "Link", Rect: [30, 190, 100, 210], Dest: [pages[1].ref, "Fit"] })));

  const outlines = ctx.nextRef();
  const items = words.map(() => ctx.nextRef());
  words.forEach((w, i) => {
    const item = ctx.obj({ Title: PDFString.of(`${w} chapter`), Parent: outlines, Dest: [pages[i].ref, "Fit"] }) as PDFDict;
    if (i) item.set(PDFName.of("Prev"), items[i - 1]);
    if (i < 2) item.set(PDFName.of("Next"), items[i + 1]);
    ctx.assign(items[i], item);
  });
  ctx.assign(outlines, ctx.obj({ Type: "Outlines", First: items[0], Last: items[2], Count: 3 }));
  doc.catalog.set(PDFName.of("Outlines"), outlines);

  const root = ctx.nextRef();
  const tags = words.map((w, i) => ctx.register(ctx.obj({ Type: "StructElem", S: "P", P: root, Pg: pages[i].ref, K: 0, ActualText: PDFString.of(`${w} tag`) })));
  ctx.assign(root, ctx.obj({ Type: "StructTreeRoot", K: tags }));
  doc.catalog.set(PDFName.of("StructTreeRoot"), root);
  return doc.save();
}

test.describe("removed pages are really gone", () => {
  const check = async (bytes: Uint8Array, kept: string[]) => {
    expect(await pageTexts(bytes)).toHaveLength(kept.length);
    const inside = await everything(bytes);
    for (const w of ["ALPHA", "BRAVO", "CHARLIE"]) {
      if (kept.includes(w)) expect(inside, `${w} should stay`).toContain(`${w} body text`);
      else expect(inside, `${w} should be gone`).not.toContain(w);
    }
    return inside;
  };

  test("the test file can be read this way", async () => {
    const inside = await everything(await linkedPdf());
    for (const s of ["BRAVO body", "BRAVO answer", "BRAVO note", "BRAVO chapter", "BRAVO tag"]) expect(inside).toContain(s);
  });

  test("Remove Pages keeps the rest intact", async () => {
    const bytes = await removePagesFromPDF(asFile(await linkedPdf()), [1]);
    const inside = await check(bytes, ["ALPHA", "CHARLIE"]);
    for (const s of ["answer", "note", "chapter", "tag"]) expect(inside).toContain(`CHARLIE ${s}`);
    const doc = await PDFDocument.load(bytes);
    expect(doc.getForm().getFields().map((f) => f.getName())).toEqual(["field.ALPHA", "field.CHARLIE"]);
    const outline = doc.catalog.lookup(PDFName.of("Outlines"), PDFDict);
    const first = outline.lookup(PDFName.of("First"), PDFDict);
    expect(first.get(PDFName.of("Next"))).toEqual(outline.get(PDFName.of("Last")));
    // No reference may point at something that was deleted.
    for (const [, obj] of doc.context.enumerateIndirectObjects()) {
      const values = obj instanceof PDFDict ? obj.values() : obj instanceof PDFArray ? obj.asArray() : [];
      for (const v of values) if (v instanceof PDFRef) expect(doc.context.lookup(v), `${v} in ${obj}`).toBeTruthy();
    }
  });

  test("Split, Extract and Organize", async () => {
    const src = asFile(await linkedPdf());
    const [a, b] = await splitPDF(src, [{ start: 1, end: 1 }, { start: 2, end: 3 }]);
    await check(a.bytes, ["ALPHA"]);
    await check(b.bytes, ["BRAVO", "CHARLIE"]);
    const [one] = await extractPages(src, [{ start: 1, end: 1 }, { start: 3, end: 3 }], true);
    await check(one.bytes, ["ALPHA", "CHARLIE"]);
    const [each] = await extractPages(src, [{ start: 3, end: 3 }], false);
    await check(each.bytes, ["CHARLIE"]);
    // Page 1 links to page 2, which must not come along.
    await check(await organizePDF(src, [{ id: "a", type: "original", originalIndex: 0, rotation: 0 }]), ["ALPHA"]);
  });

  test("a PDF with nothing removed is unchanged", async () => {
    const bytes = await removePagesFromPDF(asFile(await linkedPdf()), []);
    await check(bytes, ["ALPHA", "BRAVO", "CHARLIE"]);
    expect(typeof eraseUnlistedPages).toBe("function");
  });
});

/** A page that is only a picture of text. */
async function scan({ lean = 0, colour = "#ffffff" } = {}) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1240" height="1754"><rect width="100%" height="100%" fill="${colour}"/><g font-family="Arial" font-size="40" transform="rotate(${lean} 620 877)">${["The spring meeting starts at seven", "Please bring seeds and a folding chair", "Tools are kept behind the green shed", "The key is with Priya until April", "Money raised will repair the fence", "Volunteers should arrive before noon"].map((t, i) => `<text x="150" y="${300 + i * 90}">${t}</text>`).join("")}</g></svg>`;
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  page.drawImage(await doc.embedJpg(await sharp(Buffer.from(svg)).jpeg({ quality: 92 }).toBuffer()), { x: 0, y: 0, width: 595, height: 842 });
  return doc.save();
}

test("OCR makes a PDF you can search, and keeps its colour", async ({ page }) => {
  await openTool(page, "ocr-pdf");
  await page.locator('input[type="file"]').first().setInputFiles(file("scan.pdf", await scan({ colour: "#ffe9b0" })));
  await btn(page, "Read the text").click();
  await expect(page.getByText("Your text is ready")).toBeVisible({ timeout: 120_000 });
  const { bytes } = await download(page, btn(page, /Download PDF/));
  const [text] = await pageTexts(bytes);
  for (const s of ["The spring meeting starts at seven", "Tools are kept behind the green shed"]) expect(text).toContain(s);
  const doc = await PDFDocument.load(bytes);
  const image = doc.context.enumerateIndirectObjects().map(([, o]) => o).find((o) => o instanceof PDFRawStream && o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image")) as PDFRawStream;
  const [r, , b] = (await sharp(Buffer.from(image.getContents())).stats()).channels.map((c) => c.mean);
  expect(r - b, "the yellow paper stays yellow").toBeGreaterThan(40);
});

test("OCR straightens a crooked scan", async ({ page }) => {
  await openTool(page, "ocr-pdf");
  await page.locator('input[type="file"]').first().setInputFiles(file("crooked.pdf", await scan({ lean: 4 })));
  await page.getByText("Straighten", { exact: true }).click();
  await btn(page, "Read the text").click();
  await expect(page.getByText("Your text is ready")).toBeVisible({ timeout: 120_000 });
  const { bytes } = await download(page, btn(page, /Download PDF/));
  const doc = await PDFDocument.load(bytes);
  const image = doc.context.enumerateIndirectObjects().map(([, o]) => o).find((o) => o instanceof PDFRawStream && o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image")) as PDFRawStream;
  // On a straight page the gaps between lines are completely white rows.
  const { data, info } = await sharp(Buffer.from(image.getContents())).greyscale().raw().toBuffer({ resolveWithObject: true });
  const inked = Array.from({ length: info.height }, (_, y) => data.subarray(y * info.width, (y + 1) * info.width).some((v) => v < 128));
  const lines = inked.filter((on, y) => on && !inked[y - 1]).length;
  expect(lines).toBeGreaterThanOrEqual(6);
  expect(lines).toBeLessThanOrEqual(8);
});

test("web page to PDF: every alphabet can be copied, and links work", async ({ page }) => {
  await openTool(page, "html-to-pdf");
  await upload(page, [file("page.html", Buffer.from(`<meta charset="utf-8"><h1>Łódź и Москва</h1><p>Ελλάδα 東京 한국 हिन्दी 😀</p><p>שלום עולם</p><p><a href="https://example.com/a?b=1&amp;c=%20d">Open the example</a></p>`), "text/html")] as never);
  const { bytes } = await processAndDownload(page);
  const text = (await pageTexts(bytes)).join("\n");
  for (const s of ["Łódź", "Москва", "Ελλάδα", "東京", "한국", "हिन्दी", "😀", "שלום עולם", "Open the example"]) expect(text).toContain(s);
  expect(await everything(bytes)).toContain("https://example.com/a?b=1&c=%20d");
});

test("Word to PDF keeps links", async ({ page }) => {
  const doc = new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun("See "), new ExternalHyperlink({ link: "https://example.com/price-list", children: [new TextRun("the price list")] })] })] }] });
  await openTool(page, "word-to-pdf");
  await upload(page, [file("letter.docx", await Packer.toBuffer(doc), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")] as never);
  const { bytes } = await processAndDownload(page);
  expect(await everything(bytes)).toContain("https://example.com/price-list");
  expect((await pageTexts(bytes)).join(" ")).toContain("the price list");
});

test("a wide spreadsheet runs over several pages when it isn't fitted", async ({ page }) => {
  const wb = new ExcelJS.Workbook();
  const wide = wb.addWorksheet("Wide");
  for (let r = 1; r <= 5; r++) wide.addRow(Array.from({ length: 40 }, (_, c) => `cell-${r}-${c + 1}`));
  wb.addWorksheet("Narrow").addRow(["only-one"]);
  await openTool(page, "excel-to-pdf");
  await upload(page, [file("wide.xlsx", new Uint8Array(await wb.xlsx.writeBuffer()), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")] as never);
  await page.getByText("Fit columns to page width").click();
  const { bytes } = await processAndDownload(page);
  const pages = await pageTexts(bytes);
  expect(pages.length).toBeGreaterThan(2);
  for (let c = 1; c <= 40; c++) expect(pages.filter((t) => new RegExp(`cell-1-${c}(?!\\d)`).test(t)), `column ${c}`).toHaveLength(1);
  expect(pages.every((t) => /cell|only-one/.test(t)), "no empty pages").toBe(true);
});

test("a phone photo that is stored sideways comes out upright", async ({ page }) => {
  // Stored 200x100, with a note to turn it: people see it as 100x200, red at the top.
  const upright = await sharp({ create: { width: 100, height: 200, channels: 3, background: "blue" } }).composite([{ input: { create: { width: 100, height: 60, channels: 3, background: "red" } }, left: 0, top: 0 }]).png().toBuffer();
  const photo = await sharp(await sharp(upright).rotate(270).toBuffer()).withMetadata({ orientation: 6 }).jpeg({ quality: 95 }).toBuffer();
  expect(jpegOrientation(new Uint8Array(photo))).toBe(6);
  await openTool(page, "jpg-to-pdf");
  await page.locator('input[type="file"]').first().setInputFiles(file("photo.jpg", photo, "image/jpeg"));
  await btn(page, "Convert to PDF").click();
  const { bytes } = await download(page, btn(page, /^Download PDF/));
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPage(0).getHeight()).toBeGreaterThan(doc.getPage(0).getWidth());
  const image = doc.context.enumerateIndirectObjects().map(([, o]) => o).find((o) => o instanceof PDFRawStream && o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image")) as PDFRawStream;
  const { data, info } = await sharp(Buffer.from(image.getContents())).raw().toBuffer({ resolveWithObject: true });
  expect([info.width, info.height]).toEqual([100, 200]);
  expect(data[(20 * 100 + 50) * info.channels]).toBeGreaterThan(200);
});

test("a watermark set behind the page is painted first", async ({ page }) => {
  const src = await PDFDocument.create();
  src.addPage([300, 300]).drawRectangle({ x: 50, y: 50, width: 200, height: 200, color: rgb(0, 1, 0) });
  await openTool(page, "add-watermark");
  await page.locator('input[type="file"]').first().setInputFiles(file("box.pdf", await src.save()));
  await expect(page.locator('img[alt="Preview"]')).toBeVisible({ timeout: 30_000 });
  await btn(page, /Behind the page/).click();
  await btn(page, "Add Watermark").click();
  const { bytes } = await download(page, btn(page, "Download PDF"));
  const doc = await PDFDocument.load(bytes);
  const contents = doc.getPage(0).node.lookup(PDFName.of("Contents"), PDFArray);
  const parts = contents.asArray().map((r) => Buffer.from(decodePDFRawStream(doc.context.lookup(r) as PDFRawStream).decode()).toString("latin1"));
  expect(parts.findIndex((p) => /T[jJ]/.test(p))).toBeLessThan(parts.findIndex((p) => /0 1 0 rg/.test(p)));
});

test("page numbers count up to their own total", async ({ page }) => {
  await openTool(page, "add-page-numbers");
  await page.locator('input[type="file"]').first().setInputFiles(fx("sample.pdf"));
  await expect(page.getByText("Loading preview…")).toHaveCount(0, { timeout: 30_000 });
  const numbers = page.locator('input[type="number"]');
  const labels = await numbers.evaluateAll((els) => els.map((e) => (e.closest("div")?.parentElement?.textContent ?? "").slice(0, 60)));
  test.info().annotations.push({ type: "fields", description: labels.join(" | ") });
  await page.getByLabel(/^From/).fill("2");
  await page.getByLabel(/Start counting at/).fill("2");
  await page.locator('input[type="text"]').first().fill("{n} of {total}");
  await btn(page, "Add Page Numbers").click();
  const { bytes } = await download(page, btn(page, "Download PDF"));
  const texts = await pageTexts(bytes);
  expect(texts[0]).not.toContain(" of 3");
  expect(texts[1]).toContain("2 of 3");
  expect(texts[2]).toContain("3 of 3");
});

test("thorough repair saves pages as pictures, quick repair keeps text", async ({ page }) => {
  for (const [mode, hasText] of [["Quick repair", true], ["Thorough repair", false]] as const) {
    await openTool(page, "repair-pdf");
    await page.locator('input[type="file"]').first().setInputFiles(fx("sample.pdf"));
    await btn(page, new RegExp(mode, "i")).click({ timeout: 30_000 });
    await btn(page, "Repair PDF").click();
    const { bytes } = await download(page, btn(page, /Download PDF/));
    const texts = await pageTexts(bytes);
    expect(texts).toHaveLength(3);
    expect(texts.join("").trim().length > 0, mode).toBe(hasText);
  }
});

test("pages can be moved with the keyboard alone", async ({ page }) => {
  await openTool(page, "organize-pdf");
  await page.locator('input[type="file"]').first().setInputFiles(fx("sample.pdf"));
  const second = page.getByRole("button", { name: "Page 2", exact: true });
  await second.focus({ timeout: 30_000 });
  await page.keyboard.press("Enter");
  await expect(second).toHaveAttribute("aria-pressed", "true");
  await expect(btn(page, /Earlier/)).toBeEnabled();
  await btn(page, /Earlier/).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Page 1", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("Clean up turns grey paper white and keeps text dark", async ({ page }) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1300"><defs><linearGradient id="g"><stop offset="0" stop-color="#9a958a"/><stop offset="1" stop-color="#d9d4c8"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><g font-family="Arial" font-size="44" fill="#26262a">${Array.from({ length: 10 }, (_, i) => `<text x="90" y="${180 + i * 100}">Line ${i + 1} of the garden notes</text>`).join("")}</g></svg>`;
  await openTool(page, "scan-to-pdf");
  await page.locator('input[type="file"]').first().setInputFiles(file("paper.png", await sharp(Buffer.from(svg)).png().toBuffer(), "image/png"));
  await expect(btn(page, "Clean up")).toBeVisible({ timeout: 90_000 });
  await btn(page, "Clean up").click();
  await page.waitForTimeout(3000);
  const { bytes } = await download(page, btn(page, "Save as PDF"));
  const doc = await PDFDocument.load(bytes);
  const image = doc.context.enumerateIndirectObjects().map(([, o]) => o).find((o) => o instanceof PDFRawStream && o.dict.get(PDFName.of("Subtype")) === PDFName.of("Image")) as PDFRawStream;
  const { data } = await sharp(Buffer.from(image.getContents())).greyscale().raw().toBuffer({ resolveWithObject: true });
  const sorted = Uint8Array.from(data).sort();
  expect(sorted[Math.floor(sorted.length / 2)], "paper").toBeGreaterThan(245);
  expect(sorted[Math.floor(sorted.length * 0.01)], "ink").toBeLessThan(70);
});

/** A page with a table that has no lines, a heading, coloured and bold words, and a picture. */
async function pricePdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.addPage([595, 842]);
  page.drawText("Plant sale", { x: 50, y: 770, size: 24, font: bold, color: rgb(0.8, 0, 0) });
  const rows = [["Plant", "Code", "Price", "Total"], ["Lavender", "00123", "$4.50", "1,20,000"], ["Sage", "00124", "$3.25", "97.50"], ["Mint", "00125", "$2.50", "12.5%"], ["Bay", "00126", "$12.00", "(96.00)"]];
  rows.forEach((r, i) => r.forEach((t, c) => page.drawText(t, { x: 50 + c * 130, y: 700 - i * 24, size: 11, font: i ? font : bold })));
  const picture = await sharp({ create: { width: 60, height: 40, channels: 3, background: "teal" } }).png().toBuffer();
  page.drawImage(await doc.embedPng(picture), { x: 50, y: 450, width: 120, height: 80 });
  return doc.save();
}

test("PDF to Word keeps tables, pictures, colours and fonts", async ({ page }) => {
  const errors = trackErrors(page);
  await openTool(page, "pdf-to-word");
  await upload(page, [file("sale.pdf", await pricePdf())] as never);
  const { bytes, name } = await processAndDownload(page);
  expect(name).toBe("sale.docx");
  const xml = await zipText(bytes, "word/document.xml");
  expect((xml.match(/<w:tc>/g) ?? []).length).toBe(20);
  expect(xml).toMatch(/CC0000/i);
  expect(xml).toMatch(/<w:b\/>/);
  expect((await zipEntries(bytes)).filter((e) => e.startsWith("word/media/"))).toHaveLength(1);
  expect(await zipText(bytes, "word/styles.xml")).toContain("Arial");
  expect(errors).toEqual([]);
});

test("a scan that went through OCR becomes words you can edit", async ({ page }) => {
  await openTool(page, "ocr-pdf");
  await page.locator('input[type="file"]').first().setInputFiles(file("scan.pdf", await scan()));
  await btn(page, "Read the text").click();
  await expect(page.getByText("Your text is ready")).toBeVisible({ timeout: 120_000 });
  const read = await download(page, btn(page, /Download PDF/));
  await openTool(page, "pdf-to-word");
  await upload(page, [file("read.pdf", read.bytes)] as never);
  const { bytes } = await processAndDownload(page);
  const xml = await zipText(bytes, "word/document.xml");
  expect(xml.replace(/<[^>]+>/g, "")).toContain("Tools are kept behind the green shed");
  expect(xml, "the words are visible").not.toContain("w14:alpha");
  // The scan was printed at 19 points; Word counts in half points.
  const sizes = [...xml.matchAll(/<w:sz w:val="(\d+)"\/>/g)].map((m) => Number(m[1]) / 2).filter((n) => n > 2);
  expect(Math.min(...sizes)).toBeGreaterThan(17);
  expect(Math.max(...sizes)).toBeLessThan(22);
  expect(xml).not.toContain("Invisible");
  expect((await zipEntries(bytes)).some((e) => e.startsWith("word/media/")), "no picture of the page over the words").toBe(false);
});

test("a scan without words says so", async ({ page }) => {
  await openTool(page, "pdf-to-word");
  await upload(page, [file("scan.pdf", await scan())] as never);
  const { bytes } = await processAndDownload(page);
  await expect(page.getByTestId("result-card")).toContainText("Run OCR PDF on it first");
  expect((await zipEntries(bytes)).some((e) => e.startsWith("word/media/"))).toBe(true);
});

test("PDF to Excel puts each entry in its own cell", async ({ page }) => {
  const read = async (bytes: Uint8Array) => {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes.buffer as ArrayBuffer);
    return wb.worksheets.map((ws) => { const rows: unknown[][] = []; ws.eachRow((r) => { rows.push((r.values as unknown[]).slice(1)); }); return rows; });
  };
  const pdf = file("sale.pdf", await pricePdf());
  await openTool(page, "pdf-to-excel");
  await upload(page, [pdf] as never);
  const [table, ...rest] = await read((await processAndDownload(page)).bytes);
  expect(rest).toHaveLength(0);
  // Codes keep their zeros; money, Indian grouping, percentages and negatives are numbers.
  expect(table).toEqual([["Plant", "Code", "Price", "Total"], ["Lavender", "00123", 4.5, 120000], ["Sage", "00124", 3.25, 97.5], ["Mint", "00125", 2.5, 0.125], ["Bay", "00126", 12, -96]]);

  await openTool(page, "pdf-to-excel");
  await upload(page, [pdf] as never);
  await page.getByText("Only the tables").click();
  const [all] = await read((await processAndDownload(page)).bytes);
  expect(all[0]).toEqual(["Plant sale"]);
  expect(all[2]).toEqual(["Lavender", "00123", 4.5, 120000]);
});

test("compress shows sizes first, and only turns pages into pictures when asked", async ({ page }) => {
  const errors = trackErrors(page);
  await openTool(page, "compress-pdf");
  await upload(page, fx("sample.pdf"));
  await expect(btn(page, /^Balanced.*about \d/)).toBeVisible({ timeout: 30_000 });
  await btn(page, /Target size/).click();
  await page.getByLabel("Target size").fill("2");
  const first = await processAndDownload(page);
  await expect(page.getByTestId("result-card")).toContainText("can't be reached while the text stays real text");
  expect((await pageTexts(first.bytes)).join("")).toContain("Quarterly Garden Report");
  await btn(page, /Turn pages into pictures/).click();
  await expect(page.getByTestId("result-card")).toContainText("picture", { timeout: 60_000 });
  const second = await download(page, page.getByTestId("download-btn"));
  expect((await pageTexts(second.bytes)).join("").trim()).toBe("");
  expect(errors).toEqual([]);
});

test("compress uses the full engine, and shrinks scans", async ({ page }) => {
  // Fallbacks work but give bigger files, so any use of one is a fault.
  const notes: string[] = [];
  page.on("console", (m) => { if (/\[(Compress|fonts|docx|engine)\]/.test(m.text())) notes.push(m.text()); });
  const missing: string[] = [];
  page.on("response", (r) => { if (r.url().includes("/engine/") && r.status() >= 400) missing.push(`${r.status()} ${r.url()}`); });
  const pdf = await scan();
  await openTool(page, "compress-pdf");
  await upload(page, [file("scan.pdf", pdf)] as never);
  const { bytes } = await processAndDownload(page);
  expect(bytes.length).toBeLessThan(pdf.length * 0.6);
  await openTool(page, "pdf-to-word");
  await upload(page, [file("sale.pdf", await pricePdf())] as never);
  await processAndDownload(page);
  expect(notes).toEqual([]);
  expect(missing).toEqual([]);
});
