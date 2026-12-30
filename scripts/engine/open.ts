import { parsePDF } from "@/engine/parser/parser";
import { securityEngine } from "@/engine/security/security-engine";
import type { PDFDocumentData } from "@/engine/types";

/**
 * Opens a PDF. Files that anyone can open but that limit copying are opened too; a password is never guessed.
 * `locked` says that the file's own bytes can't be read without this.
 */
export async function openPlain(bytes: Uint8Array): Promise<{ doc: PDFDocumentData; locked: boolean }> {
  let doc: PDFDocumentData;
  try {
    doc = await parsePDF(bytes);
  } catch (e) {
    console.warn("[engine]", e);
    throw new Error("Invalid PDF");
  }
  if (!doc.xref.trailerDict.has("Encrypt")) {
    if (!doc.pages.length) throw new Error("Invalid PDF");
    return { doc, locked: false };
  }
  try {
    return { doc: await securityEngine.decrypt(doc, ""), locked: true };
  } catch {
    throw new Error("This PDF needs a password");
  }
}
