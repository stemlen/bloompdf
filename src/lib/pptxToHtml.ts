/**
 * pptxToHtml.ts
 * Reads a .pptx in the browser and lays out every slide as absolutely
 * positioned HTML (text boxes, shapes, pictures, tables, groups, backgrounds,
 * master/layout decorations, theme colours and fonts). The result feeds
 * htmlRender.renderFixedPagesToPdf().
 *
 * Not supported (reported as warnings): charts, SmartArt, video, EMF/WMF art.
 */
import JSZip from "jszip";
import { escapeHtml, type FixedPage } from "./htmlRender";

const EMU_PER_PX = 9525;
const px = (emu: number) => emu / EMU_PER_PX;

// ─── XML helpers (namespace-agnostic, by localName) ──────────────────────────

type El = Element;
const kids = (el: El | null | undefined, name?: string): El[] =>
  el ? Array.from(el.children).filter((c) => !name || c.localName === name) : [];
const kid = (el: El | null | undefined, name: string): El | null => kids(el, name)[0] ?? null;
function path(el: El | null | undefined, ...names: string[]): El | null {
  let cur: El | null | undefined = el;
  for (const n of names) {
    cur = kid(cur, n);
    if (!cur) return null;
  }
  return cur ?? null;
}
function desc(el: El | null | undefined, name: string): El | null {
  if (!el) return null;
  const all = el.getElementsByTagName("*");
  for (let i = 0; i < all.length; i++) if (all[i].localName === name) return all[i];
  return null;
}
const attrNum = (el: El | null | undefined, name: string, d = 0) => {
  const v = el?.getAttribute(name);
  return v === null || v === undefined || v === "" ? d : Number(v);
};
function rAttr(el: El | null | undefined, name: string): string | null {
  if (!el) return null;
  for (const a of Array.from(el.attributes)) if (a.localName === name && (a.prefix === "r" || a.name.startsWith("r:"))) return a.value;
  return el.getAttribute(`r:${name}`);
}

function parseXml(s: string): Document {
  return new DOMParser().parseFromString(s, "application/xml");
}

function resolvePath(base: string, target: string) {
  if (target.startsWith("/")) return target.slice(1);
  const parts = base.split("/");
  parts.pop();
  for (const seg of target.split("/")) {
    if (seg === "..") parts.pop();
    else if (seg !== ".") parts.push(seg);
  }
  return parts.join("/");
}

interface Rel { id: string; type: string; target: string }

async function readRels(zip: JSZip, partPath: string): Promise<Rel[]> {
  const dir = partPath.split("/").slice(0, -1).join("/");
  const file = partPath.split("/").pop();
  const xml = await zip.file(`${dir}/_rels/${file}.rels`)?.async("string");
  if (!xml) return [];
  return kids(parseXml(xml).documentElement, "Relationship").map((r) => ({
    id: r.getAttribute("Id") || "",
    type: r.getAttribute("Type") || "",
    target: r.getAttribute("TargetMode") === "External" ? "" : resolvePath(partPath, r.getAttribute("Target") || ""),
  }));
}

// ─── Colour ──────────────────────────────────────────────────────────────────

interface Theme {
  colors: Record<string, string>;
  major: string;
  minor: string;
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHsl(r: number, g: number, b: number) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}
function hslToRgb(h: number, s: number, l: number) {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const hue = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue(p, q, h + 1 / 3) * 255, hue(p, q, h) * 255, hue(p, q, h - 1 / 3) * 255];
}

const PRESET: Record<string, string> = { black: "000000", white: "FFFFFF", red: "FF0000", green: "008000", blue: "0000FF", yellow: "FFFF00", gray: "808080", grey: "808080" };

interface Ctx {
  theme: Theme;
  clrMap: Record<string, string>;
  zip: JSZip;
  media: Map<string, string>;
  warnings: Set<string>;
}

/** Resolves an element that *contains* a colour choice (srgbClr, schemeClr, …). */
function colorFrom(holder: El | null | undefined, ctx: Ctx, phClr?: string): string | null {
  if (!holder) return null;
  const c = kids(holder).find((k) => ["srgbClr", "schemeClr", "sysClr", "prstClr", "scrgbClr"].includes(k.localName));
  if (!c) return null;
  let hex: string | null = null;
  if (c.localName === "srgbClr") hex = c.getAttribute("val");
  else if (c.localName === "sysClr") hex = c.getAttribute("lastClr") || (c.getAttribute("val") === "window" ? "FFFFFF" : "000000");
  else if (c.localName === "prstClr") hex = PRESET[c.getAttribute("val") || ""] ?? "000000";
  else if (c.localName === "scrgbClr") {
    const f = (n: string) => Math.round((attrNum(c, n) / 100000) * 255).toString(16).padStart(2, "0");
    hex = f("r") + f("g") + f("b");
  } else {
    const v = c.getAttribute("val") || "";
    if (v === "phClr") hex = phClr ?? ctx.theme.colors.dk1;
    else {
      const mapped = ctx.clrMap[v] ?? v;
      hex = ctx.theme.colors[mapped] ?? ctx.theme.colors[v] ?? null;
    }
  }
  if (!hex) return null;
  let [r, g, b] = hexToRgb(hex);
  let alpha = 1;
  for (const m of kids(c)) {
    const val = attrNum(m, "val") / 100000;
    if (m.localName === "alpha") alpha = val;
    else if (m.localName === "lumMod" || m.localName === "lumOff") {
      const [h, s, l] = rgbToHsl(r, g, b);
      const nl = m.localName === "lumMod" ? l * val : Math.min(1, l + val);
      [r, g, b] = hslToRgb(h, s, nl);
    } else if (m.localName === "tint") {
      [r, g, b] = [r + (255 - r) * (1 - val), g + (255 - g) * (1 - val), b + (255 - b) * (1 - val)];
    } else if (m.localName === "shade") {
      [r, g, b] = [r * val, g * val, b * val];
    }
  }
  const to = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return alpha < 1 ? `rgba(${to(r)},${to(g)},${to(b)},${alpha.toFixed(3)})` : `rgb(${to(r)},${to(g)},${to(b)})`;
}

async function parseTheme(zip: JSZip, themePath: string | undefined): Promise<Theme> {
  const theme: Theme = {
    colors: { dk1: "000000", lt1: "FFFFFF", dk2: "44546A", lt2: "E7E6E6", accent1: "4472C4", accent2: "ED7D31", accent3: "A5A5A5", accent4: "FFC000", accent5: "5B9BD5", accent6: "70AD47", hlink: "0563C1", folHlink: "954F72" },
    major: "Calibri Light",
    minor: "Calibri",
  };
  if (!themePath) return theme;
  const xml = await zip.file(themePath)?.async("string");
  if (!xml) return theme;
  const doc = parseXml(xml).documentElement;
  const scheme = desc(doc, "clrScheme");
  for (const c of kids(scheme)) {
    const inner = kids(c)[0];
    if (!inner) continue;
    const val = inner.localName === "sysClr" ? inner.getAttribute("lastClr") : inner.getAttribute("val");
    if (val) theme.colors[c.localName] = val;
  }
  const major = path(desc(doc, "majorFont"), "latin")?.getAttribute("typeface");
  const minor = path(desc(doc, "minorFont"), "latin")?.getAttribute("typeface");
  if (major) theme.major = major;
  if (minor) theme.minor = minor;
  return theme;
}

function fontStack(face: string | null | undefined, ctx: Ctx) {
  let f = face || ctx.theme.minor;
  if (f === "+mj-lt" || f === "+mj-ea") f = ctx.theme.major;
  if (f === "+mn-lt" || f === "+mn-ea") f = ctx.theme.minor;
  const n = f.toLowerCase();
  const fallback = /times|georgia|garamond|cambria|palatino|serif/.test(n) && !/sans/.test(n)
    ? 'Georgia, "Times New Roman", serif'
    : /courier|consolas|mono/.test(n)
      ? 'Menlo, Consolas, monospace'
      : '"Segoe UI", Helvetica, Arial, sans-serif';
  return `"${f.replace(/"/g, "")}", ${fallback}`;
}

async function mediaUrl(ctx: Ctx, target: string): Promise<string | null> {
  if (!target) return null;
  if (ctx.media.has(target)) return ctx.media.get(target)!;
  const ext = target.split(".").pop()?.toLowerCase() ?? "";
  const mime = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", bmp: "image/bmp", svg: "image/svg+xml", webp: "image/webp" }[ext];
  if (!mime) {
    ctx.warnings.add(`Some images use a format browsers can't draw (${ext.toUpperCase()}) and were skipped.`);
    return null;
  }
  const data = await ctx.zip.file(target)?.async("base64");
  if (!data) return null;
  const url = `data:${mime};base64,${data}`;
  ctx.media.set(target, url);
  return url;
}

// ─── Placeholders & text styles ──────────────────────────────────────────────

interface PartInfo {
  path: string;
  doc: El;
  rels: Rel[];
}

interface Ph { type: string; idx: string }
function phOf(sp: El): Ph | null {
  const nv = kids(sp).find((k) => k.localName.startsWith("nv"));
  const ph = desc(nv, "ph");
  if (!ph) return null;
  return { type: ph.getAttribute("type") || "body", idx: ph.getAttribute("idx") || "" };
}

function findPh(part: PartInfo | null, ph: Ph): El | null {
  if (!part) return null;
  const tree = desc(part.doc, "spTree");
  const shapes = tree ? Array.from(tree.getElementsByTagName("*")).filter((e) => e.localName === "sp") : [];
  const norm = (t: string) => (t === "ctrTitle" ? "title" : t === "subTitle" ? "body" : t === "obj" ? "body" : t);
  let byType: El | null = null;
  for (const s of shapes) {
    const p = phOf(s);
    if (!p) continue;
    if (ph.idx && p.idx === ph.idx) return s;
    if (!byType && norm(p.type) === norm(ph.type)) byType = s;
  }
  return byType;
}

function styleKind(ph: Ph | null): "title" | "body" | "other" {
  if (!ph) return "other";
  if (ph.type === "title" || ph.type === "ctrTitle") return "title";
  if (["body", "subTitle", "obj"].includes(ph.type)) return "body";
  return "other";
}

/** Level paragraph-property chain: shape lstStyle → layout ph → master ph → master txStyles. */
function lvlPPrs(level: number, chain: (El | null)[]): El[] {
  const name = `lvl${level + 1}pPr`;
  return chain.map((lst) => (lst ? kid(lst, name) : null)).filter(Boolean) as El[];
}

interface TextDefaults {
  lstChain: (El | null)[];
  kind: "title" | "body" | "other";
  fontRefColor: string | null;
}

// ─── Shapes ──────────────────────────────────────────────────────────────────

interface Box { x: number; y: number; w: number; h: number; rot: number; flipH: boolean; flipV: boolean }
type Xform = (b: Box) => Box;
const identity: Xform = (b) => b;

function readXfrm(xfrm: El | null): Box | null {
  if (!xfrm) return null;
  const off = kid(xfrm, "off");
  const ext = kid(xfrm, "ext");
  if (!off || !ext) return null;
  return {
    x: px(attrNum(off, "x")),
    y: px(attrNum(off, "y")),
    w: px(attrNum(ext, "cx")),
    h: px(attrNum(ext, "cy")),
    rot: attrNum(xfrm, "rot") / 60000,
    flipH: xfrm.getAttribute("flipH") === "1",
    flipV: xfrm.getAttribute("flipV") === "1",
  };
}

function boxStyle(b: Box) {
  const t: string[] = [];
  if (b.rot) t.push(`rotate(${b.rot}deg)`);
  if (b.flipH) t.push("scaleX(-1)");
  if (b.flipV) t.push("scaleY(-1)");
  return `position:absolute;left:${b.x.toFixed(2)}px;top:${b.y.toFixed(2)}px;width:${b.w.toFixed(2)}px;height:${b.h.toFixed(2)}px;${t.length ? `transform:${t.join(" ")};` : ""}`;
}

function fillCss(spPr: El | null, style: El | null, ctx: Ctx): string {
  if (spPr) {
    if (kid(spPr, "noFill")) return "";
    const solid = kid(spPr, "solidFill");
    if (solid) {
      const c = colorFrom(solid, ctx);
      return c ? `background:${c};` : "";
    }
    const grad = kid(spPr, "gradFill");
    if (grad) {
      const stops = kids(path(grad, "gsLst"), "gs")
        .map((gs) => ({ pos: attrNum(gs, "pos") / 1000, c: colorFrom(gs, ctx) }))
        .filter((s) => s.c);
      if (stops.length) {
        const lin = kid(grad, "lin");
        const ang = lin ? attrNum(lin, "ang") / 60000 + 90 : 180;
        return `background:linear-gradient(${ang}deg, ${stops.map((s) => `${s.c} ${s.pos}%`).join(", ")});`;
      }
    }
  }
  const ref = style ? kid(style, "fillRef") : null;
  if (ref && attrNum(ref, "idx") > 0) {
    const c = colorFrom(ref, ctx);
    if (c) return `background:${c};`;
  }
  return "";
}

function lineCss(spPr: El | null, style: El | null, ctx: Ctx): string {
  const ln = spPr ? kid(spPr, "ln") : null;
  if (ln && kid(ln, "noFill")) return "";
  let color: string | null = null;
  let w = ln ? px(attrNum(ln, "w", 12700)) : 0;
  if (ln) color = colorFrom(kid(ln, "solidFill"), ctx);
  if (!color) {
    const ref = style ? kid(style, "lnRef") : null;
    if (ref && attrNum(ref, "idx") > 0) {
      color = colorFrom(ref, ctx);
      if (!w) w = 1;
    }
  }
  if (!color || w <= 0) return "";
  const dash = ln ? kid(ln, "prstDash")?.getAttribute("val") : null;
  const st = dash && dash !== "solid" ? (dash.toLowerCase().includes("dot") ? "dotted" : "dashed") : "solid";
  return `border:${Math.max(0.75, w).toFixed(2)}px ${st} ${color};`;
}

function geomCss(spPr: El | null, b: Box): string {
  const prst = spPr ? kid(spPr, "prstGeom")?.getAttribute("prst") : null;
  if (prst === "ellipse" || prst === "circle") return "border-radius:50%;";
  if (prst === "roundRect") return `border-radius:${Math.min(b.w, b.h) * 0.166}px;`;
  if (prst === "flowChartTerminator") return `border-radius:${Math.min(b.w, b.h) / 2}px;`;
  return "";
}

function textBodyHtml(txBody: El, b: Box, ctx: Ctx, defs: TextDefaults): string {
  const bodyPr = kid(txBody, "bodyPr");
  const autofit = kid(bodyPr, "normAutofit");
  const scale = autofit ? attrNum(autofit, "fontScale", 100000) / 100000 : 1;
  const lnReduce = autofit ? attrNum(autofit, "lnSpcReduction", 0) / 100000 : 0;
  const anchor = bodyPr?.getAttribute("anchor") || (defs.kind === "title" ? "ctr" : "t");
  const ins = (n: string, d: number) => px(attrNum(bodyPr, n, d));
  const pad = `padding:${ins("tIns", 45720)}px ${ins("rIns", 91440)}px ${ins("bIns", 45720)}px ${ins("lIns", 91440)}px;`;
  const wrap = bodyPr?.getAttribute("wrap") === "none" ? "white-space:nowrap;" : "";
  const justify = anchor === "ctr" ? "center" : anchor === "b" ? "flex-end" : "flex-start";
  const chain = [kid(txBody, "lstStyle"), ...defs.lstChain];

  const paras: string[] = [];
  let autoNum = 0;
  for (const p of kids(txBody, "p")) {
    const pPr = kid(p, "pPr");
    const lvl = attrNum(pPr, "lvl");
    const lv = [pPr, ...lvlPPrs(lvl, chain)].filter(Boolean) as El[];
    const pick = <T,>(fn: (e: El) => T | null | undefined): T | null => {
      for (const e of lv) {
        const v = fn(e);
        if (v !== null && v !== undefined) return v;
      }
      return null;
    };
    const algn = pick((e) => e.getAttribute("algn"));
    const marL = pick((e) => (e.hasAttribute("marL") ? attrNum(e, "marL") : null)) ?? 0;
    const indent = pick((e) => (e.hasAttribute("indent") ? attrNum(e, "indent") : null)) ?? 0;
    const lnPct = pick((e) => { const s = path(e, "lnSpc", "spcPct"); return s ? attrNum(s, "val") / 100000 : null; });
    const spcBef = pick((e) => { const s = path(e, "spcBef", "spcPts"); return s ? attrNum(s, "val") / 100 : null; }) ?? 0;
    const spcAft = pick((e) => { const s = path(e, "spcAft", "spcPts"); return s ? attrNum(s, "val") / 100 : null; }) ?? 0;
    const defRPr = (n: string) => pick((e) => { const d = kid(e, "defRPr"); return d && d.hasAttribute(n) ? d.getAttribute(n) : null; });
    const defColor = pick((e) => colorFrom(kid(kid(e, "defRPr"), "solidFill"), ctx));
    const defFont = pick((e) => path(e, "defRPr", "latin")?.getAttribute("typeface") ?? null);

    // Bullets
    let bullet = "";
    const noBullet = pick((e) => (kid(e, "buNone") ? true : kid(e, "buChar") || kid(e, "buAutoNum") ? false : null));
    const runs = kids(p).filter((k) => ["r", "br", "fld"].includes(k.localName));
    const hasText = runs.some((r) => (desc(r, "t")?.textContent ?? "").trim().length > 0);
    if (hasText && noBullet === false) {
      const auto = pick((e) => kid(e, "buAutoNum"));
      if (auto) {
        autoNum++;
        const t = auto.getAttribute("type") || "arabicPeriod";
        bullet = t.startsWith("alphaLc") ? `${String.fromCharCode(96 + autoNum)}.` : t.startsWith("alphaUc") ? `${String.fromCharCode(64 + autoNum)}.` : t.startsWith("romanLc") ? `${["i","ii","iii","iv","v","vi","vii","viii","ix","x"][autoNum - 1] ?? autoNum}.` : `${autoNum}.`;
      } else {
        bullet = escapeHtml(pick((e) => kid(e, "buChar")?.getAttribute("char") ?? null) ?? "•");
      }
    }

    const sizeOf = (rPr: El | null) => {
      const sz = rPr?.getAttribute("sz") ?? defRPr("sz");
      const base = sz ? Number(sz) / 100 : defs.kind === "title" ? 40 : defs.kind === "body" ? 24 : 18;
      return base * scale;
    };

    let firstSize = 0;
    const spans = runs.map((r) => {
      if (r.localName === "br") return "<br/>";
      const rPr = kid(r, "rPr");
      const text = desc(r, "t")?.textContent ?? "";
      const size = sizeOf(rPr);
      if (!firstSize) firstSize = size;
      const st: string[] = [`font-size:${size.toFixed(2)}pt`];
      const bold = rPr?.getAttribute("b") ?? defRPr("b");
      const ital = rPr?.getAttribute("i") ?? defRPr("i");
      if (bold === "1" || bold === "true") st.push("font-weight:700");
      if (ital === "1" || ital === "true") st.push("font-style:italic");
      const u = rPr?.getAttribute("u");
      if (u && u !== "none") st.push("text-decoration:underline");
      if (rPr?.getAttribute("strike") && rPr.getAttribute("strike") !== "noStrike") st.push("text-decoration:line-through");
      const color = colorFrom(kid(rPr, "solidFill"), ctx) ?? defColor ?? defs.fontRefColor ?? `#${ctx.theme.colors[ctx.clrMap.tx1 ?? "dk1"] ?? "000000"}`;
      if (color) st.push(`color:${color}`);
      st.push(`font-family:${fontStack(path(rPr, "latin")?.getAttribute("typeface") ?? defFont ?? (defs.kind === "title" ? "+mj-lt" : "+mn-lt"), ctx).replace(/"/g, "'")}`);
      const base = attrNum(rPr, "baseline");
      if (base) st.push(`vertical-align:${base > 0 ? "super" : "sub"};font-size:${(size * 0.7).toFixed(2)}pt`);
      const cap = rPr?.getAttribute("cap");
      if (cap === "all") st.push("text-transform:uppercase");
      return `<span style="${st.join(";")}">${escapeHtml(text)}</span>`;
    });
    const endSize = sizeOf(kid(p, "endParaRPr"));
    const lineH = (lnPct ?? 1) * (1 - lnReduce) * 1.2;
    const pst = [
      `text-align:${algn === "ctr" ? "center" : algn === "r" ? "right" : algn === "just" ? "justify" : "left"}`,
      `margin:${spcBef}pt 0 ${spcAft}pt 0`,
      `line-height:${lineH.toFixed(3)}`,
      `padding-left:${px(marL)}px`,
      `font-size:${(firstSize || endSize).toFixed(2)}pt`,
    ];
    const bulletHtml = bullet
      ? `<span style="display:inline-block;width:${Math.max(px(-indent), 14)}px;margin-left:${px(indent)}px">${bullet}</span>`
      : indent ? `<span style="display:inline-block;width:0;margin-left:${px(indent)}px"></span>` : "";
    paras.push(`<p style="${pst.join(";")}">${bulletHtml}${spans.join("") || "&#8203;"}</p>`);
  }
  return `<div style="position:absolute;inset:0;display:flex;flex-direction:column;justify-content:${justify};${pad}${wrap}overflow:visible">${paras.join("")}</div>`;
}

interface RenderEnv {
  part: PartInfo;
  layout: PartInfo | null;
  master: PartInfo | null;
  ctx: Ctx;
  masterTx: El | null;
}

async function renderShape(sp: El, env: RenderEnv, xf: Xform, inherit = true): Promise<string> {
  const { ctx } = env;
  const ln = sp.localName;

  if (ln === "grpSp") {
    const g = kid(sp, "grpSpPr");
    const gx = kid(g, "xfrm");
    const box = readXfrm(gx);
    const chOff = kid(gx, "chOff"), chExt = kid(gx, "chExt");
    let inner = xf;
    if (box && chOff && chExt) {
      const cx = px(attrNum(chOff, "x")), cy = px(attrNum(chOff, "y"));
      const cw = px(attrNum(chExt, "cx")) || 1, ch = px(attrNum(chExt, "cy")) || 1;
      const sx = box.w / cw, sy = box.h / ch;
      inner = (b) => xf({ ...b, x: box.x + (b.x - cx) * sx, y: box.y + (b.y - cy) * sy, w: b.w * sx, h: b.h * sy });
    }
    const out: string[] = [];
    for (const c of kids(sp)) out.push(await renderShape(c, env, inner, inherit));
    return out.join("");
  }

  if (ln === "sp" || ln === "cxnSp") {
    const spPr = kid(sp, "spPr");
    const style = kid(sp, "style");
    const ph = phOf(sp);
    const layoutPh = ph && inherit ? findPh(env.layout, ph) : null;
    const masterPh = ph && inherit ? findPh(env.master, ph) : null;
    let box = readXfrm(kid(spPr, "xfrm")) ?? readXfrm(kid(kid(layoutPh, "spPr"), "xfrm")) ?? readXfrm(kid(kid(masterPh, "spPr"), "xfrm"));
    if (!box) return "";
    box = xf(box);
    const kind = styleKind(ph);
    const txName = kind === "title" ? "titleStyle" : kind === "body" ? "bodyStyle" : "otherStyle";
    const defs: TextDefaults = {
      kind,
      lstChain: [
        layoutPh ? path(layoutPh, "txBody", "lstStyle") : null,
        masterPh ? path(masterPh, "txBody", "lstStyle") : null,
        ph ? kid(env.masterTx, txName) : null,
      ],
      fontRefColor: style ? colorFrom(kid(style, "fontRef"), ctx) : null,
    };
    const fill = fillCss(spPr, style, ctx) || (layoutPh ? fillCss(kid(layoutPh, "spPr"), null, ctx) : "");
    const border = lineCss(spPr, style, ctx);
    const geom = geomCss(spPr, box);
    const tx = kid(sp, "txBody");
    const text = tx ? textBodyHtml(tx, box, ctx, defs) : "";
    if (!fill && !border && !text) return "";
    // Connectors are lines: draw only the top/left edge.
    if (ln === "cxnSp") {
      const c = border.match(/border:([^;]+);/)?.[1] ?? "1px solid #888";
      const horiz = box.h < box.w;
      return `<div style="${boxStyle(box)}${horiz ? `border-top:${c};height:0` : `border-left:${c};width:0`}"></div>`;
    }
    return `<div style="${boxStyle(box)}${fill}${border}${geom}box-sizing:border-box">${text}</div>`;
  }

  if (ln === "pic") {
    const spPr = kid(sp, "spPr");
    let box = readXfrm(kid(spPr, "xfrm"));
    const ph = phOf(sp);
    if (!box && ph) box = readXfrm(kid(kid(findPh(env.layout, ph), "spPr"), "xfrm"));
    if (!box) return "";
    box = xf(box);
    const blipFill = kid(sp, "blipFill");
    const blip = kid(blipFill, "blip");
    const rid = rAttr(blip, "embed");
    const rel = env.part.rels.find((r) => r.id === rid);
    const url = rel ? await mediaUrl(ctx, rel.target) : null;
    if (!url) return "";
    const src = kid(blipFill, "srcRect");
    const geom = geomCss(spPr, box);
    if (src) {
      const l = attrNum(src, "l") / 100000, t = attrNum(src, "t") / 100000, r = attrNum(src, "r") / 100000, b = attrNum(src, "b") / 100000;
      const iw = box.w / Math.max(0.01, 1 - l - r), ih = box.h / Math.max(0.01, 1 - t - b);
      return `<div style="${boxStyle(box)}overflow:hidden;${geom}"><img src="${url}" style="position:absolute;max-width:none;left:${(-l * iw).toFixed(2)}px;top:${(-t * ih).toFixed(2)}px;width:${iw.toFixed(2)}px;height:${ih.toFixed(2)}px"/></div>`;
    }
    return `<div style="${boxStyle(box)}overflow:hidden;${geom}"><img src="${url}" style="width:100%;height:100%;max-width:none;display:block"/></div>`;
  }

  if (ln === "graphicFrame") {
    let box = readXfrm(kid(sp, "xfrm"));
    if (!box) return "";
    box = xf(box);
    const tbl = desc(sp, "tbl");
    if (!tbl) {
      const uri = desc(sp, "graphicData")?.getAttribute("uri") ?? "";
      if (uri.includes("chart")) ctx.warnings.add("Charts aren't supported yet and were left out.");
      else if (uri.includes("diagram")) ctx.warnings.add("SmartArt diagrams aren't supported yet and were left out.");
      return "";
    }
    const cols = kids(kid(tbl, "tblGrid"), "gridCol").map((c) => px(attrNum(c, "w")));
    const rows = kids(tbl, "tr").map((tr) => {
      const h = px(attrNum(tr, "h"));
      const cells = kids(tr, "tc")
        .filter((tc) => tc.getAttribute("hMerge") !== "1" && tc.getAttribute("vMerge") !== "1")
        .map((tc) => {
          const tcPr = kid(tc, "tcPr");
          const bg = colorFrom(kid(tcPr, "solidFill"), ctx);
          const span = attrNum(tc, "gridSpan", 1), rs = attrNum(tc, "rowSpan", 1);
          const paras = kids(kid(tc, "txBody"), "p")
            .map((p) => {
              const runs = kids(p, "r").map((r) => {
                const rPr = kid(r, "rPr");
                const sz = rPr?.getAttribute("sz");
                const color = colorFrom(kid(rPr, "solidFill"), ctx);
                const st = [sz ? `font-size:${Number(sz) / 100}pt` : "font-size:14pt", rPr?.getAttribute("b") === "1" ? "font-weight:700" : "", color ? `color:${color}` : ""].filter(Boolean).join(";");
                return `<span style="${st}">${escapeHtml(desc(r, "t")?.textContent ?? "")}</span>`;
              });
              const algn = kid(p, "pPr")?.getAttribute("algn");
              return `<p style="margin:0;text-align:${algn === "ctr" ? "center" : algn === "r" ? "right" : "left"}">${runs.join("") || "&#8203;"}</p>`;
            })
            .join("");
          return `<td${span > 1 ? ` colspan="${span}"` : ""}${rs > 1 ? ` rowspan="${rs}"` : ""} style="border:1px solid #bfbfbf;padding:4px 8px;vertical-align:top;${bg ? `background:${bg};` : ""}">${paras}</td>`;
        });
      return `<tr style="height:${h}px">${cells.join("")}</tr>`;
    });
    return `<div style="${boxStyle(box)}height:auto"><table style="border-collapse:collapse;width:100%;max-width:none;margin:0;font-family:${fontStack(null, ctx).replace(/"/g, "'")}"><colgroup>${cols.map((w) => `<col style="width:${w}px">`).join("")}</colgroup>${rows.join("")}</table></div>`;
  }

  if (ln === "AlternateContent") {
    const fb = kid(sp, "Fallback") ?? kid(sp, "Choice");
    const out: string[] = [];
    for (const c of kids(fb)) out.push(await renderShape(c, env, xf, inherit));
    return out.join("");
  }
  return "";
}

async function backgroundCss(parts: (PartInfo | null)[], ctx: Ctx): Promise<string> {
  for (const part of parts) {
    if (!part) continue;
    const bg = path(part.doc, "cSld", "bg");
    if (!bg) continue;
    const bgPr = kid(bg, "bgPr");
    if (bgPr) {
      const solid = kid(bgPr, "solidFill");
      if (solid) return `background:${colorFrom(solid, ctx) ?? "#fff"};`;
      const grad = kid(bgPr, "gradFill");
      if (grad) return fillCss(bgPr, null, ctx);
      const blip = path(bgPr, "blipFill", "blip");
      if (blip) {
        const rel = part.rels.find((r) => r.id === rAttr(blip, "embed"));
        const url = rel ? await mediaUrl(ctx, rel.target) : null;
        if (url) return `background:url('${url}') center/cover no-repeat;`;
      }
    }
    const ref = kid(bg, "bgRef");
    if (ref) {
      const c = colorFrom(ref, ctx);
      if (c) return `background:${c};`;
    }
  }
  return "background:#ffffff;";
}

async function loadPart(zip: JSZip, p: string | undefined): Promise<PartInfo | null> {
  if (!p) return null;
  const xml = await zip.file(p)?.async("string");
  if (!xml) return null;
  return { path: p, doc: parseXml(xml).documentElement, rels: await readRels(zip, p) };
}

// ─── Public API ──────────────────────────────────────────────────────────────

export interface PptxDeck {
  slides: FixedPage[];
  notes: string[];
  widthPx: number;
  heightPx: number;
  warnings: string[];
}

export async function pptxToSlides(file: Blob, onProgress?: (pct: number, stage?: string) => void): Promise<PptxDeck> {
  const buf = await file.arrayBuffer();
  const sig = new Uint8Array(buf.slice(0, 4));
  if (sig[0] === 0xd0 && sig[1] === 0xcf) {
    throw new Error("This is an older .ppt file. Open it in PowerPoint, Keynote, Google Slides or LibreOffice and save it as .pptx, then try again.");
  }
  if (!(sig[0] === 0x50 && sig[1] === 0x4b)) throw new Error("This doesn't look like a PowerPoint (.pptx) file.");
  const zip = await JSZip.loadAsync(buf);
  const pres = await loadPart(zip, "ppt/presentation.xml");
  if (!pres) throw new Error("This doesn't look like a PowerPoint (.pptx) file.");

  const sz = desc(pres.doc, "sldSz");
  const widthPx = Math.round(px(attrNum(sz, "cx", 12192000)));
  const heightPx = Math.round(px(attrNum(sz, "cy", 6858000)));

  const order = kids(desc(pres.doc, "sldIdLst"), "sldId")
    .map((s) => pres.rels.find((r) => r.id === rAttr(s, "id"))?.target)
    .filter(Boolean) as string[];

  const warnings = new Set<string>();
  const media = new Map<string, string>();
  const slides: FixedPage[] = [];
  const notes: string[] = [];
  const masterCache = new Map<string, { part: PartInfo | null; theme: Theme; clrMap: Record<string, string> }>();

  for (let i = 0; i < order.length; i++) {
    onProgress?.(5 + (40 * i) / order.length, `Reading slide ${i + 1} of ${order.length}`);
    const slide = await loadPart(zip, order[i]);
    if (!slide) continue;
    if (slide.doc.getAttribute("show") === "0") continue;
    const layoutPath = slide.rels.find((r) => r.type.endsWith("/slideLayout"))?.target;
    const layout = await loadPart(zip, layoutPath);
    const masterPath = layout?.rels.find((r) => r.type.endsWith("/slideMaster"))?.target;
    let m = masterPath ? masterCache.get(masterPath) : undefined;
    if (!m) {
      const master = await loadPart(zip, masterPath);
      const themePath = master?.rels.find((r) => r.type.endsWith("/theme"))?.target;
      const theme = await parseTheme(zip, themePath);
      const clrMapEl = master ? kid(master.doc, "clrMap") : null;
      const clrMap: Record<string, string> = { bg1: "lt1", tx1: "dk1", bg2: "lt2", tx2: "dk2" };
      if (clrMapEl) for (const a of Array.from(clrMapEl.attributes)) clrMap[a.localName] = a.value;
      m = { part: master, theme, clrMap };
      if (masterPath) masterCache.set(masterPath, m);
    }
    const ctx: Ctx = { theme: m.theme, clrMap: m.clrMap, zip, media, warnings };
    const masterTx = m.part ? kid(m.part.doc, "txStyles") : null;

    const bg = await backgroundCss([slide, layout, m.part], ctx);
    const html: string[] = [];
    const showMaster = slide.doc.getAttribute("showMasterSp") !== "0";
    const layoutShowMaster = layout?.doc.getAttribute("showMasterSp") !== "0";
    const decor = async (part: PartInfo | null) => {
      if (!part) return;
      const env: RenderEnv = { part, layout: null, master: null, ctx, masterTx };
      for (const sp of kids(desc(part.doc, "spTree"))) {
        if ((sp.localName === "sp" && phOf(sp)) || ["nvGrpSpPr", "grpSpPr"].includes(sp.localName)) continue;
        html.push(await renderShape(sp, env, identity, false));
      }
    };
    if (showMaster && layoutShowMaster) await decor(m.part);
    if (showMaster) await decor(layout);

    const env: RenderEnv = { part: slide, layout, master: m.part, ctx, masterTx };
    for (const sp of kids(desc(slide.doc, "spTree"))) {
      if (["nvGrpSpPr", "grpSpPr"].includes(sp.localName)) continue;
      html.push(await renderShape(sp, env, identity, true));
    }
    slides.push({ html: `<div style="position:absolute;inset:0;${bg}">${html.join("")}</div>`, widthPx, heightPx });

    const notesPath = slide.rels.find((r) => r.type.endsWith("/notesSlide"))?.target;
    const notesPart = await loadPart(zip, notesPath);
    let noteText = "";
    if (notesPart) {
      for (const sp of Array.from(notesPart.doc.getElementsByTagName("*")).filter((e) => e.localName === "sp")) {
        const ph = phOf(sp);
        if (ph?.type === "body") {
          noteText = kids(kid(sp, "txBody"), "p")
            .map((p) => Array.from(p.getElementsByTagName("*")).filter((e) => e.localName === "t").map((t) => t.textContent).join(""))
            .join("\n")
            .trim();
        }
      }
    }
    notes.push(noteText);
  }
  if (slides.length === 0) throw new Error("This presentation has no visible slides.");
  return { slides, notes, widthPx, heightPx, warnings: [...warnings] };
}

/** A simple notes page at slide size: slide number, then the speaker notes. */
export function notesPage(index: number, text: string, widthPx: number, heightPx: number): FixedPage {
  const body = text
    .split("\n")
    .map((l) => `<p style="margin:0 0 10px">${escapeHtml(l) || "&#8203;"}</p>`)
    .join("");
  return {
    widthPx,
    heightPx,
    html: `<div style="position:absolute;inset:0;background:#fff;padding:48px 64px;font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:#222">
      <p style="margin:0 0 18px;font-size:13pt;font-weight:700;color:#E8607A">Notes · Slide ${index + 1}</p>
      <div style="font-size:15pt;line-height:1.5">${body}</div></div>`,
  };
}
