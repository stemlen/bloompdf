/**
 * formsPdf.ts
 * Reads and fills AcroForm fields, and stamps signatures, with pdf-lib.
 */
import {
  PDFCheckBox, PDFDocument, PDFDropdown, PDFOptionList, PDFRadioGroup, PDFRef, PDFTextField,
} from "pdf-lib";

export type FieldKind = "text" | "checkbox" | "radio" | "dropdown" | "list";

export interface FormField {
  name: string;
  label: string;
  kind: FieldKind;
  value: string | boolean | string[];
  options: string[];
  multiline: boolean;
  readOnly: boolean;
  maxLength?: number;
  /** Widget rectangles: page index (0-based) + PDF-space rect [x1, y1, x2, y2]. */
  widgets: { page: number; rect: [number, number, number, number] }[];
}

export interface SignaturePlacement {
  id: string;
  page: number; // 0-based
  /** Centre of the signature in PDF user space. */
  x: number;
  y: number;
  widthPt: number;
  png: Uint8Array;
  aspect: number; // height / width
}

async function load(bytes: Uint8Array) {
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    const m = e instanceof Error ? e.message.toLowerCase() : "";
    if (m.includes("encrypt")) throw new Error("This PDF is password-protected. Unlock it first, then fill it in.");
    throw new Error("This file doesn't look like a valid PDF, or it's damaged.");
  }
}

function prettyLabel(name: string) {
  const last = name.split(".").pop() ?? name;
  const label = last.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\[\d+\]$/, "").trim() || name;
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export async function readForm(bytes: Uint8Array): Promise<{ fields: FormField[]; hadXfa: boolean }> {
  const doc = await load(bytes);
  const form = doc.getForm();
  const hadXfa = form.hasXFA();
  const pageIndexByRef = new Map<string, number>();
  doc.getPages().forEach((p, i) => pageIndexByRef.set(p.ref.toString(), i));

  const fields: FormField[] = [];
  for (const f of form.getFields()) {
    let kind: FieldKind | null = null;
    let value: FormField["value"] = "";
    let options: string[] = [];
    let multiline = false;
    let maxLength: number | undefined;
    if (f instanceof PDFTextField) {
      kind = "text";
      value = f.getText() ?? "";
      multiline = f.isMultiline();
      maxLength = f.getMaxLength();
    } else if (f instanceof PDFCheckBox) {
      kind = "checkbox";
      value = f.isChecked();
    } else if (f instanceof PDFRadioGroup) {
      kind = "radio";
      options = f.getOptions();
      value = f.getSelected() ?? "";
    } else if (f instanceof PDFDropdown) {
      kind = "dropdown";
      options = f.getOptions();
      value = f.getSelected()[0] ?? "";
    } else if (f instanceof PDFOptionList) {
      kind = "list";
      options = f.getOptions();
      value = f.getSelected();
    }
    if (!kind) continue; // buttons, signatures

    const widgets: FormField["widgets"] = [];
    for (const w of f.acroField.getWidgets()) {
      const r = w.getRectangle();
      let page = -1;
      const p = w.P();
      if (p instanceof PDFRef) page = pageIndexByRef.get(p.toString()) ?? -1;
      if (page < 0) {
        const ref = doc.context.getObjectRef(w.dict);
        if (ref) {
          doc.getPages().forEach((pg, i) => {
            const annots = pg.node.Annots();
            if (annots && annots.asArray().some((a) => a.toString() === ref.toString())) page = i;
          });
        }
      }
      if (page >= 0) widgets.push({ page, rect: [r.x, r.y, r.x + r.width, r.y + r.height] });
    }
    fields.push({ name: f.getName(), label: prettyLabel(f.getName()), kind, value, options, multiline, readOnly: f.isReadOnly(), maxLength, widgets });
  }
  return { fields, hadXfa };
}

export async function fillForm(
  bytes: Uint8Array,
  values: Record<string, FormField["value"]>,
  signatures: SignaturePlacement[],
  flatten: boolean
): Promise<Uint8Array> {
  const doc = await load(bytes);
  const form = doc.getForm();
  if (form.hasXFA()) form.deleteXFA();

  for (const [name, v] of Object.entries(values)) {
    let f;
    try {
      f = form.getField(name);
    } catch {
      continue;
    }
    if (f.isReadOnly()) continue;
    if (f instanceof PDFTextField && typeof v === "string") {
      const max = f.getMaxLength();
      f.setText(max !== undefined ? v.slice(0, max) : v);
    } else if (f instanceof PDFCheckBox) {
      if (v) f.check();
      else f.uncheck();
    } else if (f instanceof PDFRadioGroup && typeof v === "string" && v) {
      f.select(v);
    } else if (f instanceof PDFDropdown && typeof v === "string") {
      if (v) f.select(v);
      else f.clear();
    } else if (f instanceof PDFOptionList && Array.isArray(v)) {
      if (v.length) f.select(v);
      else f.clear();
    }
  }

  try {
    form.updateFieldAppearances();
  } catch {
    throw new Error("Some text uses characters the PDF's form font can't show (e.g. emoji or non-Latin scripts). Try plain Latin characters.");
  }

  const pages = doc.getPages();
  for (const s of signatures) {
    const page = pages[s.page];
    if (!page) continue;
    const img = await doc.embedPng(s.png);
    const w = s.widthPt;
    const h = w * s.aspect;
    page.drawImage(img, { x: s.x - w / 2, y: s.y - h / 2, width: w, height: h });
  }

  if (flatten) form.flatten();
  return doc.save();
}
