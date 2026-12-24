/**
 * Invisible text placed over a picture of a page, so people can search it,
 * select it and copy it. Uses an empty font whose codes are Unicode values, so
 * every alphabet works. This is the method Tesseract uses for its own PDFs.
 */
import { PDFString, type PDFDocument, type PDFPage, type PDFRef } from "pdf-lib";

export interface HiddenWord {
  text: string;
  /** Left edge, baseline, width and height in PDF points. */
  x: number;
  y: number;
  width: number;
  size: number;
}

/** A TrueType font with one empty glyph, 500 units wide. */
const EMPTY_FONT = "AAEAAAAKAIAAAwAgT1MvMkD2QTgAAAEoAAAAYGNtYXAADABGAAABjAAAACxnbHlmAAAAAAAAAbwAAAABaGVhZCQVDOAAAACsAAAANmhoZWEDIgEuAAAA5AAAACRobXR4AfQAAAAAAYgAAAAEbG9jYQAAAAAAAAG4AAAABG1heHAAAgACAAABCAAAACBuYW1lo6CnQQAAAcAAAAB+cG9zdAADAAAAAAJAAAAAIAABAAAAAQAAifKvmF8PPPUAAwPoAAAAAOJ/ZgAAAAAA4n9mAAAAAAAAAAAAAAAAAwACAAAAAAAAAAEAAAMg/zgAAAH0AAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAEAAAABAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAwH0AZAABQAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPz8/PwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAB9AAAAAAAAgAAAAMAAAAUAAMAAQAAABQABAAYAAAAAgACAAAAAP//AAD//wABAAAAAAAAAAAAAAAAAAYATgABAAAAAAABAAkAAAABAAAAAAACAAcACQABAAAAAAAGAAkAAAADAAEECQABABIAEAADAAEECQACAA4AIgADAAEECQAGABIAEEludmlzaWJsZVJlZ3VsYXIASQBuAHYAaQBzAGkAYgBsAGUAUgBlAGcAdQBsAGEAcgAAAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

/**
 * Codes are Unicode values. Characters that need two values, such as emoji,
 * borrow codes from the private range, which real text doesn't use.
 */
const FIRST_BORROWED = 0xe000;
const LAST_BORROWED = 0xf8ff;
const hex4 = (v: number) => v.toString(16).padStart(4, "0");

/** Lists every character one by one, because Apple's reader ignores long ranges. */
function unicodeMap(used: Map<number, string>) {
  const chars = [...used].sort((a, b) => a[0] - b[0]).map(([code, c]) => `<${hex4(code)}> <${Array.from({ length: c.length }, (_, i) => hex4(c.charCodeAt(i))).join("")}>`);
  let blocks = "";
  for (let i = 0; i < chars.length; i += 100) blocks += `${Math.min(100, chars.length - i)} beginbfchar\n${chars.slice(i, i + 100).join("\n")}\nendbfchar\n`;
  return `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
${blocks}endcmap
CMapName currentdict /CMap defineresource pop
end
end`;
}

const RIGHT_TO_LEFT = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/;

const num = (v: number) => (Number.isFinite(v) ? v.toFixed(3) : "0");

function embedEmptyFont(pdf: PDFDocument, toUnicode: PDFRef): PDFRef {
  const ctx = pdf.context;
  const font = Uint8Array.from(atob(EMPTY_FONT), (c) => c.charCodeAt(0));
  const file = ctx.register(ctx.flateStream(font, { Length1: font.length }));
  const descriptor = ctx.register(ctx.obj({ Type: "FontDescriptor", FontName: "Invisible", Flags: 4, FontBBox: [0, 0, 500, 1000], ItalicAngle: 0, Ascent: 800, Descent: -200, CapHeight: 700, StemV: 80, FontFile2: file }));
  const descendant = ctx.register(
    ctx.obj({
      Type: "Font",
      Subtype: "CIDFontType2",
      BaseFont: "Invisible",
      CIDSystemInfo: { Registry: PDFString.of("Adobe"), Ordering: PDFString.of("Identity"), Supplement: 0 },
      FontDescriptor: descriptor,
      DW: 500,
      // Every code uses the one empty glyph.
      CIDToGIDMap: ctx.register(ctx.flateStream(new Uint8Array(131072))),
    })
  );
  return ctx.register(ctx.obj({ Type: "Font", Subtype: "Type0", BaseFont: "Invisible", Encoding: "Identity-H", DescendantFonts: [descendant], ToUnicode: toUnicode }));
}

/** Groups words that follow each other on one line, in the order they appear across the page. */
function toLines(words: HiddenWord[]): HiddenWord[][] {
  const lines: HiddenWord[][] = [];
  for (const w of words) {
    const line = lines[lines.length - 1];
    const last = line?.[line.length - 1];
    const middle = (v: HiddenWord) => v.y + v.size / 2;
    if (last && Math.abs(middle(last) - middle(w)) < Math.max(last.size, w.size) * 0.4) line.push(w);
    else lines.push([w]);
  }
  return lines.map((line) => line.sort((a, b) => a.x - b.x));
}

const middleOf = (values: number[]) => [...values].sort((a, b) => a - b)[values.length >> 1];

/** Returns a function that writes hidden words on a page of the document. */
export function hiddenTextWriter(pdf: PDFDocument) {
  let font: PDFRef | undefined;
  const toUnicode = pdf.context.nextRef();
  const used = new Map<number, string>();
  const borrowed: string[] = [];
  const saveMap = () => pdf.context.assign(toUnicode, pdf.context.flateStream(unicodeMap(used)));
  const codeOf = (c: string): number => {
    let code = c.charCodeAt(0);
    if (c.length > 1) {
      let i = borrowed.indexOf(c);
      if (i < 0) i = borrowed.push(c) - 1;
      code = Math.min(FIRST_BORROWED + i, LAST_BORROWED);
    } else if (code >= FIRST_BORROWED && code <= LAST_BORROWED) {
      return codeOf(" ");
    }
    if (!used.has(code)) used.set(code, c);
    return code;
  };
  return (page: PDFPage, words: HiddenWord[]) => {
    const usable = words.filter((w) => w.text.trim() && w.width > 0 && w.size > 0);
    if (!usable.length) return;
    font ??= embedEmptyFont(pdf, toUnicode);
    const before = used.size;
    page.node.normalize();
    const name = page.node.newFontDictionary("Invisible", font);
    let ops = `q BT 3 Tr ${name} 1 Tf\n`;
    for (const line of toLines(usable)) {
      // One height and baseline for the whole line, so readers keep it together.
      const y = middleOf(line.map((w) => w.y));
      const size = middleOf(line.map((w) => w.size));
      const put = (chars: string[], x: number, width: number) => {
        ops += `${num(width / chars.length / 0.5)} 0 0 ${num(size)} ${num(x)} ${num(y)} Tm <${chars.map((c) => hex4(codeOf(c))).join("")}> Tj\n`;
      };
      line.forEach((w, i) => {
        const chars = Array.from(w.text.trim());
        // Readers expect right-to-left words as they look on the page.
        put(RIGHT_TO_LEFT.test(w.text) ? chars.reverse() : chars, w.x, w.width);
        const end = w.x + w.width;
        const gap = i + 1 < line.length ? line[i + 1].x - end : 0;
        // A real space between words. Wide gaps are left for columns.
        if (gap > size * 0.05 && gap < size * 3) put([" "], end, gap);
      });
    }
    if (used.size > before) saveMap();
    page.node.addContentStream(pdf.context.register(pdf.context.flateStream(`${ops}ET Q`)));
  };
}
