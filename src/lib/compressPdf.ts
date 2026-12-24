/**
 * compressPdf.ts
 * Real, client-side PDF compression. Nothing is uploaded.
 *
 * Passes, from gentle to aggressive:
 *  1. Structural (lossless): drop unreachable objects, thumbnails and private
 *     app data, then rewrite with compressed object streams.
 *  2. Image re-encoding (lossy, per level): every embedded RGB/Gray image is
 *     decoded in the browser, downscaled to a max dimension and re-encoded as
 *     JPEG — kept only if it is actually smaller.
 *  3. Rasterize (target-size mode only, last resort): pages are rendered to
 *     JPEG at decreasing DPI until the file fits. Text stops being selectable,
 *     and the result says so.
 */

import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFObject,
  PDFRawStream,
  PDFRef,
  PDFBool,
} from "pdf-lib";
import { openPdf } from "./pdfjs";
import { nextFrame } from "./fileUtils";

/** Max file size allowed per PDF (100 MB) */
export const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024;

export type CompressionLevel = "low" | "medium" | "high" | "target";

export interface CompressionResult {
  bytes: Uint8Array;
  originalSize: number;
  compressedSize: number;
  /** Percentage of size saved (0–100). */
  reduction: number;
  modeUsed: string;
  imagesOptimized: number;
  warningMessage?: string;
}

type Progress = (pct: number, stage?: string) => void;

const IMAGE_SETTINGS: Record<Exclude<CompressionLevel, "target">, { maxDim: number; quality: number } | null> = {
  low: { maxDim: 2600, quality: 0.85 },
  medium: { maxDim: 1700, quality: 0.72 },
  high: { maxDim: 1150, quality: 0.55 },
};

// ─── Structural helpers ──────────────────────────────────────────────────────

function removeJunk(doc: PDFDocument, stripMetadata: boolean) {
  for (const key of ["PieceInfo", "Threads", "SpiderInfo"]) doc.catalog.delete(PDFName.of(key));
  for (const page of doc.getPages()) {
    page.node.delete(PDFName.of("Thumb"));
    page.node.delete(PDFName.of("PieceInfo"));
  }
  if (stripMetadata) {
    doc.catalog.delete(PDFName.of("Metadata"));
  }
}

/** Deletes every indirect object that can't be reached from the trailer. */
function collectGarbage(doc: PDFDocument) {
  const ctx = doc.context;
  const seen = new Set<string>();
  const stack: PDFObject[] = [];
  const t = ctx.trailerInfo;
  for (const o of [t.Root, t.Info, t.Encrypt, t.ID]) if (o) stack.push(o as PDFObject);

  while (stack.length) {
    const obj = stack.pop()!;
    if (obj instanceof PDFRef) {
      const k = obj.toString();
      if (seen.has(k)) continue;
      seen.add(k);
      const target = ctx.lookup(obj);
      if (target) stack.push(target);
    } else if (obj instanceof PDFDict) {
      for (const [, v] of obj.entries()) stack.push(v);
    } else if (obj instanceof PDFArray) {
      for (let i = 0; i < obj.size(); i++) stack.push(obj.get(i));
    } else if (obj && "dict" in (obj as object) && (obj as unknown as { dict: PDFDict }).dict instanceof PDFDict) {
      stack.push((obj as unknown as { dict: PDFDict }).dict);
    }
  }

  let removed = 0;
  for (const [ref] of ctx.enumerateIndirectObjects()) {
    if (!seen.has(ref.toString())) {
      ctx.delete(ref);
      removed++;
    }
  }
  return removed;
}

// ─── Image re-encoding ───────────────────────────────────────────────────────

async function inflate(data: Uint8Array): Promise<Uint8Array> {
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const stream = new Blob([copy.buffer]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Reverses PNG row predictors (Predictor >= 10) used inside FlateDecode streams. */
function unpredictPng(data: Uint8Array, width: number, comps: number): Uint8Array | null {
  const rowLen = width * comps;
  const rows = Math.floor(data.length / (rowLen + 1));
  const out = new Uint8Array(rows * rowLen);
  let prev = new Uint8Array(rowLen);
  for (let r = 0; r < rows; r++) {
    const type = data[r * (rowLen + 1)];
    const src = data.subarray(r * (rowLen + 1) + 1, (r + 1) * (rowLen + 1));
    const cur = out.subarray(r * rowLen, (r + 1) * rowLen);
    for (let i = 0; i < rowLen; i++) {
      const left = i >= comps ? cur[i - comps] : 0;
      const up = prev[i];
      const upLeft = i >= comps ? prev[i - comps] : 0;
      let v = src[i];
      switch (type) {
        case 0: break;
        case 1: v += left; break;
        case 2: v += up; break;
        case 3: v += (left + up) >> 1; break;
        case 4: {
          const p = left + up - upLeft;
          const pa = Math.abs(p - left), pb = Math.abs(p - up), pc = Math.abs(p - upLeft);
          v += pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
          break;
        }
        default: return null;
      }
      cur[i] = v & 0xff;
    }
    prev = cur;
  }
  return out;
}

function componentsOf(doc: PDFDocument, cs: PDFObject | undefined): 1 | 3 | null {
  if (!cs) return null;
  const resolved = cs instanceof PDFRef ? doc.context.lookup(cs) : cs;
  if (resolved instanceof PDFName) {
    if (resolved === PDFName.of("DeviceRGB") || resolved === PDFName.of("CalRGB")) return 3;
    if (resolved === PDFName.of("DeviceGray") || resolved === PDFName.of("CalGray")) return 1;
    return null;
  }
  if (resolved instanceof PDFArray && resolved.size() >= 2) {
    const kind = resolved.lookup(0);
    if (kind === PDFName.of("ICCBased")) {
      const stream = resolved.lookup(1) as PDFRawStream | undefined;
      const n = stream?.dict?.lookup(PDFName.of("N"));
      const num = n instanceof PDFNumber ? n.asNumber() : 0;
      return num === 3 ? 3 : num === 1 ? 1 : null;
    }
    if (kind === PDFName.of("CalRGB")) return 3;
    if (kind === PDFName.of("CalGray")) return 1;
  }
  return null;
}

function singleFilter(dict: PDFDict): string | null {
  const f = dict.lookup(PDFName.of("Filter"));
  if (f instanceof PDFName) return f.decodeText();
  if (f instanceof PDFArray && f.size() === 1) {
    const only = f.lookup(0);
    return only instanceof PDFName ? only.decodeText() : null;
  }
  return f === undefined ? "None" : null;
}

function num(dict: PDFDict, key: string): number | undefined {
  const v = dict.lookup(PDFName.of(key));
  return v instanceof PDFNumber ? v.asNumber() : undefined;
}

async function decodeToCanvas(
  doc: PDFDocument,
  stream: PDFRawStream,
  maxDim: number
): Promise<HTMLCanvasElement | null> {
  const dict = stream.dict;
  const w = num(dict, "Width");
  const h = num(dict, "Height");
  if (!w || !h || w * h < 128 * 128) return null;
  if (dict.lookup(PDFName.of("ImageMask")) === PDFBool.True) return null;
  if (dict.lookup(PDFName.of("Decode"))) return null;
  const comps = componentsOf(doc, dict.lookup(PDFName.of("ColorSpace")));
  if (!comps) return null;
  const filter = singleFilter(dict);

  const scale = Math.min(1, maxDim / Math.max(w, h));
  const tw = Math.max(1, Math.round(w * scale));
  const th = Math.max(1, Math.round(h * scale));
  const canvas = document.createElement("canvas");
  canvas.width = tw;
  canvas.height = th;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, tw, th);

  if (filter === "DCTDecode") {
    const copy = new Uint8Array(stream.contents.byteLength);
    copy.set(stream.contents);
    const bmp = await createImageBitmap(new Blob([copy.buffer], { type: "image/jpeg" }), {
      resizeWidth: tw,
      resizeHeight: th,
      resizeQuality: "high",
    });
    ctx.drawImage(bmp, 0, 0, tw, th);
    bmp.close();
    return canvas;
  }

  if (filter === "FlateDecode" || filter === "None") {
    if (num(dict, "BitsPerComponent") !== 8) return null;
    if (w * h > 40_000_000) return null;
    let raw = filter === "None" ? stream.contents : await inflate(stream.contents);
    const parms = dict.lookup(PDFName.of("DecodeParms"));
    if (parms instanceof PDFDict) {
      const predictor = num(parms, "Predictor") ?? 1;
      if (predictor >= 10) {
        const un = unpredictPng(raw, w, comps);
        if (!un) return null;
        raw = un;
      } else if (predictor !== 1) return null;
    } else if (parms) return null;
    if (raw.length < w * h * comps) return null;

    const src = document.createElement("canvas");
    src.width = w;
    src.height = h;
    const sctx = src.getContext("2d");
    if (!sctx) return null;
    const img = sctx.createImageData(w, h);
    const px = img.data;
    for (let i = 0, j = 0; i < w * h; i++, j += comps) {
      const o = i * 4;
      if (comps === 3) {
        px[o] = raw[j]; px[o + 1] = raw[j + 1]; px[o + 2] = raw[j + 2];
      } else {
        px[o] = px[o + 1] = px[o + 2] = raw[j];
      }
      px[o + 3] = 255;
    }
    sctx.putImageData(img, 0, 0);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, 0, 0, tw, th);
    src.width = src.height = 0;
    return canvas;
  }
  return null;
}

async function recompressImages(
  doc: PDFDocument,
  settings: { maxDim: number; quality: number },
  onProgress: Progress,
  from: number,
  to: number
): Promise<number> {
  const ctx = doc.context;
  // Images used as soft masks must keep their exact encoding.
  const maskRefs = new Set<string>();
  const images: [PDFRef, PDFRawStream][] = [];
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const d = obj.dict;
    for (const key of ["SMask", "Mask"]) {
      const m = d.get(PDFName.of(key));
      if (m instanceof PDFRef) maskRefs.add(m.toString());
    }
    if (d.lookup(PDFName.of("Subtype")) === PDFName.of("Image")) images.push([ref, obj]);
  }

  let optimized = 0;
  for (let i = 0; i < images.length; i++) {
    const [ref, stream] = images[i];
    onProgress(from + ((to - from) * i) / Math.max(1, images.length), `Optimizing image ${i + 1} of ${images.length}`);
    if (maskRefs.has(ref.toString())) continue;
    try {
      const canvas = await decodeToCanvas(doc, stream, settings.maxDim);
      if (!canvas) continue;
      const blob: Blob | null = await new Promise((r) => canvas.toBlob(r, "image/jpeg", settings.quality));
      canvas.width = canvas.height = 0;
      if (!blob) continue;
      const jpeg = new Uint8Array(await blob.arrayBuffer());
      if (jpeg.byteLength >= stream.contents.byteLength * 0.92) continue;

      const dims = await createImageBitmap(blob);
      const nd = stream.dict.clone(ctx);
      for (const k of ["Filter", "DecodeParms", "Length", "ColorSpace", "BitsPerComponent", "Width", "Height"]) {
        nd.delete(PDFName.of(k));
      }
      nd.set(PDFName.of("Filter"), PDFName.of("DCTDecode"));
      nd.set(PDFName.of("ColorSpace"), PDFName.of("DeviceRGB"));
      nd.set(PDFName.of("BitsPerComponent"), PDFNumber.of(8));
      nd.set(PDFName.of("Width"), PDFNumber.of(dims.width));
      nd.set(PDFName.of("Height"), PDFNumber.of(dims.height));
      dims.close();
      ctx.assign(ref, PDFRawStream.of(nd, jpeg));
      optimized++;
    } catch {
      // Unsupported or broken image — leave it untouched.
    }
    if (i % 3 === 0) await nextFrame();
  }
  return optimized;
}

// ─── Rasterize fallback ──────────────────────────────────────────────────────

async function rasterize(bytes: Uint8Array, dpi: number, quality: number, onProgress: Progress, from: number, to: number) {
  const src = await openPdf(bytes);
  const out = await PDFDocument.create();
  for (let p = 1; p <= src.numPages; p++) {
    onProgress(from + ((to - from) * (p - 1)) / src.numPages, `Rendering page ${p} of ${src.numPages} at ${dpi} DPI`);
    const page = await src.getPage(p);
    const base = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: dpi / 72 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(vp.width);
    canvas.height = Math.ceil(vp.height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp, canvas } as never).promise;
    const blob: Blob = await new Promise((r, j) => canvas.toBlob((b) => (b ? r(b) : j(new Error("encode failed"))), "image/jpeg", quality));
    canvas.width = canvas.height = 0;
    const img = await out.embedJpg(new Uint8Array(await blob.arrayBuffer()));
    const pg = out.addPage([base.width, base.height]);
    pg.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
    page.cleanup();
  }
  await src.loadingTask.destroy();
  return out.save({ useObjectStreams: true });
}

// ─── Public API ──────────────────────────────────────────────────────────────

export async function compressPDF(
  file: File | Blob,
  level: CompressionLevel,
  onProgress: Progress = () => {},
  targetSizeKb?: number
): Promise<CompressionResult> {
  const originalSize = file.size;
  onProgress(3, "Reading file");
  const original = new Uint8Array(await file.arrayBuffer());

  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(original, { updateMetadata: false });
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : "";
    if (msg.includes("encrypt")) throw new Error("This PDF is password-protected. Unlock it first, then compress it.");
    throw new Error("This file doesn't look like a valid PDF, or it's damaged. Try Repair PDF first.");
  }
  onProgress(10, "Cleaning up document structure");

  removeJunk(doc, level !== "low");
  collectGarbage(doc);

  const imageLevel = level === "target" ? "high" : level;
  const settings = IMAGE_SETTINGS[imageLevel];
  let imagesOptimized = 0;
  if (settings) imagesOptimized = await recompressImages(doc, settings, onProgress, 12, level === "target" ? 50 : 88);

  onProgress(level === "target" ? 52 : 90, "Writing compressed PDF");
  let best = await doc.save({ useObjectStreams: true });
  let modeUsed = imagesOptimized > 0 ? `${imagesOptimized} picture${imagesOptimized === 1 ? " was" : "s were"} made smaller. The text is untouched.` : "Hidden extras were removed. Text and pictures are untouched.";
  let warningMessage: string | undefined;

  if (level === "target" && targetSizeKb && best.byteLength > targetSizeKb * 1024) {
    const ladder: [number, number][] = [[150, 0.72], [120, 0.62], [100, 0.55], [84, 0.48], [72, 0.4], [60, 0.32]];
    for (let i = 0; i < ladder.length; i++) {
      const [dpi, q] = ladder[i];
      const span = 45 / ladder.length;
      const candidate = await rasterize(original, dpi, q, onProgress, 52 + span * i, 52 + span * (i + 1));
      if (candidate.byteLength < best.byteLength) {
        best = candidate;
        modeUsed = "Pages were saved as pictures to reach your size.";
        warningMessage = "To reach your target size, pages were converted to images, so text is no longer selectable.";
      }
      if (best.byteLength <= targetSizeKb * 1024) break;
    }
    if (best.byteLength > targetSizeKb * 1024) {
      warningMessage = `Couldn't get below ${targetSizeKb >= 1024 ? (targetSizeKb / 1024).toFixed(1) + " MB" : Math.round(targetSizeKb) + " KB"} without making pages unreadable — this is the smallest readable version.`;
    }
  }

  // Never hand back something bigger than what came in.
  if (best.byteLength >= originalSize) {
    best = original;
    modeUsed = "There was nothing left to remove.";
    warningMessage = warningMessage ?? "This PDF is already well compressed — we couldn't make it any smaller without hurting quality.";
  }

  onProgress(100, "Done");
  return {
    bytes: best,
    originalSize,
    compressedSize: best.byteLength,
    reduction: Math.max(0, Math.round((1 - best.byteLength / originalSize) * 100)),
    modeUsed,
    imagesOptimized,
    warningMessage,
  };
}
