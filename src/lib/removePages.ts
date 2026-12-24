/**
 * removePages.ts
 * Core logic for removing pages from a PDF document using @cantoo/pdf-lib.
 */
import { PDFDocument } from '@cantoo/pdf-lib';
import { keepPages } from './keepPages';

/**
 * Removes the specified page indices from the PDF document and returns the new PDF bytes.
 * 
 * @param file The original PDF file
 * @param pagesToRemoveIndices Array of 0-based page indices to remove
 * @returns Uint8Array of the modified PDF
 */
export async function removePagesFromPDF(
  file: File, 
  pagesToRemoveIndices: number[]
): Promise<Uint8Array> {
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer, { password: "" });
  
  const remove = new Set(pagesToRemoveIndices);
  keepPages(pdfDoc, (i) => !remove.has(i));

  return await pdfDoc.save({ useObjectStreams: false });
}
