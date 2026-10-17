/**
 * fileUtils.ts
 * Small, dependency-free helpers shared by the browser-side tools.
 */

export const MAX_FILE_BYTES = 100 * 1024 * 1024; // 100 MB per file

export const MIME = {
  pdf: "application/pdf",
  zip: "application/zip",
  jpg: "image/jpeg",
  png: "image/png",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
} as const;

/** "Report.final.pdf" → "Report.final" */
export function baseName(name: string): string {
  const i = name.lastIndexOf(".");
  return i > 0 ? name.slice(0, i) : name;
}

export function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i >= 0 ? name.slice(i + 1).toLowerCase() : "";
}

/** True when the file's extension is in the accept list (e.g. [".pdf"]). */
export function matchesAccept(file: File, accept: string[]): boolean {
  if (accept.length === 0) return true;
  const ext = "." + extOf(file.name);
  return accept.some((a) => a.toLowerCase() === ext || (a.endsWith("/*") && file.type.startsWith(a.slice(0, -1))));
}

export function bytesToBlob(bytes: Uint8Array, type: string): Blob {
  // Copy into a fresh ArrayBuffer so the Blob never aliases a larger/shared buffer.
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Let the browser paint between heavy steps so progress bars actually move. */
export function nextFrame(): Promise<void> {
  return new Promise((r) => (typeof requestAnimationFrame === "function" ? requestAnimationFrame(() => r()) : setTimeout(r, 0)));
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = "image/jpeg", quality = 0.9): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not encode image."))), type, quality)
  );
}

export async function blobToBytes(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Parses "1-3, 5, 8-" into sorted unique 1-based page numbers within [1, total].
 * Empty / "all" means every page. Throws a friendly error on bad input.
 */
export function parsePageRange(input: string, total: number): number[] {
  const s = input.trim().toLowerCase();
  if (!s || s === "all") return Array.from({ length: total }, (_, i) => i + 1);
  const out = new Set<number>();
  for (const part of s.split(/[,;\s]+/).filter(Boolean)) {
    const m = part.match(/^(\d*)\s*-\s*(\d*)$/);
    if (m) {
      const a = m[1] ? parseInt(m[1], 10) : 1;
      const b = m[2] ? parseInt(m[2], 10) : total;
      if (a < 1 || b < a) throw new Error(`"${part}" is not a valid page range.`);
      for (let p = a; p <= Math.min(b, total); p++) out.add(p);
    } else if (/^\d+$/.test(part)) {
      const p = parseInt(part, 10);
      if (p < 1 || p > total) throw new Error(`Page ${p} doesn't exist (this PDF has ${total} pages).`);
      out.add(p);
    } else {
      throw new Error(`"${part}" is not a valid page number or range.`);
    }
  }
  if (out.size === 0) throw new Error("That range doesn't include any pages.");
  return [...out].sort((a, b) => a - b);
}

/** Turns low-level library errors into something a person can act on. */
export function friendlyError(err: unknown, fallback = "Something went wrong while processing your file."): string {
  const msg = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  const m = msg.toLowerCase();
  if (!msg) return fallback;
  if (m.includes("incorrect password") || m.includes("password incorrect")) return "That password isn't right. Please check it and try again.";
  if (m.includes("password") || m.includes("encrypt")) return "This PDF is password-protected. Unlock it first with the Unlock PDF tool.";
  if (m.includes("invalid pdf") || m.includes("failed to parse") || m.includes("no pdf header") || m.includes("invalid xref"))
    return "This file doesn't look like a valid PDF, or it's damaged. Try the Repair PDF tool first.";
  if (m.includes("end of central directory") || m.includes("zip")) return "This file couldn't be opened. It may be damaged or not the format it claims to be.";
  if (m.includes("out of memory") || m.includes("allocation")) return "This file is too large for your browser to process. Try a smaller file or fewer pages.";
  return msg;
}
