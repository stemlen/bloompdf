/** The PDF editor's compressor, for the Compress PDF tool. Its work happens in workers. */
import { CompressSession, pagesAsPictures, type CompressEstimate, type CompressGoal, type CompressResult } from "@/workers/compress/client";
import { parsePDF } from "@/engine/parser/parser";
import type { PDFDocumentData } from "@/engine/types";

export { PRESET_LEVELS } from "@/engine/optimize/compress/levels";

export class Compressor {
  private pictures: CompressSession | null = null;
  private session: CompressSession;
  private closed = false;

  private constructor(private doc: PDFDocumentData) {
    this.session = new CompressSession(doc);
  }

  static async open(bytes: Uint8Array): Promise<Compressor> {
    let doc: PDFDocumentData;
    try {
      doc = await parsePDF(bytes);
    } catch (e) {
      console.warn("[engine]", e);
      throw new Error("Invalid PDF");
    }
    if (doc.xref.trailerDict.has("Encrypt")) throw new Error("This PDF is encrypted");
    if (!doc.pages.length) throw new Error("Invalid PDF");
    return new Compressor(doc);
  }

  estimate(): Promise<CompressEstimate> {
    return this.session.estimate();
  }

  async compress(goal: CompressGoal, asPictures: boolean, onProgress: (fraction: number) => void): Promise<CompressResult> {
    if (!asPictures) {
      this.session.onProgress = onProgress;
      return this.session.compress(goal);
    }
    this.pictures ??= new CompressSession(await pagesAsPictures(this.doc, (f) => onProgress(f * 0.5), () => this.closed), true);
    this.pictures.onProgress = (f) => onProgress(0.5 + f * 0.5);
    return this.pictures.compress(goal);
  }

  close() {
    this.closed = true;
    this.session.close();
    this.pictures?.close();
  }
}
