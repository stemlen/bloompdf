// Made-up documents used for the pictures on the home page and in the guides.
import * as docx from "docx";
import ExcelJS from "exceljs";
import PptxGenJS from "pptxgenjs";
import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import sharp from "sharp";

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
export const photo = async (i, grain) => {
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

export function paragraph(page, font, text, x, y, width, size = 11, color = INK) {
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

export async function report(pages, grain) {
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

export async function formPdf() {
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

export async function letterDocx() {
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

/** A short agreement with the kind of details people edit, sign or black out. */
export async function agreementPdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const p = doc.addPage([595, 842]);
  p.drawText("Studio rental agreement", { x: 56, y: 762, size: 26, font: bold, color: INK });
  let y = 724;
  for (const [a, b] of [["Tenant", "Amara Osei"], ["Phone", "555 0142"], ["Account number", "0000 4821 7730"], ["Start date", "1 March 2027"], ["Monthly rent", "$640"]]) {
    p.drawText(a, { x: 56, y, size: 12, font: bold, color: INK });
    p.drawText(b, { x: 190, y, size: 12, font, color: INK });
    y -= 24;
  }
  y -= 14;
  for (const [h, t] of [
    ["1. The space", "The studio is on the first floor of the Alder Bridge Community Centre. It includes the main room, the store cupboard and shared use of the kitchen."],
    ["2. Rent", "Rent is due on the first day of each month. If it is more than ten days late, the owner may charge a fee of $20."],
    ["3. Looking after it", "The tenant keeps the studio clean and tells the owner about any damage within two days. Walls may be painted with written permission."],
    ["4. Leaving", "Either side can end this agreement by giving one month of notice in writing. The deposit is returned within fourteen days."],
  ]) {
    p.drawText(h, { x: 56, y, size: 14, font: bold, color: INK });
    y = paragraph(p, font, t, 56, y - 22, 483) - 14;
  }
  p.drawText("Signature", { x: 56, y: 150, size: 12, font: bold, color: INK });
  p.drawLine({ start: { x: 56, y: 92 }, end: { x: 300, y: 92 }, thickness: 1, color: GREY });
  p.drawText("Tenant", { x: 56, y: 76, size: 10, font, color: GREY });
  return doc.save();
}

/** Prices in a plain table, for PDF to Excel. */
/** A form that is only printed: lines and boxes, but nothing to click. */
export async function printedFormPdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const p = doc.addPage([595, 700]);
  p.drawText("Volunteer sign-up", { x: 56, y: 632, size: 24, font: bold, color: INK });
  p.drawText("Alder Bridge Community Centre", { x: 56, y: 610, size: 11, font, color: GREY });
  ["Full name", "Phone", "Email", "Free from (date)"].forEach((label, i) => {
    const y = 556 - i * 42;
    p.drawText(`${label}:`, { x: 56, y, size: 12, font, color: INK });
    p.drawLine({ start: { x: 170, y: y - 3 }, end: { x: 520, y: y - 3 }, thickness: 1, color: GREY });
  });
  p.drawText("I can help with:", { x: 56, y: 374, size: 12, font, color: INK });
  ["Painting", "Gardening", "Cooking"].forEach((l, i) => {
    p.drawRectangle({ x: 170 + i * 120, y: 371, width: 14, height: 14, borderWidth: 1, borderColor: INK });
    p.drawText(l, { x: 192 + i * 120, y: 374, size: 12, font, color: INK });
  });
  return doc.save();
}

/** A notice with spelling mistakes in it. */
export async function noticePdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const p = doc.addPage([595, 842]);
  p.drawText("Village feild day", { x: 56, y: 762, size: 28, font: bold, color: INK });
  let y = 716;
  for (const t of [
    "Our yearly field day is on Saturday 12 June 2027, from 10 am untill 4 pm. Everyone in the village is wellcome, and entry is free.",
    "Bring a picnic and something to sit on. If it rains, we will move in to the main hall, wich has room for about 200 poeple.",
    "We still need volunteers to put up tents and run the childrens races. Please tell Luca at the comunity centre before the end of may.",
  ]) y = paragraph(p, font, t, 56, y, 483, 13) - 16;
  return doc.save();
}

export async function resumePdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const p = doc.addPage([595, 842]);
  p.drawText("Amara Osei", { x: 56, y: 768, size: 28, font: bold, color: INK });
  p.drawText("555 0142   |   amara@example.com   |   Alder Bridge", { x: 56, y: 744, size: 11, font, color: GREY });
  let y = 706;
  for (const [h, lines] of [
    ["Profile", ["I am a person who has worked for about six years in community centres and I have done a lot of different things there, such as looking after bookings and also helping with events of different kinds and sizes."]],
    ["Experience", ["Bookings coordinator, Alder Bridge Community Centre, 2023 to now. Looks after 40 room bookings a week and trains new volunteers.", "Events assistant, Lower Gate Hall, 2020 to 2023. Helped run 25 events a year for up to 200 guests."]],
    ["Education", ["Diploma in Event Management, Northside College, 2020"]],
    ["Skills", ["Scheduling, budgeting, first aid, spreadsheets, speaking to groups"]],
  ]) {
    p.drawText(h, { x: 56, y, size: 15, font: bold, color: INK });
    y -= 22;
    for (const t of lines) y = paragraph(p, font, t, 56, y, 483, 11.5) - 8;
    y -= 14;
  }
  return doc.save();
}

export async function pricesPdf() {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const p = doc.addPage([595, 842]);
  p.drawText("Plant sale 2027", { x: 56, y: 762, size: 26, font: bold, color: INK });
  [["Plant", "Pots", "Price", "Total"], ["Lavender", "24", "4.50", "108.00"], ["Rosemary", "18", "3.75", "67.50"], ["Sage", "30", "3.25", "97.50"], ["Thyme", "42", "2.95", "123.90"], ["Mint", "36", "2.50", "90.00"], ["Bay", "8", "12.00", "96.00"]].forEach((r, i) => {
    const y = 710 - i * 28;
    r.forEach((c, k) => p.drawText(c, { x: [56, 230, 330, 440][k], y, size: 12, font: i ? font : bold, color: INK }));
    p.drawLine({ start: { x: 56, y: y - 9 }, end: { x: 530, y: y - 9 }, thickness: i ? 0.5 : 1.2, color: GREY });
  });
  return doc.save();
}

const PAPER = (w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 700 940"><rect width="700" height="940" fill="#fbfaf6"/>
  <g font-family="Helvetica, Arial, sans-serif" fill="#26262b"><text x="60" y="110" font-size="40" font-weight="700">Garden club notes</text>
  ${["The spring meeting is on Tuesday 9 March at 7 pm.", "Please bring seeds to swap and a chair if you can.", "We need three people to help with the compost bins.", "Tools are kept in the green shed behind the hall.", "The key is with Priya until the end of April.", "", "Money: we have 214 pounds after the plant sale.", "Next job: repair the north fence before the lambs arrive."].map((t, i) => `<text x="60" y="${190 + i * 48}" font-size="24">${t}</text>`).join("")}</g></svg>`;

/** A page of typed notes as a picture inside a PDF, like a scan. */
export async function scannedPdf() {
  const img = await sharp(Buffer.from(PAPER(1400, 1880))).jpeg({ quality: 88 }).toBuffer();
  const doc = await PDFDocument.create();
  doc.addPage([595, 800]).drawImage(await doc.embedJpg(img), { x: 0, y: 0, width: 595, height: 800 });
  return doc.save();
}

/** The same notes photographed on a dark table, at an angle. */
export async function paperPhoto() {
  const paper = await sharp(Buffer.from(PAPER(980, 1316))).rotate(-7, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  return sharp({ create: { width: 1500, height: 1900, channels: 3, background: "#4a3a31" } }).composite([{ input: paper, gravity: "centre" }]).jpeg({ quality: 88 }).toBuffer();
}

export async function sidewaysPdf() {
  const doc = await PDFDocument.load(await report(6, false));
  doc.getPages().forEach((p, i) => (i === 1 || i === 3) && p.setRotation(degrees(270)));
  return doc.save();
}

/** A PDF whose page index has been cut off, so strict readers refuse it. */
export async function damagedPdf() {
  const bytes = Buffer.from(await (await PDFDocument.load(await report(3, false))).save({ useObjectStreams: false }));
  return bytes.subarray(0, bytes.lastIndexOf("xref") - 1);
}

export async function budgetXlsx() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Budget");
  ws.columns = [22, 12, 12, 12, 12].map((width) => ({ width }));
  ws.addRow(["Item", "Spring", "Summer", "Autumn", "Total"]).font = { bold: true };
  [["Footbridges", 1200, 800, 450], ["Signs", 340, 120, 0], ["Tools", 210, 95, 160], ["Printing", 75, 60, 90], ["Refreshments", 130, 240, 110]].forEach((r) => ws.addRow([...r, r[1] + r[2] + r[3]]));
  ws.getColumn(5).font = { bold: true };
  const dates = wb.addWorksheet("Dates");
  [["Event", "Date"], ["Seed swap", "14 March"], ["Bridge walk", "4 April"], ["Open day", "16 May"]].forEach((r) => dates.addRow(r));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export async function slidesPptx() {
  const p = new PptxGenJS();
  p.layout = "LAYOUT_16x9";
  const text = { fontFace: "Arial", color: "26262B" };
  const one = p.addSlide();
  one.background = { color: "2F5A4A" };
  one.addText("Volunteer day", { x: 0.7, y: 1.8, w: 8, h: 1, fontSize: 48, bold: true, fontFace: "Arial", color: "FFFFFF" });
  one.addText("Saturday 4 April 2027", { x: 0.7, y: 2.9, w: 8, h: 0.6, fontSize: 22, fontFace: "Arial", color: "DCE9E3" });
  const two = p.addSlide();
  two.addText("What we'll do", { x: 0.7, y: 0.4, w: 5, h: 0.8, fontSize: 32, bold: true, ...text });
  two.addText(["Rebuild two footbridges", "Clear the drains on the ridge", "Paint the lower gate"].map((t) => ({ text: t, options: { bullet: true, breakLine: true } })), { x: 0.7, y: 1.4, w: 4.4, h: 2.6, fontSize: 20, ...text });
  two.addImage({ data: `image/jpeg;base64,${(await photo(0)).toString("base64")}`, x: 5.4, y: 1.4, w: 4, h: 2.53 });
  const three = p.addSlide();
  three.addText("What to bring", { x: 0.7, y: 0.4, w: 8, h: 0.8, fontSize: 32, bold: true, ...text });
  three.addText("Gloves, boots and a packed lunch. We have the tools.", { x: 0.7, y: 1.4, w: 8, h: 1, fontSize: 20, ...text });
  return p.write({ outputType: "nodebuffer" });
}

export const NOTES_MD = `# Volunteer day

Meet at the **lower gate** at 9:30.

## Jobs

- Rebuild two footbridges
- Clear the drains
- Paint the gate

| Team | Leader | Place |
| --- | --- | --- |
| Bridges | Amara | North loop |
| Drains | Luca | Ridge |

> Lunch is at one, whatever the weather.
`;

export const LETTER_TXT = `Dear neighbours,

The northern loop will be closed on Saturday 4 April while volunteers rebuild two footbridges. The path by the river stays open all day.

If you would like to help, come to the lower gate at 9:30. Bring gloves and a packed lunch. We have the tools.

With thanks,
The Alder Bridge walking group
`;

export const RECIPE_HTML = `<!doctype html><title>Lentil soup</title><style>body{font-family:Georgia,serif;color:#26262b}h1{color:#2f5a4a}td,th{border-bottom:1px solid #ccc;padding:6px 14px 6px 0;text-align:left}</style>
<h1>Lentil soup</h1><p>Serves six. Takes about 40 minutes, most of it waiting.</p><h2>You need</h2>
<table><tr><th>Ingredient</th><th>How much</th></tr><tr><td>Red lentils</td><td>300 g</td></tr><tr><td>Carrots</td><td>4</td></tr><tr><td>Onions</td><td>2</td></tr><tr><td>Vegetable stock</td><td>1.5 litres</td></tr></table>
<h2>What to do</h2><ol><li>Soften the onions and carrots in oil for ten minutes.</li><li>Add the lentils and stock, then simmer for 25 minutes.</li><li>Blend half of it and stir it back in.</li></ol>`;
