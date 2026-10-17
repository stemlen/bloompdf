/**
 * officeToHtml.ts
 * Browser-side readers that turn Word (.docx) and Excel (.xlsx) files into
 * styled HTML, ready for htmlRender.renderHtmlToPdf().
 */
import JSZip from "jszip";
import { escapeHtml } from "./htmlRender";

// ─── Word ────────────────────────────────────────────────────────────────────

export interface DocxHtml {
  html: string;
  css: string;
  /** Page size in points read from the document (falls back to A4). */
  pageWidthPt: number;
  pageHeightPt: number;
  marginPt: number;
  warnings: string[];
}

const TWIP_PER_PT = 20;

async function readDocxLayout(buf: ArrayBuffer) {
  const out = { w: 595.28, h: 841.89, margin: 72, font: "", sizePt: 11 };
  try {
    const zip = await JSZip.loadAsync(buf);
    const docXml = await zip.file("word/document.xml")?.async("string");
    if (docXml) {
      // Use the last sectPr (the document's final section).
      const sect = docXml.match(/<w:sectPr[\s\S]*?<\/w:sectPr>/g)?.pop() ?? "";
      const pg = sect.match(/<w:pgSz[^>]*>/)?.[0] ?? "";
      const w = Number(pg.match(/w:w="(\d+)"/)?.[1]);
      const h = Number(pg.match(/w:h="(\d+)"/)?.[1]);
      if (w > 0 && h > 0) {
        out.w = w / TWIP_PER_PT;
        out.h = h / TWIP_PER_PT;
      }
      const mar = sect.match(/<w:pgMar[^>]*>/)?.[0] ?? "";
      const left = Number(mar.match(/w:left="(-?\d+)"/)?.[1]);
      const top = Number(mar.match(/w:top="(-?\d+)"/)?.[1]);
      if (left > 0 || top > 0) out.margin = Math.max(18, Math.min(108, (Math.max(left || 0, top || 0)) / TWIP_PER_PT));
    }
    const stylesXml = await zip.file("word/styles.xml")?.async("string");
    if (stylesXml) {
      const defaults = stylesXml.match(/<w:docDefaults>[\s\S]*?<\/w:docDefaults>/)?.[0] ?? "";
      const font = defaults.match(/w:ascii="([^"]+)"/)?.[1];
      const sz = Number(defaults.match(/<w:sz w:val="(\d+)"/)?.[1]);
      if (font) out.font = font;
      if (sz > 0) out.sizePt = sz / 2;
    }
  } catch {
    /* fall back to defaults */
  }
  return out;
}

/** Common Office fonts → metric-compatible fonts most systems have. */
function fontStack(name: string) {
  const n = name.toLowerCase();
  const serif = /times|cambria|georgia|garamond|book antiqua|palatino/.test(n);
  const mono = /courier|consolas|mono/.test(n);
  const base = mono ? 'Menlo, Consolas, "Courier New", monospace' : serif ? 'Georgia, "Times New Roman", Times, serif' : 'Calibri, Carlito, "Segoe UI", Helvetica, Arial, sans-serif';
  return name ? `"${name.replace(/"/g, "")}", ${base}` : base;
}

export async function docxToHtml(file: Blob): Promise<DocxHtml> {
  const buf = await file.arrayBuffer();
  const sig = new Uint8Array(buf.slice(0, 4));
  if (!(sig[0] === 0x50 && sig[1] === 0x4b)) {
    if (sig[0] === 0xd0 && sig[1] === 0xcf) {
      throw new Error("This is an older .doc file. Open it in Word, Google Docs or LibreOffice and save it as .docx, then try again.");
    }
    throw new Error("This doesn't look like a Word (.docx) document.");
  }
  const layout = await readDocxLayout(buf);
  const mammoth = await import("mammoth");
  const result = await mammoth.convertToHtml(
    { arrayBuffer: buf },
    {
      styleMap: [
        "p[style-name='Title'] => h1.doc-title:fresh",
        "p[style-name='Subtitle'] => p.doc-subtitle:fresh",
        "p[style-name='Quote'] => blockquote:fresh",
        "p[style-name='Intense Quote'] => blockquote.intense:fresh",
        "r[style-name='Strong'] => strong",
        "u => u",
        "strike => s",
        "br[type='page'] => hr.page-break",
      ],
      includeDefaultStyleMap: true,
    }
  );
  const html = result.value.replace(/<hr class="page-break"\s*\/?>/g, '<div data-page-break=""></div>');
  const css = `
    body { font-family: ${fontStack(layout.font)}; font-size: ${layout.sizePt}pt; line-height: 1.4; }
    .doc-title { font-size: 26pt; font-weight: 600; margin-bottom: 4pt; }
    .doc-subtitle { font-size: 14pt; color: #5a5a5a; margin-bottom: 14pt; }
    blockquote.intense { border-left-color: #4472c4; color: #2f5496; font-style: italic; }
    table { width: 100%; }
    td p, th p { margin: 0; }
  `;
  return {
    html: html || "<p></p>",
    css,
    pageWidthPt: layout.w,
    pageHeightPt: layout.h,
    marginPt: layout.margin,
    warnings: result.messages.filter((m) => m.type === "warning").map((m) => m.message),
  };
}

// ─── Excel ───────────────────────────────────────────────────────────────────

/* eslint-disable @typescript-eslint/no-explicit-any */

const THEME_COLORS = ["#FFFFFF", "#000000", "#E7E6E6", "#44546A", "#4472C4", "#ED7D31", "#A5A5A5", "#FFC000", "#5B9BD5", "#70AD47"];

function colorOf(c: any): string | null {
  if (!c) return null;
  if (typeof c.argb === "string" && c.argb.length >= 6) {
    const hex = c.argb.slice(-6);
    return `#${hex}`;
  }
  if (typeof c.theme === "number") return THEME_COLORS[c.theme] ?? null;
  if (typeof c.indexed === "number") {
    if (c.indexed === 64) return null;
    return null;
  }
  return null;
}

function decimalsIn(fmt: string) {
  const m = fmt.match(/\.(0+)/);
  return m ? m[1].length : 0;
}

function formatNumber(v: number, fmt: string | undefined): string {
  const f = fmt || "General";
  if (f === "General" || f === "@") {
    if (Number.isInteger(v)) return String(v);
    return String(parseFloat(v.toPrecision(10)));
  }
  if (/[dmyhs]/i.test(f.replace(/"[^"]*"/g, "")) && !/0/.test(f)) {
    // Serial date
    const d = new Date(Math.round((v - 25569) * 86400 * 1000));
    return /h/i.test(f) ? d.toLocaleString() : d.toLocaleDateString();
  }
  const dec = decimalsIn(f);
  if (f.includes("%")) return `${(v * 100).toFixed(dec)}%`;
  const grouped = f.includes(",");
  let s = grouped
    ? Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec })
    : Math.abs(v).toFixed(dec);
  const sym = f.match(/[$€£¥₹]/)?.[0] ?? "";
  if (sym) s = sym + s;
  if (v < 0) s = f.includes("(") ? `(${s})` : `-${s}`;
  return s;
}

function cellText(cell: any): string {
  const v = cell.value;
  if (v === null || v === undefined) return "";
  const fmt = cell.numFmt as string | undefined;
  if (typeof v === "number") return formatNumber(v, fmt);
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (v instanceof Date) return fmt && /h/i.test(fmt) ? v.toLocaleString() : v.toLocaleDateString();
  if (typeof v === "object") {
    if (Array.isArray(v.richText)) return v.richText.map((r: any) => r.text).join("");
    if ("result" in v) {
      const r = v.result;
      if (r === undefined || r === null) return "";
      if (typeof r === "number") return formatNumber(r, fmt);
      if (r instanceof Date) return r.toLocaleDateString();
      if (typeof r === "object" && "error" in r) return String(r.error);
      return String(r);
    }
    if ("text" in v) return String(v.text);
    if ("error" in v) return String(v.error);
    if ("sharedFormula" in v || "formula" in v) return "";
  }
  return String(v);
}

function isNumeric(cell: any) {
  const v = cell.value;
  return typeof v === "number" || (v && typeof v === "object" && typeof v.result === "number") || v instanceof Date;
}

function borderCss(b: any): string | null {
  if (!b || !b.style) return null;
  const width = b.style === "thick" ? 2.5 : b.style === "medium" ? 1.6 : 1;
  const style = b.style === "dashed" || b.style === "dashDot" ? "dashed" : b.style === "dotted" ? "dotted" : b.style === "double" ? "double" : "solid";
  return `${width}px ${style} ${colorOf(b.color) ?? "#000"}`;
}

export interface SheetInfo {
  name: string;
  rows: number;
  cols: number;
}

export async function loadWorkbook(file: Blob) {
  const buf = await file.arrayBuffer();
  const sig = new Uint8Array(buf.slice(0, 4));
  if (sig[0] === 0xd0 && sig[1] === 0xcf) {
    throw new Error("This is an older .xls file. Open it in Excel, Google Sheets or LibreOffice and save it as .xlsx, then try again.");
  }
  if (!(sig[0] === 0x50 && sig[1] === 0x4b)) throw new Error("This doesn't look like an Excel (.xlsx) workbook.");
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  return wb;
}

export function listSheets(wb: any): SheetInfo[] {
  return wb.worksheets
    .filter((ws: any) => ws.state !== "hidden" && ws.state !== "veryHidden")
    .map((ws: any) => {
      const { rows, cols } = usedRange(ws);
      return { name: ws.name, rows, cols };
    });
}

function usedRange(ws: any) {
  let rows = 0;
  let cols = 0;
  ws.eachRow({ includeEmpty: false }, (row: any, r: number) => {
    row.eachCell({ includeEmpty: false }, (cell: any, c: number) => {
      if (cellText(cell) !== "" || cell.isMerged) {
        if (r > rows) rows = r;
        if (c > cols) cols = c;
      }
    });
  });
  return { rows, cols };
}

export interface XlsxRenderOptions {
  sheets: string[];
  gridlines: boolean;
  showSheetTitle: boolean;
  maxRows?: number;
}

export function workbookToHtml(wb: any, opts: XlsxRenderOptions): { html: string; truncated: boolean } {
  const maxRows = opts.maxRows ?? 3000;
  let truncated = false;
  const parts: string[] = [];

  wb.worksheets
    .filter((ws: any) => opts.sheets.includes(ws.name))
    .forEach((ws: any, idx: number) => {
      const { rows, cols } = usedRange(ws);
      const lastRow = Math.min(rows, maxRows);
      if (rows > maxRows) truncated = true;
      const maxCols = Math.min(cols, 120);

      // Merges: master address → span, and covered cells to skip.
      const spans = new Map<string, { rs: number; cs: number }>();
      const covered = new Set<string>();
      for (const m of Object.values<any>(ws._merges ?? {})) {
        const top = m.top ?? m.model?.top, left = m.left ?? m.model?.left;
        const bottom = m.bottom ?? m.model?.bottom, right = m.right ?? m.model?.right;
        if (!top) continue;
        spans.set(`${top}:${left}`, { rs: bottom - top + 1, cs: right - left + 1 });
        for (let r = top; r <= bottom; r++) for (let c = left; c <= right; c++) if (r !== top || c !== left) covered.add(`${r}:${c}`);
      }

      const colgroup: string[] = [];
      const visibleCols: number[] = [];
      for (let c = 1; c <= maxCols; c++) {
        const col = ws.getColumn(c);
        if (col.hidden) continue;
        visibleCols.push(c);
        const w = Math.round((col.width ?? 8.43) * 7 + 5);
        colgroup.push(`<col style="width:${w}px;min-width:${w}px">`);
      }

      const body: string[] = [];
      for (let r = 1; r <= lastRow; r++) {
        const row = ws.getRow(r);
        if (row.hidden) continue;
        const h = row.height ? Math.round(row.height * (96 / 72)) : 0;
        const tds: string[] = [];
        for (const c of visibleCols) {
          const key = `${r}:${c}`;
          if (covered.has(key)) continue;
          const cell = row.getCell(c);
          const span = spans.get(key);
          const st: string[] = [];
          const f = cell.font ?? {};
          if (f.bold) st.push("font-weight:700");
          if (f.italic) st.push("font-style:italic");
          if (f.underline) st.push("text-decoration:underline");
          if (f.strike) st.push("text-decoration:line-through");
          if (f.size) st.push(`font-size:${f.size}pt`);
          const fc = colorOf(f.color);
          if (fc && fc !== "#000000") st.push(`color:${fc}`);
          const fill = cell.fill;
          if (fill?.type === "pattern" && fill.pattern === "solid") {
            const bg = colorOf(fill.fgColor);
            if (bg) st.push(`background:${bg}`);
          }
          const a = cell.alignment ?? {};
          const horiz = a.horizontal ?? (isNumeric(cell) ? "right" : undefined);
          if (horiz && horiz !== "general") st.push(`text-align:${horiz === "centerContinuous" ? "center" : horiz === "fill" || horiz === "justify" ? "left" : horiz}`);
          if (a.vertical) st.push(`vertical-align:${a.vertical === "middle" ? "middle" : a.vertical === "top" ? "top" : "bottom"}`);
          st.push(a.wrapText ? "white-space:pre-wrap" : "white-space:nowrap");
          if (a.indent) st.push(`padding-left:${4 + a.indent * 9}px`);
          const b = cell.border ?? {};
          const sides: [string, any][] = [["top", b.top], ["right", b.right], ["bottom", b.bottom], ["left", b.left]];
          for (const [side, spec] of sides) {
            const css = borderCss(spec);
            if (css) st.push(`border-${side}:${css}`);
          }
          const attrs = [
            span && span.rs > 1 ? `rowspan="${span.rs}"` : "",
            span && span.cs > 1 ? `colspan="${span.cs}"` : "",
            st.length ? `style="${st.join(";")}"` : "",
          ].filter(Boolean).join(" ");
          tds.push(`<td ${attrs}>${escapeHtml(cellText(cell))}</td>`);
        }
        body.push(`<tr${h ? ` style="height:${h}px"` : ""}>${tds.join("")}</tr>`);
      }

      parts.push(
        `<section ${idx > 0 ? 'data-page-break=""' : ""} class="sheet">` +
          (opts.showSheetTitle ? `<h2 class="sheet-title">${escapeHtml(ws.name)}</h2>` : "") +
          (rows === 0
            ? `<p class="empty">This sheet is empty.</p>`
            : `<table class="xl${opts.gridlines ? " grid" : ""}"><colgroup>${colgroup.join("")}</colgroup><tbody>${body.join("")}</tbody></table>`) +
          `</section>`
      );
    });

  return { html: parts.join(""), truncated };
}

export const XLSX_CSS = `
  body { font-family: Calibri, Carlito, "Segoe UI", Arial, sans-serif; font-size: 10pt; line-height: 1.25; }
  .sheet-title { font-size: 12pt; margin: 0 0 8px; color: #333; }
  table.xl { border-collapse: collapse; table-layout: auto; width: auto; margin: 0; max-width: none; }
  table.xl td { border: 0; padding: 2px 5px; vertical-align: bottom; font-size: 10pt; }
  table.xl.grid td { border: 1px solid #d9d9d9; }
  .empty { color: #888; font-style: italic; }
`;
