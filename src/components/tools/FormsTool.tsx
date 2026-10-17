"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, Loader2, MousePointerClick, PenLine, Save, Trash2, Type } from "lucide-react";
import { fillForm, readForm, type FormField, type SignaturePlacement } from "@/lib/formsPdf";
import { openPdf, type PDFDocumentProxy } from "@/lib/pdfjs";
import { baseName, bytesToBlob, friendlyError, MIME } from "@/lib/fileUtils";
import { cn } from "@/lib/utils";
import {
  FileRow, Notice, Panel, PrimaryButton, ProgressCard, RangeField, ResultCard, Section,
  Segmented, Stage, Toggle, UploadZone, Workspace, inputClass, useJob, PanelIntro,
} from "./kit";

interface PageView {
  url: string;
  w: number; // viewport px at scale 1
  h: number;
  toView: (rect: number[]) => number[];
  toPdf: (x: number, y: number) => number[];
}

// ─── Signature pad ───────────────────────────────────────────────────────────

function SignaturePad({ onChange, color }: { onChange: (png: { data: Uint8Array; aspect: number } | null) => void; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const dirty = useRef(false);

  useEffect(() => {
    const c = ref.current!;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.clientWidth * ratio;
    c.height = c.clientHeight * ratio;
    const ctx = c.getContext("2d")!;
    ctx.scale(ratio, ratio);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, []);

  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const exportPng = useCallback(async () => {
    const c = ref.current!;
    if (!dirty.current) return onChange(null);
    // Trim to the drawn area.
    const ctx = c.getContext("2d")!;
    const { width, height } = c;
    const data = ctx.getImageData(0, 0, width, height).data;
    let minX = width, minY = height, maxX = 0, maxY = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 10) {
        if (x < minX) minX = x; if (x > maxX) maxX = x;
        if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
    if (maxX <= minX || maxY <= minY) return onChange(null);
    const pad = 6;
    const w = maxX - minX + pad * 2, h = maxY - minY + pad * 2;
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    out.getContext("2d")!.drawImage(c, minX - pad, minY - pad, w, h, 0, 0, w, h);
    const blob: Blob = await new Promise((r) => out.toBlob((b) => r(b!), "image/png"));
    onChange({ data: new Uint8Array(await blob.arrayBuffer()), aspect: h / w });
  }, [onChange]);

  return (
    <div className="space-y-2">
      <canvas
        ref={ref}
        aria-label="Signature drawing area"
        className="w-full h-32 rounded-xl border border-dashed border-border bg-white touch-none cursor-crosshair"
        onPointerDown={(e) => {
          drawing.current = true;
          last.current = pos(e);
          (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drawing.current || !last.current) return;
          const p = pos(e);
          const ctx = ref.current!.getContext("2d")!;
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1.6, 3.2 - Math.hypot(p.x - last.current.x, p.y - last.current.y) * 0.06);
          ctx.beginPath();
          ctx.moveTo(last.current.x, last.current.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          last.current = p;
          dirty.current = true;
        }}
        onPointerUp={() => {
          drawing.current = false;
          exportPng();
        }}
      />
      <button
        type="button"
        onClick={() => {
          const c = ref.current!;
          c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
          dirty.current = false;
          onChange(null);
        }}
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground hover:text-foreground"
      >
        <Eraser className="w-3.5 h-3.5" /> Clear
      </button>
    </div>
  );
}

async function typedSignature(text: string, color: string): Promise<{ data: Uint8Array; aspect: number } | null> {
  if (!text.trim()) return null;
  const font = `italic 64px "Snell Roundhand", "Segoe Script", "Brush Script MT", "Apple Chancery", cursive`;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d")!;
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 24;
  c.width = w;
  c.height = 96;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.fillText(text, 12, 50);
  const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), "image/png"));
  return { data: new Uint8Array(await blob.arrayBuffer()), aspect: 96 / w };
}

// ─── Tool ────────────────────────────────────────────────────────────────────

export function FormsTool() {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [fields, setFields] = useState<FormField[]>([]);
  const [values, setValues] = useState<Record<string, FormField["value"]>>({});
  const [hadXfa, setHadXfa] = useState(false);
  const [pages, setPages] = useState<PageView[]>([]);
  const [loading, setLoading] = useState(false);
  const [focus, setFocus] = useState<string | null>(null);

  const [sigMode, setSigMode] = useState<"draw" | "type">("draw");
  const [sigColor, setSigColor] = useState("#1e3a8a");
  const [typed, setTyped] = useState("");
  const [sig, setSig] = useState<{ data: Uint8Array; aspect: number } | null>(null);
  const [sigWidth, setSigWidth] = useState(160);
  const [placing, setPlacing] = useState(false);
  const [placements, setPlacements] = useState<SignaturePlacement[]>([]);
  const [flatten, setFlatten] = useState(false);
  const job = useJob();
  const inputRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (sigMode !== "type") return;
    let cancelled = false;
    typedSignature(typed, sigColor).then((s) => !cancelled && setSig(s));
    return () => {
      cancelled = true;
    };
  }, [typed, sigColor, sigMode]);

  const pick = async (f: File) => {
    job.reset();
    setLoading(true);
    setFile(f);
    setPlacements([]);
    try {
      const b = new Uint8Array(await f.arrayBuffer());
      const { fields: fl, hadXfa: xfa } = await readForm(b.slice());
      setBytes(b);
      setFields(fl);
      setHadXfa(xfa);
      setValues(Object.fromEntries(fl.map((x) => [x.name, x.value])));
      const pdf: PDFDocumentProxy = await openPdf(b);
      const views: PageView[] = [];
      for (let i = 1; i <= Math.min(pdf.numPages, 50); i++) {
        const page = await pdf.getPage(i);
        const vp1 = page.getViewport({ scale: 1 });
        const vp = page.getViewport({ scale: 1.6 });
        const c = document.createElement("canvas");
        c.width = Math.ceil(vp.width);
        c.height = Math.ceil(vp.height);
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: ctx, viewport: vp, canvas: c, annotationMode: 0 } as never).promise;
        views.push({
          url: c.toDataURL("image/jpeg", 0.85),
          w: vp1.width,
          h: vp1.height,
          toView: (r) => {
            const [ax, ay] = vp1.convertToViewportPoint(r[0], r[1]);
            const [bx, by] = vp1.convertToViewportPoint(r[2], r[3]);
            return [ax, ay, bx, by];
          },
          toPdf: (x, y) => vp1.convertToPdfPoint(x, y),
        });
        c.width = c.height = 0;
      }
      pdf.loadingTask.destroy();
      setPages(views);
    } catch (e) {
      setFile(null);
      job.setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setBytes(null);
    setFields([]);
    setPages([]);
    setPlacements([]);
    setSig(null);
    job.reset();
  };

  const setVal = (name: string, v: FormField["value"]) => setValues((s) => ({ ...s, [name]: v }));

  const place = (pageIdx: number, e: React.MouseEvent<HTMLDivElement>) => {
    if (!placing || !sig) return;
    const r = e.currentTarget.getBoundingClientRect();
    const view = pages[pageIdx];
    const vx = ((e.clientX - r.left) / r.width) * view.w;
    const vy = ((e.clientY - r.top) / r.height) * view.h;
    const [x, y] = view.toPdf(vx, vy);
    setPlacements((p) => [...p, { id: `${Date.now()}-${Math.random()}`, page: pageIdx, x, y, widthPt: sigWidth * 0.75, png: sig.data, aspect: sig.aspect }]);
    setPlacing(false);
  };

  const save = () => {
    if (!file || !bytes) return;
    job.run(async (report) => {
      report(30, "Filling in fields");
      const out = await fillForm(bytes.slice(), values, placements, flatten);
      report(100, "Done");
      return [{ name: `${baseName(file.name)}_filled.pdf`, blob: bytesToBlob(out, MIME.pdf) }];
    });
  };

  const editable = fields.filter((f) => !f.readOnly);

  return (
    <Workspace
      main={
        <Stage>
          {!file ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".pdf"]} onFiles={(f) => pick(f[0])} onError={job.setError} title="Drop a PDF form to fill or sign" />
              {job.error && <div className="mt-4"><Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice></div>}
            </div>
          ) : loading ? (
            <div className="m-auto flex items-center gap-2 text-muted-foreground text-[13px]"><Loader2 className="w-4 h-4 animate-spin" /> Reading form…</div>
          ) : (
            <div className="flex flex-col items-center gap-6 pb-10">
              {placing && (
                <div className="sticky top-0 z-10 flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground text-[12.5px] font-semibold shadow-lg">
                  <MousePointerClick className="w-4 h-4" /> Click on a page to place your signature
                </div>
              )}
              {pages.map((p, i) => (
                <div
                  key={i}
                  onClick={(e) => place(i, e)}
                  className={cn("relative w-full max-w-[820px] bg-white shadow-md rounded-sm", placing && "cursor-crosshair ring-2 ring-primary/40")}
                  style={{ aspectRatio: `${p.w} / ${p.h}` }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={`Page ${i + 1}`} className="absolute inset-0 w-full h-full select-none" draggable={false} />
                  {fields.flatMap((f) =>
                    f.widgets.filter((w) => w.page === i).map((w, k) => {
                      const [x1, y1, x2, y2] = p.toView(w.rect);
                      const left = Math.min(x1, x2), top = Math.min(y1, y2);
                      const v = values[f.name];
                      const filled = f.kind === "checkbox" ? v === true : Array.isArray(v) ? v.length > 0 : !!v;
                      return (
                        <button
                          type="button"
                          key={`${f.name}-${k}`}
                          title={f.label}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (placing) return;
                            setFocus(f.name);
                            if (f.kind === "checkbox" && !f.readOnly) setVal(f.name, !(v === true));
                            inputRefs.current[f.name]?.scrollIntoView({ behavior: "smooth", block: "center" });
                            (inputRefs.current[f.name] as HTMLInputElement | null)?.focus?.();
                          }}
                          className={cn(
                            "absolute rounded-[3px] border transition overflow-hidden text-left",
                            f.readOnly ? "border-transparent" : focus === f.name ? "border-primary bg-primary/20" : filled ? "border-emerald-500/60 bg-emerald-400/15" : "border-sky-500/60 bg-sky-400/15 hover:bg-sky-400/30"
                          )}
                          style={{ left: `${(left / p.w) * 100}%`, top: `${(top / p.h) * 100}%`, width: `${(Math.abs(x2 - x1) / p.w) * 100}%`, height: `${(Math.abs(y2 - y1) / p.h) * 100}%` }}
                        >
                          {f.kind === "text" && typeof v === "string" && v && (
                            <span className="block px-0.5 text-[10px] leading-tight text-neutral-900 truncate">{v}</span>
                          )}
                          {f.kind === "checkbox" && v === true && <span className="block text-center text-[11px] font-bold text-neutral-900">✓</span>}
                        </button>
                      );
                    })
                  )}
                  {placements.filter((s) => s.page === i).map((s) => {
                    const h = s.widthPt * s.aspect;
                    const [x1, y1, x2, y2] = p.toView([s.x - s.widthPt / 2, s.y - h / 2, s.x + s.widthPt / 2, s.y + h / 2]);
                    const url = URL.createObjectURL(new Blob([s.png.slice().buffer], { type: "image/png" }));
                    return (
                      <div key={s.id} className="absolute group" style={{ left: `${(Math.min(x1, x2) / p.w) * 100}%`, top: `${(Math.min(y1, y2) / p.h) * 100}%`, width: `${(Math.abs(x2 - x1) / p.w) * 100}%` }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt="Signature" className="w-full outline-dashed outline-1 outline-primary/50" onLoad={() => URL.revokeObjectURL(url)} />
                        <button
                          type="button"
                          aria-label="Remove signature"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPlacements((ps) => ps.filter((x) => x.id !== s.id));
                          }}
                          className="absolute -top-3 -right-3 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow opacity-0 group-hover:opacity-100 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                  <span className="absolute -left-8 top-1 text-[11px] font-semibold text-muted-foreground hidden sm:block">{i + 1}</span>
                </div>
              ))}
            </div>
          )}
        </Stage>
      }
      panel={
        <Panel
          title="Fill & Sign PDF"
          subtitle="Complete form fields and add a signature"
          footer={
            file && !loading && job.status !== "done" ? (
              <PrimaryButton onClick={save} loading={job.status === "working"} icon={<Save className="w-5 h-5" />}>
                {job.status === "working" ? "Saving…" : "Save filled PDF"}
              </PrimaryButton>
            ) : undefined
          }
        >
          {!file && <PanelIntro hint="Upload a PDF. Fillable fields are detected automatically — any PDF can be signed." />}
          {file && (
            <>
              <FileRow name={file.name} size={file.size} meta={loading ? "Reading…" : `${editable.length} fillable field${editable.length === 1 ? "" : "s"}`} onRemove={job.status === "working" ? undefined : reset} />
              {job.status === "done" ? (
                <ResultCard outputs={job.outputs} onReset={() => job.reset()} resetLabel="Keep editing" description={flatten ? "Fields were flattened so they can't be changed." : "Fields stay editable in any PDF reader."} />
              ) : (
                !loading && (
                  <>
                    {hadXfa && <Notice tone="warn">This is an XFA (dynamic) form. We&apos;ll fill its standard fields; dynamic parts may not survive.</Notice>}
                    {editable.length === 0 ? (
                      <Notice tone="info">This PDF has no fillable fields. You can still sign it below.</Notice>
                    ) : (
                      <Section label="Form fields" hint="Click a highlighted box on the page to jump to it.">
                        <div className="space-y-3">
                          {editable.map((f) => {
                            const v = values[f.name];
                            return (
                              <div key={f.name} className={cn("space-y-1 rounded-lg transition", focus === f.name && "ring-2 ring-primary/30 p-1.5 -m-1.5")}>
                                {f.kind !== "checkbox" && <label className="block text-[12px] font-semibold text-foreground truncate" title={f.name}>{f.label}</label>}
                                {f.kind === "text" &&
                                  (f.multiline ? (
                                    <textarea
                                      ref={(el) => { inputRefs.current[f.name] = el; }}
                                      value={String(v ?? "")}
                                      maxLength={f.maxLength}
                                      onFocus={() => setFocus(f.name)}
                                      onChange={(e) => setVal(f.name, e.target.value)}
                                      rows={3}
                                      className={cn(inputClass, "h-auto py-2")}
                                    />
                                  ) : (
                                    <input
                                      ref={(el) => { inputRefs.current[f.name] = el; }}
                                      value={String(v ?? "")}
                                      maxLength={f.maxLength}
                                      onFocus={() => setFocus(f.name)}
                                      onChange={(e) => setVal(f.name, e.target.value)}
                                      className={inputClass}
                                      data-testid={`field-${f.name}`}
                                    />
                                  ))}
                                {f.kind === "checkbox" && (
                                  <label className="flex items-center gap-2 text-[13px] text-foreground cursor-pointer" ref={(el) => { inputRefs.current[f.name] = el; }}>
                                    <input type="checkbox" checked={v === true} onChange={(e) => setVal(f.name, e.target.checked)} className="w-4 h-4 accent-[var(--primary)]" />
                                    {f.label}
                                  </label>
                                )}
                                {(f.kind === "radio" || f.kind === "dropdown") && (
                                  <select
                                    ref={(el) => { inputRefs.current[f.name] = el; }}
                                    value={String(v ?? "")}
                                    onFocus={() => setFocus(f.name)}
                                    onChange={(e) => setVal(f.name, e.target.value)}
                                    className={inputClass}
                                  >
                                    <option value="">—</option>
                                    {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                                  </select>
                                )}
                                {f.kind === "list" && (
                                  <select
                                    multiple
                                    ref={(el) => { inputRefs.current[f.name] = el; }}
                                    value={Array.isArray(v) ? v : []}
                                    onChange={(e) => setVal(f.name, Array.from(e.target.selectedOptions).map((o) => o.value))}
                                    className={cn(inputClass, "h-24 py-1")}
                                  >
                                    {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                                  </select>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </Section>
                    )}

                    <Section label="Signature">
                      <Segmented
                        value={sigMode}
                        onChange={(m) => { setSigMode(m); setSig(null); }}
                        cols={2}
                        options={[{ value: "draw", label: "Draw" }, { value: "type", label: "Type" }]}
                      />
                      {sigMode === "draw" ? (
                        <SignaturePad onChange={setSig} color={sigColor} />
                      ) : (
                        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type your name" className={cn(inputClass, "italic")} aria-label="Typed signature" />
                      )}
                      <div className="flex items-center gap-2">
                        {["#111111", "#1e3a8a", "#b91c1c"].map((c) => (
                          <button key={c} type="button" aria-label={`Ink colour ${c}`} onClick={() => setSigColor(c)} className={cn("w-6 h-6 rounded-full border-2", sigColor === c ? "border-primary" : "border-transparent")} style={{ background: c }} />
                        ))}
                      </div>
                      <RangeField label="Signature width" value={sigWidth} onChange={setSigWidth} min={80} max={320} step={10} format={(v) => `${v}px`} />
                      <button
                        type="button"
                        disabled={!sig}
                        onClick={() => setPlacing(!placing)}
                        className={cn(
                          "w-full h-10 rounded-xl border text-[13px] font-semibold flex items-center justify-center gap-2 transition disabled:opacity-40",
                          placing ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/60 text-foreground"
                        )}
                      >
                        {sigMode === "draw" ? <PenLine className="w-4 h-4" /> : <Type className="w-4 h-4" />}
                        {placing ? "Click a page… (cancel)" : placements.length ? "Place another signature" : "Place signature on page"}
                      </button>
                      {placements.length > 0 && <p className="text-[11.5px] text-muted-foreground">{placements.length} signature{placements.length > 1 ? "s" : ""} placed — hover one to remove it.</p>}
                    </Section>

                    <Toggle checked={flatten} onChange={setFlatten} label="Flatten form" description="Locks the answers into the page so they can't be edited." />
                    {job.status === "working" && <ProgressCard pct={job.progress} stage={job.stage} />}
                    {job.error && <Notice tone="error">{job.error}</Notice>}
                  </>
                )
              )}
            </>
          )}
        </Panel>
      }
    />
  );
}
