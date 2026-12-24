/** Turns a PDF into a Word file with the PDF editor's own converter, away from the page. */
import { exportDocx } from "@/engine/export/docx";
import { prepareForExport } from "@/engine/export/docx/prepare";
import { interpretPage } from "@/engine/content/interpreter";
import { getPageContentBytes } from "@/engine/parser/parser";
import { PDFDict, PDFName, PDFRef, PDFStream, type PDFDocumentData } from "@/engine/types";
import { openPlain } from "./open";

self.onmessage = async ({ data }: MessageEvent<{ bytes: Uint8Array; title: string }>) => {
  try {
    const doc = await openPlain(data.bytes);
    const pages = doc.pages.map((_, i) => i);
    self.postMessage({ progress: 0.1 });
    await prepareForExport(doc, pages);
    let words = 0;
    for (const i of pages) words += showRecognisedText(doc, i);
    const out = await exportDocx(doc, { pages, title: data.title, onPage: (done, total) => self.postMessage({ progress: 0.1 + (0.85 * done) / total }) });
    self.postMessage({ out, pages: pages.length, pagesWithoutText: pages.length - words }, { transfer: [out.buffer as ArrayBuffer] });
  } catch (e) {
    self.postMessage({ error: e instanceof Error ? e.message : String(e) });
  }
};

/**
 * A scan that went through OCR is a picture with invisible words over it. The
 * editor keeps it that way; here people want to change the words, so they
 * become ordinary text and the picture of the page goes. Returns 1 if the page
 * has any text.
 */
function showRecognisedText(doc: PDFDocumentData, index: number): 0 | 1 {
  const page = doc.pages[index];
  const bytes = getPageContentBytes(page, doc.objects);
  const { displayList, textRuns } = interpretPage(bytes, page, doc.objects);
  const written = textRuns.filter((r) => r.text.trim());
  const area = page.mediaBox.width * page.mediaBox.height;
  const scans = displayList.filter((d) => d.type === "image" && Math.abs(d.ctm.a * d.ctm.d - d.ctm.b * d.ctm.c) > area * 0.5);
  if (!written.length) return 0;
  if (!scans.length || !written.every((r) => r.invisible)) return 1;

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
  return 1;
}

function copyDict(from: PDFDict): PDFDict {
  const to = new PDFDict();
  for (const [key, value] of from.entries()) to.set(key, value);
  return to;
}
