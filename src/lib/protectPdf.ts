/**
 * protectPdf.ts
 * Password-protects a PDF entirely in the browser using @cantoo/pdf-lib's
 * standard security handler (AES-256 by default, AES-128 for older readers).
 */
import { PDFDocument } from "@cantoo/pdf-lib";

export interface ProtectOptions {
  userPassword: string;
  /** Password granting full rights. Defaults to the user password. */
  ownerPassword?: string;
  algorithm?: "AES-256" | "AES-128";
  allowPrinting?: boolean;
  allowCopying?: boolean;
  allowModifying?: boolean;
  allowAnnotating?: boolean;
  allowFillingForms?: boolean;
}

export async function protectPDF(input: Blob | Uint8Array, opts: ProtectOptions): Promise<Uint8Array> {
  if (!opts.userPassword) throw new Error("Please enter a password.");
  const bytes = input instanceof Blob ? new Uint8Array(await input.arrayBuffer()) : input;

  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    const m = e instanceof Error ? e.message.toLowerCase() : "";
    if (m.includes("encrypt")) throw new Error("This PDF is already password-protected. Unlock it first, then protect it again.");
    throw new Error("This file doesn't look like a valid PDF, or it's damaged.");
  }
  if (doc.isEncrypted) throw new Error("This PDF is already password-protected. Unlock it first, then protect it again.");

  const allow = (v: boolean | undefined) => v !== false;
  doc.encrypt({
    userPassword: opts.userPassword,
    ownerPassword: opts.ownerPassword || opts.userPassword,
    algorithm: opts.algorithm ?? "AES-256",
    permissions: {
      printing: allow(opts.allowPrinting) ? "highResolution" : false,
      copying: allow(opts.allowCopying),
      modifying: allow(opts.allowModifying),
      annotating: allow(opts.allowAnnotating),
      fillingForms: allow(opts.allowFillingForms),
      contentAccessibility: true,
      documentAssembly: allow(opts.allowModifying),
    },
  });
  return doc.save({ useObjectStreams: false });
}
