/**
 * Turns a PDF into a Word file with the PDF editor's own function, in the page
 * as the editor does: some of its drawing doesn't work in a worker.
 */
import { exportDocx } from "@/engine/export/docx";
import { prepareForExport } from "@/engine/export/docx/prepare";
import { interpretPage } from "@/engine/content/interpreter";
import { getPageContentBytes } from "@/engine/parser/parser";
import { PDFDict, PDFName, PDFRef, PDFStream, type PDFDocumentData } from "@/engine/types";
import { pdfToDocx } from "@/lib/pdf-to-docx";
import { openPlain } from "./open";

export interface WordFile {
  out: Uint8Array;
  pages: number;
  /** Pages with nothing but pictures. */
  pagesWithoutText: number;
}

/** `keep` holds page numbers from 0; without it every page is converted. */
export async function toWord(bytes: Uint8Array, title: string, keep: number[] | undefined, onProgress: (fraction: number) => void): Promise<WordFile> {
  const { doc, locked } = await openPlain(bytes.slice());
  const pages = (keep ?? doc.pages.map((_, i) => i)).filter((i) => i < doc.pages.length);
  onProgress(0.05);
  await prepareForExport(doc, pages);
  const found = pages.map((i) => showRecognisedText(doc, i));
  const pagesWithoutText = found.filter((f) => f === "none").length;

  const out = locked || found.includes("recognised")
    ? await exportDocx(doc, {
        pages,
        title,
        onPage: async (done, total) => {
          onProgress(0.1 + (0.85 * done) / total);
          await new Promise((r) => setTimeout(r, 0));
        },
      })
    : await pdfToDocx(bytes, { pages, title, onStage: (_, percent) => onProgress(Math.max(0.05, percent / 100)) });
  return { out, pages: pages.length, pagesWithoutText };
}

/**
 * A scan that went through OCR is a picture with invisible words over it. The
 * editor keeps it that way; here people want to change the words, so they
 * become ordinary text and the picture of the page goes. Says what the page has.
 */
function showRecognisedText(doc: PDFDocumentData, index: number): "none" | "text" | "recognised" {
  const page = doc.pages[index];
  const bytes = getPageContentBytes(page, doc.objects);
  const { displayList, textRuns } = interpretPage(bytes, page, doc.objects);
  const written = textRuns.filter((r) => r.text.trim());
  const area = page.mediaBox.width * page.mediaBox.height;
  const scans = displayList.filter((d) => d.type === "image" && Math.abs(d.ctm.a * d.ctm.d - d.ctm.b * d.ctm.c) > area * 0.5);
  if (!written.length) return "none";
  if (!scans.length || !written.every((r) => r.invisible)) return "text";

  const content = Array.from(bytes, (b) => String.fromCharCode(b)).join("").replace(/(^|[\s\]>)])[37]\s+Tr(?=\s|$)/g, "$10 Tr");
  const resources = copyDict(page.resources);
  const find = (v: unknown) => (v instanceof PDFRef ? doc.objects.get(v.toKey()) : v);
  const pictures = find(resources.get("XObject"));
  if (pictures instanceof PDFDict) {
    const left = copyDict(pictures);
    for (const s of scans) if (s.type === "image") left.delete(s.name);
    resources.set("XObject", left);
  }
  // Fonts made for hidden text have no letters, so ask Word for a real one.
  const fonts = find(resources.get("Font"));
  if (fonts instanceof PDFDict) {
    const named = new PDFDict();
    for (const [key, value] of fonts.entries()) {
      const font = find(value);
      if (!(font instanceof PDFDict)) continue;
      const real = copyDict(font);
      real.set("BaseFont", new PDFName("ArialMT"));
      named.set(key, real);
    }
    resources.set("Font", named);
  }

  let next = Math.max(0, ...[...doc.objects.keys()].map((k) => parseInt(k, 10))) + 1;
  const ref = new PDFRef(next++, 0);
  const stream = new PDFStream(new PDFDict(), Uint8Array.from(content, (c) => c.charCodeAt(0)));
  doc.objects.set(ref.toKey(), stream);
  page.dict.set("Contents", ref);
  page.dict.set("Resources", resources);
  page.contentRefs = [ref];
  page.resources = resources;
  return "recognised";
}

function copyDict(from: PDFDict): PDFDict {
  const to = new PDFDict();
  for (const [key, value] of from.entries()) to.set(key, value);
  return to;
}
