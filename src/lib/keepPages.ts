/**
 * Taking a page out of a PDF's page list does not take it out of the file: its
 * text and pictures stay inside, and bookmarks, form fields or links can still
 * point at them. Someone who receives the file could recover the page. The
 * functions here remove the page and everything that belongs only to it.
 */
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFObject, PDFRef, PDFString } from "@cantoo/pdf-lib";
import { collectGarbage } from "./pdfGarbage";

const n = (name: string) => PDFName.of(name);

/** Keeps the pages for which `keep` returns true, and erases the others. */
export function keepPages(doc: PDFDocument, keep: (index: number) => boolean) {
  // Note them first: removePage can delete the page object, and with it the
  // list of notes and form boxes that belong to the page.
  const removed = doc.getPages().filter((_, i) => !keep(i));
  const known = removed.map((p): [PDFRef, PDFDict] => [p.ref, p.node]);
  for (let i = doc.getPageCount() - 1; i >= 0; i--) if (!keep(i)) doc.removePage(i);
  eraseUnlistedPages(doc, known);
}

/** Erases every page that is stored in the file but missing from its page list. */
export function eraseUnlistedPages(doc: PDFDocument, known: [PDFRef, PDFDict][] = []) {
  const ctx = doc.context;
  const listed = new Set(doc.getPages().map((p) => p.ref.toString()));
  const gone = new Set<string>();
  const isGone = (o: PDFObject | undefined) => o instanceof PDFRef && gone.has(o.toString());
  const dictOf = (o: PDFObject | undefined) => {
    const v = o instanceof PDFRef ? ctx.lookup(o) : o;
    return v instanceof PDFDict ? v : undefined;
  };
  const arrayOf = (o: PDFObject | undefined) => {
    const v = o instanceof PDFRef ? ctx.lookup(o) : o;
    return v instanceof PDFArray ? v : undefined;
  };

  const objects = ctx.enumerateIndirectObjects();
  const pages: PDFDict[] = [];
  for (const [ref, page] of known) {
    if (listed.has(ref.toString())) continue;
    gone.add(ref.toString());
    pages.push(page);
  }
  for (const [ref, obj] of objects) {
    if (obj instanceof PDFDict && obj.get(n("Type")) === n("Page") && !listed.has(ref.toString()) && !gone.has(ref.toString())) {
      gone.add(ref.toString());
      pages.push(obj);
    }
  }
  if (!gone.size) return void collectGarbage(doc);

  // Notes, links and form boxes on those pages, and their accessibility tags.
  for (const page of pages) for (const a of arrayOf(page.get(n("Annots")))?.asArray() ?? []) if (a instanceof PDFRef) gone.add(a.toString());
  for (const [ref, obj] of objects) {
    if (!(obj instanceof PDFDict)) continue;
    if ((obj.has(n("Subtype")) && isGone(obj.get(n("P")))) || (obj.has(n("S")) && isGone(obj.get(n("Pg"))))) gone.add(ref.toString());
  }

  /** Drops dead children from a tree. Returns false when nothing in it is left. */
  const prune = (node: PDFObject, childKey: string, visited = new Set<string>()): boolean => {
    if (isGone(node)) return false;
    if (node instanceof PDFRef) {
      if (visited.has(node.toString())) return true;
      visited.add(node.toString());
    }
    const dict = dictOf(node);
    if (!dict) return true;
    if (isGone(dict.get(n("Pg")))) return false;
    const kids = dict.get(n(childKey));
    const list = arrayOf(kids);
    if (list) {
      const left = list.asArray().filter((k) => prune(k, childKey, visited));
      if (list.size() && !left.length) {
        if (node instanceof PDFRef) gone.add(node.toString());
        return false;
      }
      if (left.length !== list.size()) dict.set(n(childKey), ctx.obj(left));
    } else if (kids && !prune(kids, childKey, visited)) {
      if (node instanceof PDFRef) gone.add(node.toString());
      return false;
    }
    return true;
  };

  const form = dictOf(doc.catalog.get(n("AcroForm")));
  const fields = arrayOf(form?.get(n("Fields")));
  if (form && fields) form.set(n("Fields"), ctx.obj(fields.asArray().filter((f) => prune(f, "Kids"))));
  const tags = doc.catalog.get(n("StructTreeRoot"));
  if (tags && !prune(tags, "K")) {
    doc.catalog.delete(n("StructTreeRoot"));
    doc.catalog.delete(n("MarkInfo"));
  }

  // Bookmarks: their titles can give away what a removed page was about.
  const names = new Map<string, PDFObject>();
  const readNames = (node: PDFDict | undefined, depth = 0) => {
    if (!node || depth > 30) return;
    const pairs = arrayOf(node.get(n("Names")))?.asArray() ?? [];
    for (let i = 0; i + 1 < pairs.length; i += 2) names.set(textOf(pairs[i]), pairs[i + 1]);
    for (const kid of arrayOf(node.get(n("Kids")))?.asArray() ?? []) readNames(dictOf(kid), depth + 1);
  };
  readNames(dictOf(dictOf(doc.catalog.get(n("Names")))?.get(n("Dests"))));
  for (const [key, value] of dictOf(doc.catalog.get(n("Dests")))?.entries() ?? []) names.set(textOf(key), value);

  const leadsToGone = (dest: PDFObject | undefined): boolean => {
    let d = dest instanceof PDFRef ? ctx.lookup(dest) : dest;
    if (d instanceof PDFString || d instanceof PDFHexString || d instanceof PDFName) {
      const named = names.get(textOf(d));
      d = named instanceof PDFRef ? ctx.lookup(named) : named;
    }
    if (d instanceof PDFDict) d = arrayOf(d.get(n("D")));
    return d instanceof PDFArray && isGone(d.get(0));
  };

  const pruneBookmarks = (parent: PDFDict, depth = 0): number => {
    const kept: [PDFRef, PDFDict][] = [];
    const visited = new Set<string>();
    for (let ref = parent.get(n("First")); ref instanceof PDFRef && !visited.has(ref.toString()); ) {
      visited.add(ref.toString());
      const item = dictOf(ref);
      if (!item) break;
      const next = item.get(n("Next"));
      const children = depth < 30 && item.has(n("First")) ? pruneBookmarks(item, depth + 1) : 0;
      const dead = leadsToGone(item.get(n("Dest"))) || leadsToGone(dictOf(item.get(n("A")))?.get(n("D")));
      if (dead && !children) {
        gone.add(ref.toString());
      } else {
        if (dead) for (const key of ["Dest", "A"]) item.delete(n(key));
        kept.push([ref, item]);
      }
      ref = next;
    }
    kept.forEach(([, item], i) => {
      for (const [key, other] of [["Prev", kept[i - 1]], ["Next", kept[i + 1]]] as const) {
        if (other) item.set(n(key), other[0]);
        else item.delete(n(key));
      }
    });
    if (kept.length) {
      const open = !((parent.get(n("Count")) as PDFNumber | undefined)?.asNumber?.() ?? 0 < 0);
      parent.set(n("First"), kept[0][0]);
      parent.set(n("Last"), kept[kept.length - 1][0]);
      parent.set(n("Count"), PDFNumber.of(open ? kept.length : -kept.length));
    } else {
      for (const key of ["First", "Last", "Count"]) parent.delete(n(key));
    }
    return kept.length;
  };
  const outlines = dictOf(doc.catalog.get(n("Outlines")));
  if (outlines && !pruneBookmarks(outlines)) doc.catalog.delete(n("Outlines"));

  if (leadsToGone(doc.catalog.get(n("OpenAction")))) doc.catalog.delete(n("OpenAction"));

  for (const [ref] of objects) if (gone.has(ref.toString())) ctx.delete(ref);
  collectGarbage(doc);
}

function textOf(o: PDFObject): string {
  if (o instanceof PDFString || o instanceof PDFHexString || o instanceof PDFName) return o.decodeText();
  return String(o);
}
