/**
 * The AI PDF editor's converter and compressor, used by the tools on this site.
 * The files in /engine are built from the editor by scripts/engine/build.mjs.
 * Everything runs in this tab; nothing is uploaded.
 */
import { MIME } from "./fileUtils";

type Progress = (pct: number, stage?: string) => void;

async function bytesOf(file: Blob) {
  return new Uint8Array(await file.arrayBuffer());
}

/** Runs one job in a worker and stops the worker afterwards. */
function inWorker<T>(name: string, message: unknown, transfer: Transferable[], onMessage: (data: never, done: (value: T) => void, fail: (e: Error) => void) => void): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const worker = new Worker(`/engine/${name}.js`, { type: "module" });
    const end = (then: () => void) => {
      worker.terminate();
      then();
    };
    worker.onmessage = (e) => onMessage(e.data as never, (v) => end(() => resolve(v)), (err) => end(() => reject(err)));
    worker.onerror = (e) => end(() => reject(new Error(e.message || "The converter couldn't start. Reload the page, or update your browser.")));
    worker.postMessage(message, transfer);
  });
}

// ─── PDF → Word ──────────────────────────────────────────────────────────────

export interface WordResult {
  blob: Blob;
  pages: number;
  /** Pages with nothing but pictures: scans that nobody has run OCR on. */
  pagesWithoutText: number;
}

interface WordModule {
  toWord(bytes: Uint8Array, title: string, keep: number[] | undefined, onProgress: (fraction: number) => void): Promise<{ out: Uint8Array; pages: number; pagesWithoutText: number }>;
}

/** `keep` holds the pages to convert, from 0; all of them by default. */
export async function pdfToWord(file: Blob, title: string, onProgress: Progress, keep?: number[]): Promise<WordResult> {
  onProgress(3, "Opening the PDF");
  const { toWord } = (await import(/* webpackIgnore: true */ `${location.origin}/engine/word.js`)) as WordModule;
  const { out, pages, pagesWithoutText } = await toWord(await bytesOf(file), title, keep, (f) => onProgress(f * 100, "Rebuilding the pages"));
  return { blob: new Blob([out as BlobPart], { type: MIME.docx }), pages, pagesWithoutText };
}

// ─── Tables ──────────────────────────────────────────────────────────────────

export interface PdfTable {
  /** Starts at 0. */
  page: number;
  rows: string[][];
}

/** The tables in a PDF, with one entry per cell. Empty when it finds none. */
export async function pdfTables(file: Blob, onProgress: Progress): Promise<PdfTable[]> {
  onProgress(3, "Opening the PDF");
  const { buffer } = await bytesOf(file);
  type Reply = { type: "progress" | "done" | "error"; message?: string; bytes?: ArrayBuffer; job?: { progress: number } };
  type Block = { kind: string; pageIndex: number; rows: string[][] };
  const json = await inWorker<string>("tables.worker", { id: 1, bytes: buffer, filename: "document.pdf", target: "json" }, [buffer], (data: Reply, done, fail) => {
    if (data.type === "error") fail(new Error(data.message));
    else if (data.type === "done") done(new TextDecoder().decode(data.bytes));
    else onProgress(5 + (data.job?.progress ?? 0) * 0.8, "Looking for tables");
  });
  const { content } = JSON.parse(json) as { content: Block[] };
  return content.filter((b) => b.kind === "table" && b.rows.length > 1).map((b) => ({ page: b.pageIndex, rows: b.rows }));
}

// ─── Compress ────────────────────────────────────────────────────────────────

/** `level` runs from 0 (smallest) to 100 (best). */
export type CompressGoal = { level: number } | { maxBytes: number };

export interface CompressEstimate {
  presets: Record<"high" | "balanced" | "small", number>;
  /** About as small as the file can go while its text stays text. */
  smallest: number;
}

export interface CompressResult {
  bytes: Uint8Array;
  /** The picture level used, or null when no picture lost any quality. */
  level: number | null;
  /** False when even the smallest version is over the size asked for. */
  fits: boolean;
}

export interface Compressor {
  estimate(): Promise<CompressEstimate>;
  compress(goal: CompressGoal, asPictures: boolean, onProgress: (fraction: number) => void): Promise<CompressResult>;
  close(): void;
}

interface CompressModule {
  Compressor: { open(bytes: Uint8Array): Promise<Compressor> };
  PRESET_LEVELS: Record<"high" | "balanced" | "small", number>;
}

const loadCompressor = (): Promise<CompressModule> => import(/* webpackIgnore: true */ `${location.origin}/engine/compress.js`);

export async function openCompressor(file: Blob) {
  const { Compressor, PRESET_LEVELS } = await loadCompressor();
  return { compressor: await Compressor.open(await bytesOf(file)), levels: PRESET_LEVELS };
}
