/**
 * pdfConvert.ts
 * PDF → JPG/PNG, Word, Excel, PowerPoint and PDF/A — all in the browser.
 */
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFString, PDFHeader } from "pdf-lib";
import JSZip from "jszip";
import { openPdf, type PDFDocumentProxy, type PDFPageProxy } from "./pdfjs";
import { pdfTables, type PdfTable } from "./editorEngine";
import { MIME, baseName, canvasToBlob, nextFrame } from "./fileUtils";

type Progress = (pct: number, stage?: string) => void;

// ─── Rendering ───────────────────────────────────────────────────────────────

export async function renderPage(page: PDFPageProxy, scale: number, background = "#ffffff"): Promise<HTMLCanvasElement> {
  const vp = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(vp.width));
  canvas.height = Math.max(1, Math.floor(vp.height));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser couldn't create a drawing surface.");
  if (background !== "transparent") {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  await page.render({ canvasContext: ctx, viewport: vp, canvas, background: background === "transparent" ? "rgba(0,0,0,0)" : background } as never).promise;
  return canvas;
}

/** Caps the scale so a single page never exceeds ~40 megapixels. */
function safeScale(page: PDFPageProxy, scale: number) {
  const vp = page.getViewport({ scale: 1 });
  const max = Math.sqrt(40_000_000 / (vp.width * vp.height));
  return Math.min(scale, max);
}

// ─── PDF → images ────────────────────────────────────────────────────────────

export interface ImageExportOptions {
  format: "jpg" | "png";
  dpi: number;
  quality: number; // 0..1 (jpg)
  pages: number[];
  zip: boolean;
}

export async function pdfToImages(file: Blob, name: string, o: ImageExportOptions, onProgress: Progress) {
  const pdf = await openPdf(file);
  const out: { name: string; blob: Blob }[] = [];
  const pad = String(pdf.numPages).length;
  const base = baseName(name);
  try {
    for (let i = 0; i < o.pages.length; i++) {
      const n = o.pages[i];
      onProgress(5 + (85 * i) / o.pages.length, `Rendering page ${n}`);
      const page = await pdf.getPage(n);
      const canvas = await renderPage(page, safeScale(page, o.dpi / 72), o.format === "png" ? "transparent" : "#ffffff");
      const blob = await canvasToBlob(canvas, o.format === "png" ? MIME.png : MIME.jpg, o.quality);
      canvas.width = canvas.height = 0;
      page.cleanup();
      out.push({ name: `${base}_page-${String(n).padStart(pad, "0")}.${o.format}`, blob });
      await nextFrame();
    }
  } finally {
    await pdf.loadingTask.destroy();
  }
  if (o.zip && out.length > 1) {
    onProgress(92, "Packing ZIP");
    const zip = new JSZip();
    for (const f of out) zip.file(f.name, f.blob);
    const blob = await zip.generateAsync({ type: "blob", mimeType: MIME.zip });
    return [{ name: `${base}_images.zip`, blob }, ...out];
  }
  return out;
}

// ─── Text layout extraction ──────────────────────────────────────────────────

export interface TextItem { str: string; x: number; y: number; w: number; size: number; bold: boolean; italic: boolean }
export interface Line { items: TextItem[]; text: string; x: number; right: number; y: number; size: number; bold: boolean }
export interface PageText { width: number; height: number; lines: Line[]; items: TextItem[] }

async function fontFlags(page: PDFPageProxy, names: string[]) {
  const flags = new Map<string, { bold: boolean; italic: boolean }>();
  try {
    await page.getOperatorList();
    for (const n of names) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const f: any = page.commonObjs.has(n) ? page.commonObjs.get(n) : null;
        const nm = String(f?.name ?? f?.loadedName ?? "").toLowerCase();
        flags.set(n, { bold: /bold|black|heavy|semibold|demi/.test(nm) || !!f?.bold, italic: /italic|oblique/.test(nm) || !!f?.italic });
      } catch { /* ignore */ }
    }
  } catch { /* ignore */ }
  return flags;
}

export async function extractPageText(page: PDFPageProxy): Promise<PageText> {
  const vp = page.getViewport({ scale: 1 });
  const tc = await page.getTextContent();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = (tc.items as any[]).filter((it) => typeof it.str === "string");
  const flags = await fontFlags(page, [...new Set(raw.map((r) => r.fontName as string))]);
  const items: TextItem[] = [];
  for (const it of raw) {
    if (!it.str) continue;
    const [a, b, , , e, f] = it.transform as number[];
    const size = Math.hypot(a, b) || it.height || 10;
    const [x, y] = vp.convertToViewportPoint(e, f);
    const fl = flags.get(it.fontName) ?? { bold: false, italic: false };
    items.push({ str: it.str, x, y, w: it.width || it.str.length * size * 0.5, size, bold: fl.bold, italic: fl.italic });
  }

  // Group into lines by baseline.
  items.sort((p, q) => p.y - q.y || p.x - q.x);
  const lines: Line[] = [];
  for (const it of items) {
    if (!it.str.trim() && it.w < 1) continue;
    const ln = lines.find((l) => Math.abs(l.y - it.y) < Math.max(2, Math.min(l.size, it.size) * 0.45));
    if (ln) ln.items.push(it);
    else lines.push({ items: [it], text: "", x: 0, right: 0, y: it.y, size: it.size, bold: false });
  }
  for (const l of lines) {
    l.items.sort((p, q) => p.x - q.x);
    let text = "";
    let prevEnd = -Infinity;
    for (const it of l.items) {
      const gap = it.x - prevEnd;
      if (text && gap > it.size * 0.18 && !text.endsWith(" ") && !it.str.startsWith(" ")) text += " ";
      text += it.str;
      prevEnd = it.x + it.w;
    }
    l.text = text.replace(/\s+/g, " ").trim();
    l.x = l.items[0].x;
    l.right = Math.max(...l.items.map((i) => i.x + i.w));
    const sizes = l.items.filter((i) => i.str.trim()).map((i) => i.size);
    l.size = sizes.length ? sizes.sort((p, q) => p - q)[Math.floor(sizes.length / 2)] : l.size;
    const chars = l.items.reduce((s, i) => s + i.str.length, 0);
    const boldChars = l.items.filter((i) => i.bold).reduce((s, i) => s + i.str.length, 0);
    l.bold = chars > 0 && boldChars / chars > 0.6;
  }
  lines.sort((p, q) => p.y - q.y);
  return { width: vp.width, height: vp.height, lines: lines.filter((l) => l.text), items };
}

// ─── PDF → Excel ─────────────────────────────────────────────────────────────

// 1,234.50 and also 1,20,000 as written in India.
const NUM_RE = /^\(?-?([$€£¥₹]?)\s?(?:\d{1,3}(?:[,\s]\d{3})+|\d{1,2}(?:,\d{2})*,\d{3}|\d+)(?:\.\d+)?\s?%?\)?$/;

function toCellValue(s: string): { v: string | number; fmt?: string } {
  const t = s.trim();
  const match = NUM_RE.exec(t);
  const digits = t.replace(/\D/g, "");
  // Codes and account numbers stay as they are written: 00123, or 16 digits.
  if (!match || /^0\d/.test(t) || digits.length > 15) return { v: t };
  const neg = (t.startsWith("(") && t.endsWith(")")) || t.startsWith("-");
  const pct = t.includes("%");
  const n = parseFloat(t.replace(/[()$€£¥₹%,\s-]/g, ""));
  if (Number.isNaN(n)) return { v: t };
  const dec = /\.(\d+)/.exec(t)?.[1].length ?? 0;
  // 12.5 / 100 is not exactly 0.125 on a computer, so round to what was written.
  const val = Number(((neg ? -n : n) / (pct ? 100 : 1)).toFixed(dec + (pct ? 2 : 0)));
  const plain = `${/\d[,\s]\d/.test(t) ? "#,##0" : "0"}${dec ? `.${"0".repeat(dec)}` : ""}`;
  const fmt = pct ? `${plain}%` : match[1] ? `"${match[1]}"${plain}` : plain === "0" ? undefined : plain;
  return { v: val, fmt };
}

/** Splits each line into cells by horizontal gaps, then snaps cells to shared column anchors. */
function tableFromPage(pt: PageText): string[][] {
  const rows = pt.lines.map((l) => {
    const cells: { x: number; text: string }[] = [];
    let cur: { x: number; text: string; end: number } | null = null;
    for (const it of l.items) {
      // A wide space is the gap between two columns, not part of the words.
      if (!it.str.trim()) {
        if (cur && it.w < it.size * 1.1) cur.end = Math.max(cur.end, it.x + it.w);
        continue;
      }
      const gap = cur ? it.x - cur.end : Infinity;
      if (cur && gap < it.size * 1.1) {
        cur.text += (gap > it.size * 0.18 && !cur.text.endsWith(" ") ? " " : "") + it.str;
        cur.end = it.x + it.w;
      } else {
        if (cur) cells.push({ x: cur.x, text: cur.text.trim() });
        cur = { x: it.x, text: it.str, end: it.x + it.w };
      }
    }
    if (cur) cells.push({ x: cur.x, text: cur.text.trim() });
    return cells;
  });

  // Column anchors from all cell starts (clustered).
  const xs = rows.flat().map((c) => c.x).sort((a, b) => a - b);
  const anchors: number[] = [];
  for (const x of xs) {
    if (!anchors.length || x - anchors[anchors.length - 1] > 14) anchors.push(x);
  }
  return rows.map((cells) => {
    const row: string[] = new Array(anchors.length).fill("");
    for (const c of cells) {
      let idx = 0;
      for (let i = 0; i < anchors.length; i++) if (anchors[i] <= c.x + 7) idx = i;
      row[idx] = row[idx] ? `${row[idx]} ${c.text}` : c.text;
    }
    return row;
  });
}

export interface ExcelResult {
  blob: Blob;
  /** Tables found; 0 means every line of text was put in rows instead. */
  tables: number;
}

export async function pdfToXlsx(file: Blob, o: { singleSheet: boolean; detectNumbers: boolean; onlyTables: boolean }, onProgress: Progress): Promise<ExcelResult> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "BloomPDF";

  let tables: PdfTable[] = [];
  if (o.onlyTables) {
    try {
      tables = await pdfTables(file, onProgress);
    } catch (e) {
      // Damaged or restricted files: the reader below copes with more of them.
      console.warn("[BloomPDF] Table finder:", e);
    }
  }
  const parts = tables.length ? tables : await linesAsRows(file, onProgress);
  if (!parts.some((t) => t.rows.length)) throw new Error("No text was found in this PDF. If it's a scan, run OCR PDF first, then convert.");

  onProgress(92, "Writing the spreadsheet");
  const single = o.singleSheet ? wb.addWorksheet(tables.length ? "Tables" : "PDF data") : null;
  const used = new Map<number, number>();
  for (const { page, rows } of parts) {
    if (!rows.length) continue;
    const nth = (used.get(page) ?? 0) + 1;
    used.set(page, nth);
    const ws = single ?? wb.addWorksheet(`Page ${page + 1}${nth > 1 ? ` (${nth})` : ""}`);
    if (single && ws.rowCount) ws.addRow([]);
    rows.forEach((cells, i) => {
      const values = cells.map((c) => (o.detectNumbers ? toCellValue(c) : { v: c, fmt: undefined }));
      const row = ws.addRow(values.map(({ v }) => (v === "" ? null : v)));
      values.forEach(({ fmt }, c) => {
        if (fmt) row.getCell(c + 1).numFmt = fmt;
      });
      if (i === 0) row.font = { bold: true };
    });
  }
  for (const ws of wb.worksheets) {
    ws.columns?.forEach((col) => {
      let max = 6;
      col.eachCell?.({ includeEmpty: false }, (c) => {
        max = Math.max(max, String(c.value ?? "").length);
      });
      col.width = Math.min(60, max + 2);
    });
  }
  const buf = await wb.xlsx.writeBuffer();
  return { blob: new Blob([buf], { type: MIME.xlsx }), tables: tables.length };
}

/** Every line of text as a row, split where there are wide gaps. */
async function linesAsRows(file: Blob, onProgress: Progress): Promise<PdfTable[]> {
  const pdf = await openPdf(file);
  try {
    const out: PdfTable[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      onProgress(5 + (85 * (n - 1)) / pdf.numPages, `Reading page ${n} of ${pdf.numPages}`);
      const page = await pdf.getPage(n);
      out.push({ page: n - 1, rows: tableFromPage(await extractPageText(page)) });
      page.cleanup();
      await nextFrame();
    }
    return out;
  } finally {
    await pdf.loadingTask.destroy();
  }
}

// ─── PDF → PowerPoint ────────────────────────────────────────────────────────

export async function pdfToPptx(file: Blob, o: { dpi: number; notes: boolean; title?: string }, onProgress: Progress): Promise<Blob> {
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS();
  const pdf = await openPdf(file);
  try {
    const first = await pdf.getPage(1);
    const vp = first.getViewport({ scale: 1 });
    const wIn = vp.width / 72, hIn = vp.height / 72;
    // PowerPoint slides max out at 56in; scale big pages down proportionally.
    const k = Math.min(1, 56 / Math.max(wIn, hIn));
    pptx.defineLayout({ name: "BLOOM_PDF", width: wIn * k, height: hIn * k });
    pptx.layout = "BLOOM_PDF";
    if (o.title) pptx.title = o.title;
    pptx.author = "BloomPDF";
    for (let n = 1; n <= pdf.numPages; n++) {
      onProgress(5 + (85 * (n - 1)) / pdf.numPages, `Converting page ${n} of ${pdf.numPages}`);
      const page = n === 1 ? first : await pdf.getPage(n);
      const pv = page.getViewport({ scale: 1 });
      const canvas = await renderPage(page, safeScale(page, o.dpi / 72));
      const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
      canvas.width = canvas.height = 0;
      const slide = pptx.addSlide();
      // Fit each page inside the slide, preserving its own aspect ratio.
      const sw = wIn * k, sh = hIn * k;
      const fit = Math.min(sw / (pv.width / 72), sh / (pv.height / 72));
      const iw = (pv.width / 72) * fit, ih = (pv.height / 72) * fit;
      slide.addImage({ data: dataUrl, x: (sw - iw) / 2, y: (sh - ih) / 2, w: iw, h: ih });
      if (o.notes) {
        const pt = await extractPageText(page);
        const text = pt.lines.map((l) => l.text).join("\n");
        if (text) slide.addNotes(text);
      }
      page.cleanup();
      await nextFrame();
    }
  } finally {
    await pdf.loadingTask.destroy();
  }
  onProgress(94, "Saving PPTX");
  const out = (await pptx.write({ outputType: "blob" })) as Blob;
  return new Blob([out], { type: MIME.pptx });
}

// ─── PDF → PDF/A ─────────────────────────────────────────────────────────────

/** Builds a compact ICC v2 sRGB display profile (matrix/TRC). */
function srgbIcc(): Uint8Array {
  const tags: { sig: string; data: Uint8Array }[] = [];
  const s15 = (v: number) => {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setInt32(0, Math.round(v * 65536));
    return b;
  };
  const ascii = (s: string) => new TextEncoder().encode(s);
  const cat = (...parts: Uint8Array[]) => {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  };
  const u32 = (v: number) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v); return b; };
  const xyz = (x: number, y: number, z: number) => cat(ascii("XYZ "), u32(0), s15(x), s15(y), s15(z));
  const desc = (() => {
    const t = ascii("sRGB IEC61966-2.1\0");
    return cat(ascii("desc"), u32(0), u32(t.length), t, u32(0), u32(0), new Uint8Array(2), new Uint8Array(1), new Uint8Array(67));
  })();
  const curv = cat(ascii("curv"), u32(0), u32(1), new Uint8Array([0x02, 0x33])); // gamma 2.2
  tags.push({ sig: "desc", data: desc });
  tags.push({ sig: "cprt", data: cat(ascii("text"), u32(0), ascii("No copyright, use freely\0")) });
  tags.push({ sig: "wtpt", data: xyz(0.9642, 1, 0.8249) });
  tags.push({ sig: "rXYZ", data: xyz(0.4361, 0.2225, 0.0139) });
  tags.push({ sig: "gXYZ", data: xyz(0.3851, 0.7169, 0.0971) });
  tags.push({ sig: "bXYZ", data: xyz(0.1431, 0.0606, 0.7141) });
  tags.push({ sig: "rTRC", data: curv });
  tags.push({ sig: "gTRC", data: curv });
  tags.push({ sig: "bTRC", data: curv });

  const pad4 = (n: number) => (n + 3) & ~3;
  let offset = 128 + 4 + tags.length * 12;
  const table: Uint8Array[] = [u32(tags.length)];
  const blobs: Uint8Array[] = [];
  for (const t of tags) {
    table.push(ascii(t.sig), u32(offset), u32(t.data.length));
    const padded = new Uint8Array(pad4(t.data.length));
    padded.set(t.data);
    blobs.push(padded);
    offset += padded.length;
  }
  const size = offset;
  const header = new Uint8Array(128);
  const dv = new DataView(header.buffer);
  dv.setUint32(0, size);
  dv.setUint32(8, 0x02100000);
  header.set(ascii("mntr"), 12);
  header.set(ascii("RGB "), 16);
  header.set(ascii("XYZ "), 20);
  dv.setUint16(24, 2024); dv.setUint16(26, 1); dv.setUint16(28, 1);
  header.set(ascii("acsp"), 36);
  header.set(s15(0.9642), 68); header.set(s15(1), 72); header.set(s15(0.8249), 76);
  return cat(header, ...table, ...blobs);
}

function xmpPacket(o: { part: number; conformance: string; title: string; created: Date; producer: string }) {
  const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return `<?xpacket begin="﻿" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/">
   <pdfaid:part>${o.part}</pdfaid:part>
   <pdfaid:conformance>${o.conformance}</pdfaid:conformance>
   <dc:format>application/pdf</dc:format>
   <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${esc(o.title)}</rdf:li></rdf:Alt></dc:title>
   <xmp:CreateDate>${iso(o.created)}</xmp:CreateDate>
   <xmp:ModifyDate>${iso(new Date())}</xmp:ModifyDate>
   <xmp:MetadataDate>${iso(new Date())}</xmp:MetadataDate>
   <xmp:CreatorTool>BloomPDF</xmp:CreatorTool>
   <pdf:Producer>${esc(o.producer)}</pdf:Producer>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
}

export interface PdfaReport { fontsNotEmbedded: string[]; removed: string[] }

export async function pdfToPdfa(file: Blob, o: { part: 1 | 2 | 3; title?: string }, onProgress: Progress): Promise<{ bytes: Uint8Array; report: PdfaReport }> {
  onProgress(10, "Reading PDF");
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(new Uint8Array(await file.arrayBuffer()), { updateMetadata: false });
  } catch (e) {
    const m = e instanceof Error ? e.message.toLowerCase() : "";
    if (m.includes("encrypt")) throw new Error("PDF/A doesn't allow encryption. Unlock this PDF first, then convert it.");
    throw new Error("This file doesn't look like a valid PDF, or it's damaged.");
  }
  const ctx = doc.context;
  const report: PdfaReport = { fontsNotEmbedded: [], removed: [] };
  const cat = doc.catalog;

  onProgress(35, "Removing forbidden features");
  // JavaScript, auto-actions and embedded launch actions are not allowed.
  const names = cat.lookup(PDFName.of("Names"));
  if (names instanceof PDFDict && names.has(PDFName.of("JavaScript"))) {
    names.delete(PDFName.of("JavaScript"));
    report.removed.push("Document JavaScript");
  }
  if (cat.has(PDFName.of("OpenAction"))) {
    const oa = cat.lookup(PDFName.of("OpenAction"));
    if (oa instanceof PDFDict && oa.lookup(PDFName.of("S")) === PDFName.of("JavaScript")) {
      cat.delete(PDFName.of("OpenAction"));
      report.removed.push("Open action script");
    }
  }
  if (cat.has(PDFName.of("AA"))) { cat.delete(PDFName.of("AA")); report.removed.push("Document auto-actions"); }
  for (const p of doc.getPages()) {
    if (p.node.has(PDFName.of("AA"))) p.node.delete(PDFName.of("AA"));
    if (o.part === 1 && p.node.has(PDFName.of("Group"))) p.node.delete(PDFName.of("Group"));
  }
  // Fonts that aren't embedded break conformance — report them honestly.
  for (const [, obj] of ctx.enumerateIndirectObjects()) {
    if (obj instanceof PDFDict && obj.lookup(PDFName.of("Type")) === PDFName.of("FontDescriptor")) {
      const embedded = obj.has(PDFName.of("FontFile")) || obj.has(PDFName.of("FontFile2")) || obj.has(PDFName.of("FontFile3"));
      if (!embedded) {
        const fn = obj.lookup(PDFName.of("FontName"));
        report.fontsNotEmbedded.push(fn instanceof PDFName ? fn.decodeText() : "Unknown font");
      }
    } else if (obj instanceof PDFDict && obj.lookup(PDFName.of("Type")) === PDFName.of("Font")) {
      const sub = obj.lookup(PDFName.of("Subtype"));
      if (sub === PDFName.of("Type1") && !obj.has(PDFName.of("FontDescriptor"))) {
        const bf = obj.lookup(PDFName.of("BaseFont"));
        report.fontsNotEmbedded.push(bf instanceof PDFName ? bf.decodeText() : "Standard font");
      }
    }
  }
  report.fontsNotEmbedded = [...new Set(report.fontsNotEmbedded)];

  onProgress(60, "Adding colour profile and metadata");
  const icc = ctx.flateStream(srgbIcc(), { N: 3 });
  const iccRef = ctx.register(icc);
  const intent = ctx.obj({
    Type: "OutputIntent",
    S: "GTS_PDFA1",
    OutputConditionIdentifier: PDFString.of("sRGB IEC61966-2.1"),
    Info: PDFString.of("sRGB IEC61966-2.1"),
    RegistryName: PDFString.of("http://www.color.org"),
    DestOutputProfile: iccRef,
  });
  cat.set(PDFName.of("OutputIntents"), ctx.obj([intent]) as PDFArray);

  const title = o.title || doc.getTitle() || baseName((file as File).name ?? "Document");
  doc.setTitle(title, { showInWindowTitleBar: true });
  doc.setProducer("BloomPDF");
  doc.setCreator("BloomPDF");
  const created = doc.getCreationDate() ?? new Date();
  doc.setCreationDate(created);
  doc.setModificationDate(new Date());
  const xmp = ctx.stream(new TextEncoder().encode(xmpPacket({ part: o.part, conformance: "B", title, created, producer: "BloomPDF" })), { Type: "Metadata", Subtype: "XML" });
  cat.set(PDFName.of("Metadata"), ctx.register(xmp));
  cat.set(PDFName.of("MarkInfo"), ctx.obj({ Marked: true }));

  // File identifier is required.
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16))).map((b) => b.toString(16).padStart(2, "0")).join("");
  ctx.trailerInfo.ID = ctx.obj([PDFHexString.of(id), PDFHexString.of(id)]);
  if (o.part === 1) ctx.header = PDFHeader.forVersion(1, 4);

  onProgress(85, "Saving");
  // PDF/A-1 forbids object streams; later parts allow them.
  const bytes = await doc.save({ useObjectStreams: o.part !== 1, updateFieldAppearances: false });
  onProgress(100, "Done");
  return { bytes, report };
}

export async function countPages(file: Blob): Promise<number> {
  const pdf: PDFDocumentProxy = await openPdf(file);
  const n = pdf.numPages;
  await pdf.loadingTask.destroy();
  return n;
}
