/**
 * pdfjs.ts
 * Single place that configures pdfjs-dist. The worker is served from /public
 * (copied from node_modules on every build by scripts/copy-pdf-worker.mjs),
 * so the static site has no CDN dependency and the worker version always
 * matches the library version.
 */
import * as pdfjsLib from "pdfjs-dist";

if (typeof window !== "undefined" && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
}

export { pdfjsLib };
export type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

/** Open a PDF for reading/rendering. Accepts a File, Blob or raw bytes. */
export async function openPdf(src: Blob | ArrayBuffer | Uint8Array, password?: string) {
  const data =
    src instanceof Blob ? new Uint8Array(await src.arrayBuffer()) : new Uint8Array(src instanceof Uint8Array ? src.slice() : src.slice(0));
  return pdfjsLib.getDocument({ data, password }).promise;
}
