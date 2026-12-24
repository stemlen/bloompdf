/**
 * htmlRender.ts
 * Turns HTML into a paginated PDF entirely in the browser.
 *
 * How it works:
 *  1. The HTML is laid out inside a hidden, script-less (sandboxed) iframe at
 *     the page's content width, so the site's own CSS never leaks in.
 *  2. Page breaks are chosen so no text line, image or table row is cut in
 *     half; elements marked `data-page-break` force a new page.
 *  3. Each page slice is painted by the browser itself (SVG foreignObject →
 *     canvas, with an html2canvas fallback for engines that taint the canvas).
 *  4. pdf-lib places the page images and, optionally, an invisible text layer
 *     at the measured word positions so the PDF stays searchable/selectable.
 */

import { PDFDocument, PDFString, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { hiddenTextWriter, type HiddenWord } from "./invisibleText";
import { nextFrame } from "./fileUtils";

export type PageSizeName = "A4" | "Letter" | "Legal";
export type Orientation = "portrait" | "landscape";

export const PAGE_SIZES_PT: Record<PageSizeName, [number, number]> = {
  A4: [595.28, 841.89],
  Letter: [612, 792],
  Legal: [612, 1008],
};

const PX_PER_PT = 96 / 72;
const XHTML = "http://www.w3.org/1999/xhtml";

type Progress = (pct: number, stage?: string) => void;

export interface FlowOptions {
  pageSize?: PageSizeName;
  orientation?: Orientation | "auto";
  /** Page margin in points (default 40pt ≈ 14mm). */
  marginPt?: number;
  /** Extra CSS injected after the defaults. */
  css?: string;
  /** Shrink wide content (spreadsheets) to fit the page width. */
  fitWidth?: boolean;
  /** Carry content that is wider than the page over to extra pages. */
  splitWide?: boolean;
  background?: string;
  pageNumbers?: boolean;
  textLayer?: boolean;
  /** Raster scale (2 ≈ 192 DPI). */
  scale?: number;
  quality?: number;
  title?: string;
  /** Small running header printed at the top of every page. */
  header?: string;
  onProgress?: Progress;
}

export interface FixedPage {
  html: string;
  widthPx: number;
  heightPx: number;
}

/** Sensible document defaults (system fonts only — SVG images can't load web fonts). */
export const DOCUMENT_CSS = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: transparent; }
  body { font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #1a1a1a; word-wrap: break-word; overflow-wrap: anywhere; }
  h1 { font-size: 22pt; margin: 0 0 10pt; line-height: 1.2; }
  h2 { font-size: 17pt; margin: 16pt 0 8pt; line-height: 1.25; }
  h3 { font-size: 14pt; margin: 14pt 0 6pt; }
  h4, h5, h6 { font-size: 12pt; margin: 12pt 0 4pt; }
  p { margin: 0 0 8pt; }
  ul, ol { margin: 0 0 8pt; padding-left: 22pt; }
  li { margin: 2pt 0; }
  img, svg, canvas, video { max-width: 100%; height: auto; }
  table { border-collapse: collapse; margin: 6pt 0 10pt; max-width: 100%; }
  td, th { border: 1px solid #c9c9c9; padding: 4pt 6pt; vertical-align: top; text-align: left; }
  th { background: #f3f3f3; font-weight: 600; }
  pre, code { font-family: Menlo, Consolas, "Courier New", monospace; font-size: 9.5pt; }
  pre { background: #f6f6f6; padding: 8pt; border-radius: 4pt; white-space: pre-wrap; }
  blockquote { margin: 8pt 0; padding: 2pt 12pt; border-left: 3pt solid #ddd; color: #555; }
  a { color: #1d4ed8; }
  hr { border: 0; border-top: 1px solid #ddd; margin: 12pt 0; }
`;

// ─── iframe sandbox ──────────────────────────────────────────────────────────

interface Frame {
  iframe: HTMLIFrameElement;
  doc: Document;
  css: string;
}

function escapeAttr(s: string) {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
}

async function mountFrame(bodyHtml: string, css: string, widthPx: number): Promise<Frame> {
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.tabIndex = -1;
  // allow-same-origin lets us measure; no allow-scripts means user HTML can't run code.
  iframe.setAttribute("sandbox", "allow-same-origin");
  Object.assign(iframe.style, {
    position: "fixed",
    left: "-30000px",
    top: "0",
    width: `${widthPx}px`,
    height: "2000px",
    border: "0",
    opacity: "0",
    pointerEvents: "none",
  });
  const srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${bodyHtml}</body></html>`;
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("Timed out preparing the document.")), 30000);
    iframe.onload = () => {
      clearTimeout(t);
      resolve();
    };
    iframe.srcdoc = srcdoc;
    document.body.appendChild(iframe);
  });
  const doc = iframe.contentDocument;
  if (!doc) throw new Error("Could not prepare the document for rendering.");
  // Wait for images and fonts.
  await Promise.all(
    Array.from(doc.images).map((img) => {
      img.removeAttribute("loading");
      return img.complete ? Promise.resolve() : new Promise<void>((r) => { img.onload = img.onerror = () => r(); });
    })
  );
  try { await doc.fonts?.ready; } catch { /* ignore */ }
  return { iframe, doc, css };
}

function unmount(frame: Frame) {
  frame.iframe.remove();
}

function contentHeight(doc: Document) {
  const b = doc.body;
  return Math.ceil(Math.max(b.scrollHeight, b.getBoundingClientRect().height, 1));
}

function setFrameWidth(frame: Frame, w: number) {
  frame.iframe.style.width = `${Math.ceil(w)}px`;
}

/** Inline every <img> as a data URL so it survives being drawn from an SVG image. */
async function inlineImages(doc: Document) {
  const imgs = Array.from(doc.images);
  await Promise.all(
    imgs.map(async (img) => {
      const src = img.getAttribute("src") || "";
      if (!src || src.startsWith("data:")) return;
      try {
        const res = await fetch(img.src);
        const blob = await res.blob();
        const dataUrl: string = await new Promise((r, j) => {
          const fr = new FileReader();
          fr.onload = () => r(fr.result as string);
          fr.onerror = () => j(fr.error);
          fr.readAsDataURL(blob);
        });
        img.setAttribute("src", dataUrl);
      } catch {
        img.removeAttribute("src");
        img.setAttribute("alt", img.alt || "[image]");
      }
    })
  );
}

/**
 * Serializes <body> itself (in the XHTML namespace), so `body { … }` rules and
 * inherited values like unitless line-heights behave exactly as they did when
 * the page was measured.
 */
function serializeBody(doc: Document): string {
  return new XMLSerializer().serializeToString(doc.body);
}

// ─── Pagination ──────────────────────────────────────────────────────────────

/** Vertical extents of things that must not be split across pages. */
function collectAtoms(doc: Document): { top: number; bottom: number }[] {
  const atoms: { top: number; bottom: number }[] = [];
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const range = doc.createRange();
  let n: Node | null;
  while ((n = walker.nextNode())) {
    if (!n.textContent || !n.textContent.trim()) continue;
    range.selectNodeContents(n);
    for (const r of Array.from(range.getClientRects())) {
      if (r.height > 0) atoms.push({ top: r.top, bottom: r.bottom });
    }
  }
  doc.body.querySelectorAll("img, svg, canvas, tr, video, .keep, [data-keep]").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.height > 0) atoms.push({ top: r.top, bottom: r.bottom });
  });
  return atoms;
}

function computeBreaks(doc: Document, pageH: number, totalH: number): number[] {
  const atoms = collectAtoms(doc);
  const forced = Array.from(doc.body.querySelectorAll("[data-page-break]"))
    .map((el) => Math.floor(el.getBoundingClientRect().top))
    .filter((y) => y > 2)
    .sort((a, b) => a - b);

  const starts = [0];
  let y = 0;
  let guard = 0;
  while (y + 1 < totalH && guard++ < 5000) {
    const limit = y + pageH;
    const fb = forced.find((f) => f > y + 2 && f <= limit);
    let next: number;
    if (fb !== undefined) {
      next = fb;
    } else if (limit >= totalH) {
      break;
    } else {
      next = limit;
      let moved = true;
      while (moved) {
        moved = false;
        for (const a of atoms) {
          if (a.top < next && a.bottom > next && a.bottom - a.top < pageH * 0.9 && a.top > y) {
            next = a.top;
            moved = true;
          }
        }
      }
      if (next < y + pageH * 0.35) next = limit; // avoid nearly-empty pages
    }
    next = Math.floor(next);
    if (next <= y) next = limit;
    starts.push(next);
    y = next;
  }
  return starts;
}

// ─── Painting ────────────────────────────────────────────────────────────────

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("The browser couldn't paint this page."));
    img.src = url;
  });
}

let foreignObjectTaints: boolean | null = null;

async function paintSliceForeignObject(
  frame: Frame,
  serializedBody: string,
  layoutPx: number,
  left: number,
  widthPx: number,
  top: number,
  height: number,
  scale: number,
  background: string
): Promise<HTMLCanvasElement> {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${widthPx}" height="${height}" viewBox="0 0 ${widthPx} ${height}">` +
    `<foreignObject x="0" y="0" width="${widthPx}" height="${height}">` +
    `<div xmlns="${XHTML}" style="width:${widthPx}px;height:${height}px;overflow:hidden;position:relative;background:${escapeAttr(background)}">` +
    `<style>${frame.css.replace(/<\/style/gi, "<\\/style")}</style>` +
    `<div style="position:absolute;left:${-left}px;top:${-top}px;width:${layoutPx}px">${serializedBody}</div>` +
    `</div></foreignObject></svg>`;
  // A data: URL (not blob:) keeps Chromium from tainting the canvas.
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  {
    const img = await loadImage(url);
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(widthPx * scale);
    canvas.height = Math.ceil(height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  }
}

async function paintSliceHtml2Canvas(frame: Frame, layoutPx: number, left: number, widthPx: number, top: number, height: number, scale: number, background: string) {
  const { default: html2canvas } = await import("html2canvas-pro");
  return html2canvas(frame.doc.body, {
    scale,
    backgroundColor: background,
    x: left,
    y: top,
    width: widthPx,
    height,
    windowWidth: layoutPx,
    windowHeight: Math.max(height, contentHeight(frame.doc)),
    useCORS: true,
    logging: false,
  });
}

async function paintSlice(frame: Frame, serializedBody: string, layoutPx: number, left: number, widthPx: number, top: number, height: number, scale: number, background: string, quality: number) {
  if (foreignObjectTaints !== true) {
    try {
      const canvas = await paintSliceForeignObject(frame, serializedBody, layoutPx, left, widthPx, top, height, scale, background);
      const blob = await toJpeg(canvas, quality); // throws SecurityError if tainted
      foreignObjectTaints = false;
      return blob;
    } catch (e) {
      if (foreignObjectTaints === false) throw e;
      console.warn("[BloomPDF] Native page painting unavailable, using fallback renderer:", e);
      foreignObjectTaints = true;
    }
  }
  const canvas = await paintSliceHtml2Canvas(frame, layoutPx, left, widthPx, top, height, scale, background);
  return toJpeg(canvas, quality);
}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        async (b) => {
          canvas.width = canvas.height = 0;
          if (!b) return reject(new Error("Couldn't encode page image."));
          resolve(new Uint8Array(await b.arrayBuffer()));
        },
        "image/jpeg",
        quality
      );
    } catch (e) {
      reject(e);
    }
  });
}

// ─── Invisible text layer ────────────────────────────────────────────────────

interface Word { text: string; x: number; y: number; w: number; h: number }

function collectWords(doc: Document): Word[] {
  const words: Word[] = [];
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const range = doc.createRange();
  const re = /\S+/g;
  let n: Node | null;
  while ((n = walker.nextNode())) {
    const t = n.textContent || "";
    if (!t.trim()) continue;
    const parent = n.parentElement;
    if (parent && ["STYLE", "SCRIPT", "NOSCRIPT"].includes(parent.tagName)) continue;
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      range.setStart(n, m.index);
      range.setEnd(n, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) words.push({ text: m[0], x: r.left, y: r.top, w: r.width, h: r.height });
    }
    if (words.length > 200_000) break;
  }
  return words;
}

function safeText(font: PDFFont, s: string): string {
  try {
    font.encodeText(s);
    return s;
  } catch {
    const kept = Array.from(s)
      .filter((ch) => {
        try {
          font.encodeText(ch);
          return true;
        } catch {
          return false;
        }
      })
      .join("");
    return kept;
  }
}

interface Area { left: number; right: number; top: number; bottom: number }

/** Words inside one page's area, placed in PDF points. */
function wordsOnPage(words: Word[], a: Area, ox: number, oy: number, k: number): HiddenWord[] {
  return words
    .filter((w) => w.y >= a.top - 0.5 && w.y + w.h <= a.bottom + 0.5 && w.x >= a.left - 0.5 && w.x < a.right)
    .map((w) => ({ text: w.text, x: ox + (w.x - a.left) * k, y: oy - (w.y - a.top) * k - w.h * k * 0.78, width: w.w * k, size: w.h * k * 0.8 }));
}

interface PageLink { url: string; x: number; y: number; w: number; h: number }

function collectLinks(doc: Document): PageLink[] {
  return Array.from(doc.querySelectorAll("a[href]")).flatMap((a) => {
    const url = a.getAttribute("href")!.trim();
    if (!/^(https?:|mailto:|tel:)/i.test(url)) return [];
    return Array.from(a.getClientRects(), (r) => ({ url, x: r.left, y: r.top, w: r.width, h: r.height }));
  });
}

/** Makes web links clickable on a page that is otherwise a picture. */
function addLinks(pdf: PDFDocument, page: PDFPage, links: PageLink[], a: Area, ox: number, oy: number, k: number) {
  for (const l of links) {
    const x0 = Math.max(l.x, a.left);
    const x1 = Math.min(l.x + l.w, a.right);
    const y0 = Math.max(l.y, a.top);
    const y1 = Math.min(l.y + l.h, a.bottom);
    if (x1 - x0 < 1 || y1 - y0 < 1) continue;
    const rect = [ox + (x0 - a.left) * k, oy - (y1 - a.top) * k, ox + (x1 - a.left) * k, oy - (y0 - a.top) * k];
    page.node.addAnnot(pdf.context.register(pdf.context.obj({ Type: "Annot", Subtype: "Link", Rect: rect, Border: [0, 0, 0], F: 4, A: { S: "URI", URI: PDFString.of(encodeURI(decodeSafely(l.url))) } })));
  }
}

function decodeSafely(url: string) {
  try {
    return decodeURI(url);
  } catch {
    return url;
  }
}

/** Where to cut wide content into pages: at the edge of a column if there is one. */
function computeColumns(doc: Document, pageWPx: number, totalW: number): number[] {
  const edges = Array.from(new Set(Array.from(doc.querySelectorAll("td, th"), (c) => Math.floor(c.getBoundingClientRect().left)))).sort((a, b) => a - b);
  const starts = [0];
  for (let x = 0; x + pageWPx < totalW - 2; ) {
    const cut = edges.filter((e) => e > x + pageWPx * 0.2 && e <= x + pageWPx).pop() ?? x + pageWPx;
    starts.push(cut);
    x = cut;
  }
  return starts;
}

// ─── Public API ──────────────────────────────────────────────────────────────

/** Paginates flowing HTML (documents, web pages, spreadsheets) into a PDF. */
export async function renderHtmlToPdf(bodyHtml: string, opts: FlowOptions = {}): Promise<Uint8Array> {
  const {
    pageSize = "A4",
    orientation = "portrait",
    marginPt = 40,
    css = "",
    fitWidth = false,
    splitWide = false,
    background = "#ffffff",
    pageNumbers = false,
    textLayer = true,
    scale = 2,
    quality = 0.9,
    title,
    header,
    onProgress = () => {},
  } = opts;

  onProgress(5, "Laying out document");
  let [pw, ph] = PAGE_SIZES_PT[pageSize] ?? PAGE_SIZES_PT.A4;
  if (orientation === "landscape") [pw, ph] = [ph, pw];
  const footerPt = pageNumbers ? 18 : 0;
  const contentWPt = pw - marginPt * 2;
  let widthPx = Math.round(contentWPt * PX_PER_PT);

  const frame = await mountFrame(bodyHtml, DOCUMENT_CSS + css, widthPx);
  try {
    await inlineImages(frame.doc);

    // Auto orientation: flip to landscape when content is much wider than portrait.
    if (orientation === "auto" || fitWidth) {
      const natural = Math.max(frame.doc.body.scrollWidth, frame.doc.documentElement.scrollWidth);
      if (orientation === "auto" && natural > widthPx * 1.12 && pw < ph) {
        [pw, ph] = [ph, pw];
        const w2 = Math.round((pw - marginPt * 2) * PX_PER_PT);
        widthPx = w2;
        setFrameWidth(frame, widthPx);
      }
      const natural2 = Math.max(frame.doc.body.scrollWidth, frame.doc.documentElement.scrollWidth);
      if (fitWidth && natural2 > widthPx + 2) {
        widthPx = natural2 + 2;
        setFrameWidth(frame, widthPx);
      }
    }
    // Wide content keeps its size and runs on to extra pages.
    let layoutPx = widthPx;
    if (splitWide && !fitWidth) {
      const natural = Math.max(frame.doc.body.scrollWidth, frame.doc.documentElement.scrollWidth);
      if (natural > widthPx + 2) {
        layoutPx = natural + 2;
        setFrameWidth(frame, layoutPx);
      }
    }
    await nextFrame();

    const realContentWPt = pw - marginPt * 2;
    const realContentHPt = ph - marginPt * 2 - footerPt;
    const k = realContentWPt / widthPx; // pt per CSS px
    const pageHPx = Math.floor(realContentHPt / k);
    const totalH = contentHeight(frame.doc);
    frame.iframe.style.height = `${totalH + 10}px`;
    await nextFrame();

    const starts = computeBreaks(frame.doc, pageHPx, totalH);
    const columns = layoutPx > widthPx ? computeColumns(frame.doc, widthPx, layoutPx) : [0];
    const words = textLayer || layoutPx > widthPx ? collectWords(frame.doc) : [];
    const links = collectLinks(frame.doc);
    const serialized = serializeBody(frame.doc);

    const pdf = await PDFDocument.create();
    if (title) pdf.setTitle(title);
    pdf.setProducer("BloomPDF");
    pdf.setCreator("BloomPDF (bloompdf.app)");
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const writeHidden = hiddenTextWriter(pdf);
    const sheets = columns.flatMap((left, c) => starts.map((_, i) => ({ i, left, right: columns[c + 1] ?? Math.min(layoutPx, left + widthPx) })))
      // Skip the empty right-hand part of narrow sheets.
      .filter((s) => !s.left || words.some((w) => w.x >= s.left && w.x < s.right && w.y >= starts[s.i] - 0.5 && w.y < (starts[s.i + 1] ?? totalH)));

    for (const [sheet, { i, left, right }] of sheets.entries()) {
      const top = starts[i];
      const bottom = i + 1 < starts.length ? starts[i + 1] : totalH;
      const sliceH = Math.max(1, Math.min(bottom - top, pageHPx));
      onProgress(10 + (85 * sheet) / sheets.length, `Rendering page ${sheet + 1} of ${sheets.length}`);
      const jpg = await paintSlice(frame, serialized, layoutPx, left, right - left, top, sliceH, scale, background, quality);
      const img = await pdf.embedJpg(jpg);
      const page = pdf.addPage([pw, ph]);
      if (background.toLowerCase() !== "#ffffff" && background !== "white") {
        const c = hexToRgb(background);
        if (c) page.drawRectangle({ x: 0, y: 0, width: pw, height: ph, color: rgb(c[0], c[1], c[2]) });
      }
      const drawH = sliceH * k;
      const topY = ph - marginPt;
      page.drawImage(img, { x: marginPt, y: topY - drawH, width: (right - left) * k, height: drawH });
      const area = { left, right, top, bottom: top + sliceH };
      if (textLayer) writeHidden(page, wordsOnPage(words, area, marginPt, topY, k));
      addLinks(pdf, page, links, area, marginPt, topY, k);
      if (header) {
        const text = safeText(font, header);
        if (text) page.drawText(text, { x: marginPt, y: ph - Math.max(14, marginPt / 2) - 4, size: 8.5, font, color: rgb(0.55, 0.55, 0.55) });
      }
      if (pageNumbers) {
        const label = `${sheet + 1} / ${sheets.length}`;
        page.drawText(label, {
          x: pw / 2 - font.widthOfTextAtSize(label, 8.5) / 2,
          y: marginPt / 2,
          size: 8.5,
          font,
          color: rgb(0.55, 0.55, 0.55),
        });
      }
      await nextFrame();
    }
    onProgress(97, "Saving PDF");
    return await pdf.save();
  } finally {
    unmount(frame);
  }
}

/** Renders fixed-size pages (e.g. slides) one per PDF page, at their own size. */
export async function renderFixedPagesToPdf(
  pages: FixedPage[],
  opts: { css?: string; textLayer?: boolean; scale?: number; quality?: number; title?: string; onProgress?: Progress } = {}
): Promise<Uint8Array> {
  const { css = "", textLayer = true, scale = 2, quality = 0.9, title, onProgress = () => {} } = opts;
  if (pages.length === 0) throw new Error("There's nothing to render.");
  const pdf = await PDFDocument.create();
  if (title) pdf.setTitle(title);
  pdf.setProducer("BloomPDF");
  const writeHidden = hiddenTextWriter(pdf);

  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    onProgress(5 + (90 * i) / pages.length, `Rendering page ${i + 1} of ${pages.length}`);
    const frame = await mountFrame(
      `<div style="position:relative;width:${p.widthPx}px;height:${p.heightPx}px;overflow:hidden">${p.html}</div>`,
      DOCUMENT_CSS + "body{line-height:1.2}" + css,
      p.widthPx
    );
    try {
      frame.iframe.style.height = `${p.heightPx}px`;
      await inlineImages(frame.doc);
      await nextFrame();
      const serialized = serializeBody(frame.doc);
      const jpg = await paintSlice(frame, serialized, p.widthPx, 0, p.widthPx, 0, p.heightPx, scale, "#ffffff", quality);
      const img = await pdf.embedJpg(jpg);
      const wPt = p.widthPx / PX_PER_PT;
      const hPt = p.heightPx / PX_PER_PT;
      const page = pdf.addPage([wPt, hPt]);
      page.drawImage(img, { x: 0, y: 0, width: wPt, height: hPt });
      const area = { left: 0, right: p.widthPx, top: 0, bottom: p.heightPx };
      if (textLayer) writeHidden(page, wordsOnPage(collectWords(frame.doc), area, 0, hPt, 1 / PX_PER_PT));
      addLinks(pdf, page, collectLinks(frame.doc), area, 0, hPt, 1 / PX_PER_PT);
    } finally {
      unmount(frame);
    }
    await nextFrame();
  }
  onProgress(97, "Saving PDF");
  return pdf.save();
}

function hexToRgb(hex: string): [number, number, number] | null {
  const m = hex.replace("#", "").match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  return m ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255] : null;
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Removes scripts, event handlers and javascript: URLs from untrusted HTML. */
export function sanitizeHtml(html: string): { body: string; css: string } {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script, noscript, iframe, object, embed, link[rel=import], meta[http-equiv]").forEach((el) => el.remove());
  doc.querySelectorAll("*").forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (name.startsWith("on")) el.removeAttribute(attr.name);
      else if ((name === "href" || name === "src" || name === "xlink:href") && /^\s*javascript:/i.test(attr.value)) el.removeAttribute(attr.name);
    }
  });
  const css = Array.from(doc.querySelectorAll("style"))
    .map((s) => s.textContent || "")
    .join("\n");
  doc.querySelectorAll("style").forEach((s) => s.remove());
  return { body: doc.body ? doc.body.innerHTML : "", css };
}
