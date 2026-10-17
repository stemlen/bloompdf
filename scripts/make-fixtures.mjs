// Generates sample input files for the end-to-end tool tests (tests/fixtures).
// Run: npm run fixtures
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { PDFDocument as CantooDoc } from "@cantoo/pdf-lib";
import * as docx from "docx";
import ExcelJS from "exceljs";
import PptxGenJS from "pptxgenjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "tests", "fixtures");
mkdirSync(out, { recursive: true });
const save = (name, data) => {
  writeFileSync(join(out, name), data);
  console.log("  ✓", name, `${Math.round((data.length ?? data.byteLength) / 1024)} KB`);
};

// ── PNG encoder (RGB, no filtering) ─────────────────────────────────────────
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(w, h, pixel) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const [r, g, b] = pixel(x, y);
      const o = y * (w * 3 + 1) + 1 + x * 3;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
// A "photo": smooth gradients + a sun + noise, so it compresses badly as PNG.
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const photo = png(1400, 1000, (x, y) => {
  const sun = Math.hypot(x - 980, y - 300) < 140 ? 60 : 0;
  const n = (rand() - 0.5) * 36;
  return [Math.min(255, 232 - y * 0.08 + n + sun), Math.min(255, 140 + x * 0.06 + n + sun), Math.min(255, 160 + (y - x) * 0.05 + n)].map((v) => Math.max(0, Math.round(v)));
});
const small = png(320, 200, (x, y) => [232, 96 + ((x * y) % 80), 122]);
save("photo.png", photo);
save("small.png", small);

// ── Multi-page PDF with text, a table and an image ──────────────────────────
{
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const img = await doc.embedPng(photo);
  doc.setTitle("BloomPDF Test Report");

  let p = doc.addPage([595.28, 841.89]);
  p.drawText("Quarterly Garden Report", { x: 60, y: 770, size: 26, font: bold, color: rgb(0.1, 0.1, 0.1) });
  const para = "Bloom is a privacy-first PDF toolkit. Every operation runs inside the browser, so files never leave the device. This paragraph spans several lines so that conversion tools can rebuild flowing text from the page layout.";
  let y = 730;
  const words = para.split(" ");
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(t, 12) > 470) { p.drawText(line, { x: 60, y, size: 12, font }); y -= 17; line = w; } else line = t;
  }
  p.drawText(line, { x: 60, y, size: 12, font });
  p.drawImage(img, { x: 60, y: 300, width: 470, height: 336 });
  p.drawText("Figure 1: Sunset over the tulip field", { x: 60, y: 282, size: 10, font, color: rgb(0.4, 0.4, 0.4) });

  p = doc.addPage([595.28, 841.89]);
  p.drawText("Sales by Region", { x: 60, y: 770, size: 20, font: bold });
  const rows = [["Region", "Q1", "Q2", "Growth"], ["North", "1,200.50", "1,450.00", "20.8%"], ["South", "980.00", "1,010.25", "3.1%"], ["East", "2,340.75", "2,100.00", "-10.3%"], ["West", "760.00", "1,120.40", "47.4%"]];
  rows.forEach((r, i) => r.forEach((c, j) => p.drawText(c, { x: 60 + j * 120, y: 720 - i * 24, size: 12, font: i === 0 ? bold : font })));
  p.drawText("Totals are unaudited.", { x: 60, y: 560, size: 11, font });

  p = doc.addPage([595.28, 841.89]);
  p.drawText("Appendix", { x: 60, y: 770, size: 20, font: bold });
  p.drawText("The third page exists so split, extract and remove tools have room to work.", { x: 60, y: 740, size: 11, font });
  save("sample.pdf", await doc.save());
}

// ── Fillable form ───────────────────────────────────────────────────────────
{
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595.28, 841.89]);
  const form = doc.getForm();
  page.drawText("Membership Application", { x: 60, y: 770, size: 20, font });
  page.drawText("Full name", { x: 60, y: 715, size: 11, font });
  form.createTextField("full_name").addToPage(page, { x: 160, y: 705, width: 300, height: 24 });
  page.drawText("Email", { x: 60, y: 675, size: 11, font });
  form.createTextField("email").addToPage(page, { x: 160, y: 665, width: 300, height: 24 });
  page.drawText("Subscribe", { x: 60, y: 635, size: 11, font });
  form.createCheckBox("subscribe").addToPage(page, { x: 160, y: 628, width: 18, height: 18 });
  page.drawText("Plan", { x: 60, y: 595, size: 11, font });
  const dd = form.createDropdown("plan");
  dd.addOptions(["Seedling", "Sprout", "Full Bloom"]);
  dd.addToPage(page, { x: 160, y: 585, width: 200, height: 24 });
  page.drawText("Size", { x: 60, y: 555, size: 11, font });
  const rg = form.createRadioGroup("size");
  rg.addOptionToPage("Small", page, { x: 160, y: 548, width: 16, height: 16 });
  rg.addOptionToPage("Large", page, { x: 220, y: 548, width: 16, height: 16 });
  save("form.pdf", await doc.save());
}

// ── Encrypted PDF (password: bloom123) ──────────────────────────────────────
{
  const doc = await CantooDoc.create();
  const page = doc.addPage([595.28, 841.89]);
  page.drawText("Top secret garden plans", { x: 60, y: 760, size: 20 });
  doc.encrypt({ userPassword: "bloom123", ownerPassword: "bloom123", algorithm: "AES-256" });
  save("encrypted.pdf", await doc.save());
}

// ── Word document ───────────────────────────────────────────────────────────
{
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, ImageRun, WidthType } = docx;
  const doc = new Document({
    sections: [{
      children: [
        new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("Spring Planting Guide")] }),
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Introduction")] }),
        new Paragraph({ children: [new TextRun("Tulips love "), new TextRun({ text: "cool soil", bold: true }), new TextRun(" and "), new TextRun({ text: "full sun", italics: true }), new TextRun(". Plant bulbs six inches deep in autumn for a spring bloom.")] }),
        new Paragraph({ text: "Choose healthy bulbs", bullet: { level: 0 } }),
        new Paragraph({ text: "Water after planting", bullet: { level: 0 } }),
        new Paragraph({ text: "Mulch in cold climates", bullet: { level: 0 } }),
        new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Bloom calendar")] }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [["Flower", "Month", "Colour"], ["Crocus", "March", "Purple"], ["Tulip", "April", "Red"], ["Peony", "May", "Pink"]].map((r) => new TableRow({ children: r.map((c) => new TableCell({ children: [new Paragraph(c)] })) })),
        }),
        new Paragraph({ children: [new ImageRun({ type: "png", data: small, transformation: { width: 320, height: 200 } })] }),
        new Paragraph({ children: [new TextRun("Happy gardening! 🌷 — Ünïcödé text survives too.")] }),
      ],
    }],
  });
  save("sample.docx", await Packer.toBuffer(doc));
}

// ── Excel workbook ──────────────────────────────────────────────────────────
{
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Budget");
  ws.columns = [{ header: "Item", key: "item", width: 24 }, { header: "Cost", key: "cost", width: 12 }, { header: "Qty", key: "qty", width: 8 }, { header: "Total", key: "total", width: 14 }, { header: "Share", key: "share", width: 10 }];
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8607A" } };
  const items = [["Tulip bulbs", 0.85, 200], ["Compost", 12.5, 6], ["Watering can", 24.99, 2], ["Garden gloves", 8.75, 4], ["Seed trays", 3.2, 30]];
  items.forEach(([item, cost, qty], i) => {
    const r = ws.addRow({ item, cost, qty, total: { formula: `B${i + 2}*C${i + 2}`, result: cost * qty }, share: 0.2 });
    r.getCell("cost").numFmt = "$#,##0.00";
    r.getCell("total").numFmt = "$#,##0.00";
    r.getCell("share").numFmt = "0%";
  });
  ws.addRow([]);
  ws.mergeCells("A9:C9");
  ws.getCell("A9").value = "Grand total";
  ws.getCell("A9").font = { bold: true };
  ws.getCell("D9").value = { formula: "SUM(D2:D6)", result: 170 + 75 + 49.98 + 35 + 96 };
  ws.getCell("D9").numFmt = "$#,##0.00";
  const ws2 = wb.addWorksheet("Schedule");
  ws2.addRow(["Week", "Task", "Owner"]);
  for (let i = 1; i <= 12; i++) ws2.addRow([i, `Task number ${i}`, i % 2 ? "Asha" : "Ben"]);
  save("sample.xlsx", Buffer.from(await wb.xlsx.writeBuffer()));
}

// ── PowerPoint deck ─────────────────────────────────────────────────────────
{
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  let s = pptx.addSlide();
  s.background = { color: "FFF0F3" };
  s.addText("BloomPDF Roadmap", { x: 0.8, y: 2.4, w: 11.5, h: 1.2, fontSize: 44, bold: true, color: "B83A57", align: "center" });
  s.addText("Private PDF tools that run in your browser", { x: 0.8, y: 3.6, w: 11.5, h: 0.6, fontSize: 20, color: "444444", align: "center" });
  s = pptx.addSlide();
  s.addText("What's new", { x: 0.6, y: 0.4, w: 12, h: 0.9, fontSize: 32, bold: true, color: "222222" });
  s.addText([{ text: "Client-side Office conversion", options: { bullet: true } }, { text: "Fill & sign forms", options: { bullet: true } }, { text: "Real compression", options: { bullet: true } }], { x: 0.8, y: 1.6, w: 6, h: 3, fontSize: 22, color: "333333" });
  s.addImage({ data: `image/png;base64,${small.toString("base64")}`, x: 7.4, y: 1.6, w: 4.8, h: 3 });
  s.addShape(pptx.ShapeType.roundRect, { x: 0.8, y: 5.2, w: 4, h: 1, fill: { color: "E8607A" }, rectRadius: 0.2 });
  s.addNotes("Remember to mention the privacy story.");
  s = pptx.addSlide();
  s.addText("Numbers", { x: 0.6, y: 0.4, w: 12, h: 0.9, fontSize: 32, bold: true });
  s.addTable([[{ text: "Tool" }, { text: "Users" }], [{ text: "Merge" }, { text: "12,400" }], [{ text: "Compress" }, { text: "9,870" }]], { x: 0.8, y: 1.6, w: 8, fontSize: 18, border: { type: "solid", color: "CCCCCC", pt: 1 } });
  save("sample.pptx", await pptx.write({ outputType: "nodebuffer" }));
}

// ── Text-based inputs ───────────────────────────────────────────────────────
save("sample.html", Buffer.from(`<!DOCTYPE html><html><head><title>Bloom</title><style>h1{color:#E8607A}.box{border:2px solid #E8607A;padding:12px;border-radius:8px}</style></head><body><h1>Hello HTML</h1><p>This came from an <b>HTML file</b>.</p><div class="box">Boxed content</div><script>document.body.innerHTML='HACKED'</script><table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table></body></html>`));
save("sample.md", Buffer.from(`# Markdown Title\n\nSome **bold** and _italic_ text.\n\n- one\n- two\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n\`\`\`js\nconsole.log("hi")\n\`\`\`\n`));
save("sample.txt", Buffer.from(Array.from({ length: 120 }, (_, i) => `Line ${i + 1}: The quick brown fox jumps over the lazy dog.`).join("\n")));
save("unicode.txt", Buffer.from("こんにちは世界 — Привет мир — مرحبا بالعالم\nSecond line"));
save("not-a-pdf.pdf", Buffer.from("this is definitely not a pdf"));
console.log("Fixtures written to", out);
