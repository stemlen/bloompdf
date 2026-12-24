/**
 * ocrPdf.ts
 * Client-side OCR using Tesseract.js + pdfjs-dist + pdf-lib.
 *
 * Workflow:
 *  1. Render each requested PDF page to a canvas via pdfjs-dist
 *  2. Run Tesseract OCR on the canvas image
 *  3. In "searchable PDF" mode: embed the original page image + invisible text layer via pdf-lib
 *  4. In "extract text" mode: concatenate recognized text and return as .txt
 */

import { PDFDocument } from "pdf-lib";
import { hiddenTextWriter } from "./invisibleText";
import { loadPdfForRendering, renderPageToDataURL } from "./pdfRender";
import { pdfjsLib } from "./pdfjs";

// ─── Types ────────────────────────────────────────────────────────────────────

export type OCROutputMode = "searchable-pdf" | "extract-text";
export type OCRLanguage = "eng" | "fra" | "deu" | "spa" | "ita" | "por" | "jpn" | "chi_sim" | "kor" | "ara";

export interface OCRWord {
  text: string;
  confidence: number;
  bbox: {
    x0: number; // left in canvas px
    y0: number; // top in canvas px
    x1: number; // right in canvas px
    y1: number; // bottom in canvas px
  };
}

export interface OCRPageResult {
  pageNumber: number;     // 1-indexed
  text: string;           // recognized text
  confidence: number;     // 0-100
  imageDataUrl: string;   // rendered page image
  width: number;          // canvas width (px)
  height: number;         // canvas height (px)
  pdfWidth: number;       // PDF page width (pt)
  pdfHeight: number;      // PDF page height (pt)
  words: OCRWord[];       // word bounding boxes from OCR engine
}

export interface OCRResult {
  pages: OCRPageResult[];
  averageConfidence: number;
  outputMode: OCROutputMode;
  /** present if outputMode === "searchable-pdf" */
  pdfBytes?: Uint8Array;
  /** present if outputMode === "extract-text" */
  textContent?: string;
}

export interface OCREnhancementOptions {
  autoEnhance: boolean;
  deskew: boolean;       // Turns pages that were scanned slightly crooked
  removeNoise: boolean;  // Slight blur + threshold
  increaseContrast: boolean;
}

export interface OCRProgressEvent {
  phase: "rendering" | "ocr" | "building";
  page: number;
  totalPages: number;
  pageText?: string;
  confidence?: number;
  pct: number;           // 0-100 overall
}

// ─── Image enhancement ───────────────────────────────────────────────────────

/**
 * Apply canvas-based image enhancements before OCR.
 * Returns a new ImageData with the enhancements applied.
 */
function enhanceImageData(
  imageData: ImageData,
  opts: OCREnhancementOptions
): ImageData {
  const data = new Uint8ClampedArray(imageData.data);
  const { width, height } = imageData;

  if (opts.increaseContrast || opts.autoEnhance) {
    // Stretch histogram contrast
    let min = 255, max = 0;
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (gray < min) min = gray;
      if (gray > max) max = gray;
    }
    const range = max - min || 1;
    for (let i = 0; i < data.length; i += 4) {
      data[i] = Math.min(255, ((data[i] - min) / range) * 255);
      data[i + 1] = Math.min(255, ((data[i + 1] - min) / range) * 255);
      data[i + 2] = Math.min(255, ((data[i + 2] - min) / range) * 255);
    }
  }

  if (opts.removeNoise || opts.autoEnhance) {
    // Simple binarize: pixels closer to white stay white, darker go darker
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const val = gray > 160 ? 255 : Math.max(0, gray - 20);
      data[i] = data[i + 1] = data[i + 2] = val;
    }
  }

  return new ImageData(data, width, height);
}

/**
 * How far a page leans, in degrees, up to 7 either way. Tries many angles and
 * keeps the one where the lines of text and the gaps between them are clearest.
 */
export function leanAngle(canvas: HTMLCanvasElement): number {
  const small = document.createElement("canvas");
  small.width = Math.min(700, canvas.width);
  small.height = Math.round((canvas.height * small.width) / canvas.width);
  const ctx = small.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(canvas, 0, 0, small.width, small.height);
  const { data } = ctx.getImageData(0, 0, small.width, small.height);
  const dark: number[] = [];
  for (let y = 0; y < small.height; y++) {
    for (let x = 0; x < small.width; x++) {
      const i = (y * small.width + x) * 4;
      if (data[i] + data[i + 1] + data[i + 2] < 384) dark.push(x, y);
    }
  }
  // Too little to judge by, or mostly a dark picture.
  if (dark.length < 400 || dark.length > small.width * small.height) return 0;

  const clarity = (degrees: number) => {
    const tan = Math.tan((degrees * Math.PI) / 180);
    const rows = new Float64Array(small.height + small.width);
    const shift = small.width / 2;
    for (let i = 0; i < dark.length; i += 2) rows[Math.round(dark[i + 1] - dark[i] * tan + shift)]++;
    let sum = 0;
    for (let i = 1; i < rows.length; i++) sum += (rows[i] - rows[i - 1]) ** 2;
    return sum;
  };
  let best = 0;
  let top = clarity(0) * 1.05; // a straight page stays as it is
  for (const [from, to, step] of [[-7, 7, 0.5], [-0.5, 0.5, 0.1]]) {
    const centre = best;
    for (let a = centre + from; a <= centre + to + 1e-9; a += step) {
      const c = clarity(a);
      if (c > top) [top, best] = [c, a];
    }
  }
  return Math.abs(best) < 0.15 ? 0 : best;
}

function straighten(canvas: HTMLCanvasElement) {
  const angle = leanAngle(canvas);
  if (!angle) return;
  const copy = document.createElement("canvas");
  copy.width = canvas.width;
  copy.height = canvas.height;
  copy.getContext("2d")!.drawImage(canvas, 0, 0);
  const ctx = canvas.getContext("2d")!;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((-angle * Math.PI) / 180);
  ctx.drawImage(copy, -canvas.width / 2, -canvas.height / 2);
  ctx.restore();
}

/**
 * Render a PDF page to a high-res canvas suitable for OCR.
 * Returns the canvas element, image data, and PDF page dimensions.
 */
async function renderPageToCanvas(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  scale: number = 2.0,
  opts: OCREnhancementOptions
): Promise<{
  canvas: HTMLCanvasElement;
  dataUrl: string;
  pdfWidth: number;
  pdfHeight: number;
}> {
  const page = await pdfDoc.getPage(pageNumber);
  const unscaledViewport = page.getViewport({ scale: 1.0 });
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext("2d")!;

  // White background (scanned pages may have transparency)
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx as unknown as CanvasRenderingContext2D, viewport } as any).promise;

  if (opts.deskew) straighten(canvas);

  // The saved page keeps its own look. Only the reader sees the enhanced copy.
  const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
  if (opts.autoEnhance || opts.increaseContrast || opts.removeNoise) {
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    ctx.putImageData(enhanceImageData(imageData, opts), 0, 0);
  }
  return {
    canvas,
    dataUrl,
    pdfWidth: unscaledViewport.width,
    pdfHeight: unscaledViewport.height,
  };
}

// ─── Tesseract worker pool ────────────────────────────────────────────────────

let _worker: import("tesseract.js").Worker | null = null;
let _workerLang = "";

async function getWorker(lang: OCRLanguage): Promise<import("tesseract.js").Worker> {
  const { createWorker } = await import("tesseract.js");

  if (_worker && _workerLang === lang) return _worker;

  // Terminate old worker if language changes
  if (_worker) {
    await _worker.terminate();
    _worker = null;
  }

  const worker = await createWorker(lang, 1, {
    // Use CDN for WASM + trained data to avoid bundling issues
    workerPath: `https://cdn.jsdelivr.net/npm/tesseract.js@6/dist/worker.min.js`,
    langPath: "https://tessdata.projectnaptha.com/4.0.0",
    corePath: `https://cdn.jsdelivr.net/npm/tesseract.js-core@6/tesseract-core-simd-lstm.wasm.js`,
    cacheMethod: "write",
    logger: () => { }, // silence verbose logs
  });

  _worker = worker;
  _workerLang = lang;
  return worker;
}

export async function terminateOCRWorker(): Promise<void> {
  if (_worker) {
    await _worker.terminate();
    _worker = null;
    _workerLang = "";
  }
}

// ─── Core OCR function ────────────────────────────────────────────────────────

export const OCR_LANGUAGES: { value: OCRLanguage; label: string; flag: string }[] = [
  { value: "eng", label: "English", flag: "🇺🇸" },
  { value: "fra", label: "French", flag: "🇫🇷" },
  { value: "deu", label: "German", flag: "🇩🇪" },
  { value: "spa", label: "Spanish", flag: "🇪🇸" },
  { value: "ita", label: "Italian", flag: "🇮🇹" },
  { value: "por", label: "Portuguese", flag: "🇧🇷" },
  { value: "jpn", label: "Japanese", flag: "🇯🇵" },
  { value: "chi_sim", label: "Chinese (Simplified)", flag: "🇨🇳" },
  { value: "kor", label: "Korean", flag: "🇰🇷" },
  { value: "ara", label: "Arabic", flag: "🇸🇦" },
];

/**
 * Run OCR on selected pages of a PDF file.
 *
 * @param file         The source PDF File
 * @param pageNumbers  1-indexed page numbers to process (empty = all pages)
 * @param language     Tesseract language code
 * @param outputMode   "searchable-pdf" | "extract-text"
 * @param enhancement  Image pre-processing options
 * @param onProgress   Progress callback
 */
export async function runOCR(
  file: File,
  pageNumbers: number[],
  language: OCRLanguage,
  outputMode: OCROutputMode,
  enhancement: OCREnhancementOptions,
  onProgress: (event: OCRProgressEvent) => void
): Promise<OCRResult> {
  // 1. Load PDF
  const pdfDoc = await loadPdfForRendering(file);
  const totalPages = pdfDoc.numPages;
  const pages = pageNumbers.length > 0 ? pageNumbers : Array.from({ length: totalPages }, (_, i) => i + 1);
  const n = pages.length;

  // 2. Get Tesseract worker
  const worker = await getWorker(language);

  const pageResults: OCRPageResult[] = [];

  for (let i = 0; i < n; i++) {
    const pageNum = pages[i];
    const overallBase = (i / n) * 90; // reserve last 10% for PDF build

    // --- Render phase ---
    onProgress({ phase: "rendering", page: pageNum, totalPages: n, pct: Math.round(overallBase) });

    const { canvas, dataUrl, pdfWidth, pdfHeight } = await renderPageToCanvas(pdfDoc, pageNum, 2.0, enhancement);

    // --- OCR phase ---
    onProgress({ phase: "ocr", page: pageNum, totalPages: n, pct: Math.round(overallBase + (0.4 / n) * 90) });

    const { data } = await worker.recognize(canvas, {}, { text: true, blocks: true });
    const pageData = data as any;

    const rawWords: any[] =
      pageData.words ||
      pageData.blocks?.flatMap((b: any) =>
        b.paragraphs?.flatMap((p: any) =>
          p.lines?.flatMap((l: any) => l.words || [])
        )
      ) ||
      [];

    const words: OCRWord[] = rawWords.map((w: any) => ({
      text: w.text,
      confidence: Math.round(w.confidence || 0),
      bbox: {
        x0: w.bbox?.x0 ?? 0,
        y0: w.bbox?.y0 ?? 0,
        x1: w.bbox?.x1 ?? 0,
        y1: w.bbox?.y1 ?? 0,
      },
    }));

    pageResults.push({
      pageNumber: pageNum,
      text: data.text,
      confidence: Math.round(data.confidence),
      imageDataUrl: dataUrl,
      width: canvas.width,
      height: canvas.height,
      pdfWidth,
      pdfHeight,
      words,
    });

    onProgress({
      phase: "ocr",
      page: pageNum,
      totalPages: n,
      pageText: data.text.slice(0, 200),
      confidence: Math.round(data.confidence),
      pct: Math.round(((i + 1) / n) * 90),
    });
  }

  const avgConf =
    pageResults.length > 0
      ? Math.round(pageResults.reduce((s, r) => s + r.confidence, 0) / pageResults.length)
      : 0;

  // 3. Build output
  onProgress({ phase: "building", page: 0, totalPages: n, pct: 92 });

  if (outputMode === "extract-text") {
    const textContent = pageResults
      .map((r) => `--- Page ${r.pageNumber} ---\n${r.text.trim()}`)
      .join("\n\n");

    onProgress({ phase: "building", page: 0, totalPages: n, pct: 100 });
    return { pages: pageResults, averageConfidence: avgConf, outputMode, textContent };
  }

  // Build searchable PDF: embed page images + invisible text overlay
  const outPdf = await PDFDocument.create();
  const writeHidden = hiddenTextWriter(outPdf);

  for (let i = 0; i < pageResults.length; i++) {
    const result = pageResults[i];
    const { pdfWidth, pdfHeight, width: canvasW, height: canvasH, words } = result;

    const scaleX = pdfWidth / canvasW;
    const scaleY = pdfHeight / canvasH;

    // Embed the rendered image
    const imgBytes = dataURLtoBytes(result.imageDataUrl);
    const embeddedImg = await outPdf.embedJpg(imgBytes);

    const page = outPdf.addPage([pdfWidth, pdfHeight]);

    // Draw the image filling the page
    page.drawImage(embeddedImg, { x: 0, y: 0, width: pdfWidth, height: pdfHeight });

    // Text sits on a line about a fifth of the way up each word's box.
    writeHidden(
      page,
      words.map((w) => {
        const height = (w.bbox.y1 - w.bbox.y0) * scaleY;
        return { text: w.text, x: w.bbox.x0 * scaleX, y: pdfHeight - w.bbox.y1 * scaleY + height * 0.18, width: (w.bbox.x1 - w.bbox.x0) * scaleX, size: fontSize(w.text, (w.bbox.x1 - w.bbox.x0) * scaleX, height) };
      })
    );

    onProgress({ phase: "building", page: result.pageNumber, totalPages: n, pct: 92 + Math.round((i / n) * 8) });
  }

  const pdfBytes = await outPdf.save();
  onProgress({ phase: "building", page: 0, totalPages: n, pct: 100 });

  return { pages: pageResults, averageConfidence: avgConf, outputMode, pdfBytes };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function dataURLtoBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

let ruler: CanvasRenderingContext2D | null = null;
/**
 * The font size a word was probably printed in. A box around the letters is
 * lower than the font size, by an amount that depends on the letters, so the
 * width is a better guide. It matters when the PDF is turned into Word.
 */
function fontSize(text: string, width: number, height: number): number {
  ruler ??= document.createElement("canvas").getContext("2d");
  if (!ruler) return height;
  ruler.font = "100px Arial, Helvetica, sans-serif";
  const natural = ruler.measureText(text).width / 100;
  return natural > 0 ? Math.min(height * 1.9, Math.max(height * 0.8, width / natural)) : height;
}

/** Trigger a browser download for text content */
export function downloadTextFile(text: string, filename: string): void {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Trigger a browser download for PDF bytes */
export function downloadPDFBytes(bytes: Uint8Array, filename: string): void {
  const blob = new Blob([bytes as any], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
