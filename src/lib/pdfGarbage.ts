/**
 * Deletes every object in a PDF that nothing points to any more.
 * Works with documents from both pdf-lib and @cantoo/pdf-lib, so it looks at
 * the shape of each object and not at its class.
 */

interface AnyObject {
  objectNumber?: number;
  entries?: () => Iterable<[unknown, unknown]>;
  asArray?: () => unknown[];
  dict?: AnyObject;
}

interface AnyContext {
  trailerInfo: { Root?: unknown; Info?: unknown; Encrypt?: unknown; ID?: unknown };
  lookup(ref: never): unknown;
  delete(ref: never): boolean;
  enumerateIndirectObjects(): [unknown, unknown][];
}

export function collectGarbage(doc: { context: unknown }): number {
  const ctx = doc.context as AnyContext;
  const seen = new Set<string>();
  const { Root, Info, Encrypt, ID } = ctx.trailerInfo;
  const stack: unknown[] = [Root, Info, Encrypt, ID];

  while (stack.length) {
    const obj = stack.pop() as AnyObject | undefined;
    if (!obj) continue;
    if (typeof obj.objectNumber === "number") {
      const key = String(obj);
      if (seen.has(key)) continue;
      seen.add(key);
      stack.push(ctx.lookup(obj as never));
    } else if (obj.entries) {
      for (const [, v] of obj.entries()) stack.push(v);
    } else if (obj.asArray) {
      for (const v of obj.asArray()) stack.push(v);
    } else if (obj.dict) {
      stack.push(obj.dict);
    }
  }

  let removed = 0;
  for (const [ref] of ctx.enumerateIndirectObjects()) {
    if (seen.has(String(ref))) continue;
    ctx.delete(ref as never);
    removed++;
  }
  return removed;
}
