// Takes the product screenshots shown on the home page (public/screens), using
// the built site and sample documents made here.
// Run: npm run build && npm run screens && npm run build
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import * as docx from "docx";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "screens");
const tmp = mkdtempSync(join(tmpdir(), "bloom-screens-"));
mkdirSync(out, { recursive: true });
const PORT = 4199;

// ── Sample artwork: simple landscapes, with photo-like grain ────────────────
const scene = (sky1, sky2, hills, sun) => `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="950">
  <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky1}"/><stop offset="1" stop-color="${sky2}"/></linearGradient></defs>
  <rect width="1500" height="950" fill="url(#s)"/><circle cx="${sun}" cy="330" r="80" fill="#fff6dc" opacity=".9"/>
  <path d="M0 620 Q260 420 520 560 T1040 500 T1500 590 V950 H0Z" fill="${hills[0]}"/>
  <path d="M0 720 Q340 560 700 690 T1500 660 V950 H0Z" fill="${hills[1]}"/>
  <path d="M0 830 Q420 710 860 810 T1500 780 V950 H0Z" fill="${hills[2]}"/></svg>`;
const SCENES = [
  scene("#7fb2d6", "#f3dcc0", ["#8fa9a8", "#5f8475", "#2f5a4a"], 1080),
  scene("#3d4f7d", "#e9a07c", ["#8a6f86", "#5b4a68", "#2f2a45"], 420),
  scene("#a9cfe6", "#eef3ec", ["#b9c9a4", "#8aa86c", "#527a3f"], 1200),
];
const photo = async (i, grain) => {
  const { data, info } = await sharp(Buffer.from(SCENES[i % SCENES.length])).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let seed = 11 + i;
  if (grain) for (let k = 0; k < data.length; k++) data[k] = Math.max(0, Math.min(255, data[k] + (((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5) * 26));
  const img = sharp(data, { raw: info });
  return grain ? img.png().toBuffer() : img.jpeg({ quality: 82 }).toBuffer();
};

const INK = rgb(0.13, 0.13, 0.15);
const GREY = rgb(0.4, 0.4, 0.43);
const BODY =
  "The northern loop opened to walkers in April after two winters of repair work. Volunteers rebuilt eleven footbridges, reset the drainage along the ridge and replaced most of the older signs. Visitor numbers have risen every month since, and the car park at the lower gate now fills by ten on most weekends.";

function paragraph(page, font, text, x, y, width, size = 11, color = INK) {
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width) {
      page.drawText(line, { x, y, size, font, color });
      y -= size * 1.55;
      line = word;
    } else line = next;
  }
  page.drawText(line, { x, y, size, font, color });
  return y - size * 1.55;
}

async function report(pages, grain) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const titles = ["Trail report 2026", "Getting there", "The northern loop", "Bridges and signs", "What visitors said", "Costs", "Next year", "Contacts"];
  for (let i = 0; i < pages; i++) {
    const p = doc.addPage([595, 842]);
    p.drawText(titles[i], { x: 56, y: 762, size: i ? 22 : 30, font: bold, color: INK });
    let y = 726;
    if (i % 3 !== 1) {
      const bytes = await photo(i, grain && i === 0);
      const img = grain && i === 0 ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      p.drawImage(img, { x: 56, y: 430, width: 483, height: 306 });
      y = 400;
    }
    y = paragraph(p, font, BODY, 56, y, 483) - 12;
    y = paragraph(p, font, BODY.split(". ").slice(1).join(". "), 56, y, 483) - 12;
    if (i % 3 === 1) for (const [a, b] of [["By train", "Alder Bridge, then a 20 minute walk"], ["By bus", "Route 14 stops at the lower gate"], ["By car", "Free parking until 6 pm"]]) {
      p.drawText(a, { x: 56, y, size: 11, font: bold, color: INK });
      p.drawText(b, { x: 170, y, size: 11, font, color: INK });
      y -= 24;
    }
    p.drawText(String(i + 1), { x: 294, y: 44, size: 10, font, color: GREY });
  }
  return doc.save();
}

async function formPdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const p = doc.addPage([595, 700]);
  const form = doc.getForm();
  p.drawText("Room booking request", { x: 56, y: 632, size: 24, font: bold, color: INK });
  p.drawText("Alder Bridge Community Centre", { x: 56, y: 610, size: 11, font, color: GREY });
  const row = (label, y) => p.drawText(label, { x: 56, y: y + 8, size: 11, font, color: INK });
  [["Full name", "full_name", 550], ["Phone", "phone", 508], ["Date needed", "date_needed", 466]].forEach(([label, name, y]) => {
    row(label, y);
    form.createTextField(name).addToPage(p, { x: 170, y, width: 360, height: 26 });
  });
  row("Room", 424);
  const room = form.createDropdown("room");
  room.addOptions(["Garden room", "Main hall", "Kitchen"]);
  room.addToPage(p, { x: 170, y: 424, width: 220, height: 26 });
  row("I need", 384);
  [["Chairs", 170], ["Projector", 270], ["Parking", 390]].forEach(([l, x]) => {
    form.createCheckBox(l.toLowerCase()).addToPage(p, { x, y: 388, width: 16, height: 16 });
    p.drawText(l, { x: x + 24, y: 392, size: 11, font, color: INK });
  });
  paragraph(p, font, "By signing, I agree to leave the room as I found it and to pay for any damage caused during my booking.", 56, 330, 480, 11);
  p.drawText("Signature", { x: 56, y: 218, size: 11, font, color: INK });
  p.drawLine({ start: { x: 170, y: 212 }, end: { x: 420, y: 212 }, thickness: 1, color: GREY });
  return doc.save();
}

async function letterDocx() {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, ImageRun, WidthType } = docx;
  const text = (t) => new Paragraph({ spacing: { after: 160 }, children: [new TextRun(t)] });
  return Packer.toBuffer(new Document({ sections: [{ children: [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun("Spring programme")] }),
    text("Thank you to everyone who sent in ideas. This is the plan for the season, with dates, places and who to ask."),
    new Paragraph({ children: [new ImageRun({ type: "jpg", data: await photo(2), transformation: { width: 600, height: 300 } })] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Dates")] }),
    new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [["Event", "Date", "Place"], ["Seed swap", "14 March", "Main hall"], ["Bridge walk", "4 April", "Lower gate"], ["Open day", "16 May", "Garden room"]].map((r) => new TableRow({ children: r.map((c) => new TableCell({ children: [new Paragraph(c)] })) })) }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Helping out")] }),
    text(BODY), text(BODY),
    new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Costs")] }),
    text(BODY), text(BODY), text(BODY),
  ] }] }));
}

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
