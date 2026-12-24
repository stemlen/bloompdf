/**
 * textToPdf.ts
 * Plain text → PDF with real, selectable text (pdf-lib standard fonts).
 * Text that standard fonts can't encode (e.g. CJK, Arabic, emoji) is routed
 * through the HTML renderer instead, which keeps it searchable via a text layer.
 */
import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import { PAGE_SIZES_PT, escapeHtml, renderHtmlToPdf, type PageSizeName } from "./htmlRender";

export type TextFont = "sans" | "serif" | "mono";
export type TextAlign = "left" | "center" | "right" | "justify";

export interface TextPdfOptions {
  font: TextFont;
  fontSize: number;
  lineHeight: number;
  align: TextAlign;
  pageSize: PageSizeName;
  orientation: "portrait" | "landscape";
  marginPt: number;
  pageNumbers: boolean;
  title?: string;
  onProgress?: (pct: number, stage?: string) => void;
}

const FONTS: Record<TextFont, [StandardFonts, StandardFonts]> = {
  sans: [StandardFonts.Helvetica, StandardFonts.HelveticaBold],
  serif: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold],
  mono: [StandardFonts.Courier, StandardFonts.CourierBold],
};

function encodable(font: PDFFont, text: string) {
  try {
    font.encodeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Breaks one paragraph into lines that fit `maxW`, splitting very long words. */
function wrap(font: PDFFont, size: number, para: string, maxW: number): string[] {
  if (para === "") return [""];
  const words = para.split(/(\s+)/);
  const lines: string[] = [];
  let cur = "";
  const width = (s: string) => font.widthOfTextAtSize(s, size);
  for (const tok of words) {
    if (!tok) continue;
    const next = cur + tok;
    if (width(next) <= maxW) {
      cur = next;
      continue;
    }
    if (/^\s+$/.test(tok)) {
      lines.push(cur.trimEnd());
      cur = "";
      continue;
    }
    if (cur.trim()) lines.push(cur.trimEnd());
    cur = "";
    // A single word longer than the line: hard-break it.
    let w = tok;
    while (width(w) > maxW) {
      let i = w.length - 1;
      while (i > 1 && width(w.slice(0, i)) > maxW) i--;
      lines.push(w.slice(0, i));
      w = w.slice(i);
    }
    cur = w;
  }
  lines.push(cur.trimEnd());
  return lines;
}

export async function textToPdf(text: string, o: TextPdfOptions): Promise<Uint8Array> {
  const clean = text.replace(/\r\n?/g, "\n").replace(/\t/g, "    ");
  if (!clean.trim()) throw new Error("There's no text to convert.");
  const pdf = await PDFDocument.create();
  const [regular] = FONTS[o.font];
  const font = await pdf.embedFont(regular);

  // Fallback for scripts the standard fonts can't encode.
  if (!encodable(font, clean.replace(/\n/g, ""))) {
    const family = o.font === "serif" ? "Georgia, 'Times New Roman', serif" : o.font === "mono" ? "Menlo, Consolas, monospace" : "'Segoe UI', Helvetica, Arial, sans-serif";
    return renderHtmlToPdf(`<div class="txt">${escapeHtml(clean)}</div>`, {
      pageSize: o.pageSize,
      orientation: o.orientation,
      marginPt: o.marginPt,
      pageNumbers: o.pageNumbers,
      title: o.title,
      onProgress: o.onProgress,
      css: `.txt{white-space:pre-wrap;font-family:${family};font-size:${o.fontSize}pt;line-height:${o.lineHeight};text-align:${o.align};color:#111}`,
    });
  }

  let [pw, ph] = PAGE_SIZES_PT[o.pageSize];
  if (o.orientation === "landscape") [pw, ph] = [ph, pw];
  const m = o.marginPt;
  const maxW = pw - m * 2;
  const leading = o.fontSize * o.lineHeight;
  const footer = o.pageNumbers ? 20 : 0;
  const ascent = o.fontSize * 0.8;

  if (o.title) pdf.setTitle(o.title);
  pdf.setProducer("BloomPDF");
  pdf.setCreator("BloomPDF (bloompdf.app)");

  type Line = { text: string; last: boolean };
  const lines: Line[] = [];
  for (const para of clean.split("\n")) {
    const parts = wrap(font, o.fontSize, para, maxW);
    parts.forEach((t, i) => lines.push({ text: t, last: i === parts.length - 1 }));
  }

  let page = pdf.addPage([pw, ph]);
  let y = ph - m - ascent;
  const color = rgb(0.07, 0.07, 0.07);
  for (let i = 0; i < lines.length; i++) {
    if (y < m + footer) {
      page = pdf.addPage([pw, ph]);
      y = ph - m - ascent;
    }
    const { text: t, last } = lines[i];
    if (t) {
      const w = font.widthOfTextAtSize(t, o.fontSize);
      if (o.align === "justify" && !last && t.includes(" ")) {
        const words = t.split(/ +/);
        const wordsW = words.reduce((s, wd) => s + font.widthOfTextAtSize(wd, o.fontSize), 0);
        const gap = (maxW - wordsW) / (words.length - 1);
        let x = m;
        for (const wd of words) {
          page.drawText(wd, { x, y, size: o.fontSize, font, color });
          x += font.widthOfTextAtSize(wd, o.fontSize) + gap;
        }
      } else {
        const x = o.align === "center" ? m + (maxW - w) / 2 : o.align === "right" ? pw - m - w : m;
        page.drawText(t, { x, y, size: o.fontSize, font, color });
      }
    }
    y -= leading;
    if (i % 400 === 0) o.onProgress?.(10 + (80 * i) / lines.length, "Laying out pages");
  }

  if (o.pageNumbers) {
    const pages = pdf.getPages();
    pages.forEach((p, i) => {
      const label = `${i + 1} / ${pages.length}`;
      p.drawText(label, { x: pw / 2 - font.widthOfTextAtSize(label, 9) / 2, y: m / 2, size: 9, font, color: rgb(0.5, 0.5, 0.5) });
    });
  }
  o.onProgress?.(98, "Saving PDF");
  return pdf.save();
}

/** Reads a text file as UTF-8 or UTF-16, or as Windows-1252 when it is neither. */
export function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
