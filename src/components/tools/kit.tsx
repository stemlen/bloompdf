"use client";

/**
 * kit.tsx — shared building blocks for BloomPDF tool workspaces.
 * Every piece uses theme tokens so tools look right in light and dark mode.
 */

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, Download, Info, Loader2, RotateCcw, Trash2, TriangleAlert, Undo2, X } from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";
import { MAX_FILE_BYTES, downloadBlob, friendlyError, matchesAccept } from "@/lib/fileUtils";
import { openPdf } from "@/lib/pdfjs";
import { removePagesFromPDF } from "@/lib/removePages";
import { setHandoff } from "@/lib/handoff";
import { getToolBySlug } from "@/lib/tools";
import { ToolIcon } from "@/components/icons/ToolIcons";
import { useCurrentTool } from "./ToolContext";

// ─── Layout ──────────────────────────────────────────────────────────────────

export function Workspace({ main, panel, empty = false, className }: { main: ReactNode; panel: ReactNode; /** True until a file is chosen: only the start screen shows. */ empty?: boolean; className?: string }) {
  return (
    <div className={cn("ws", className)} data-empty={empty}>
      <div className="ws-canvas custom-scrollbar flex flex-col">{main}</div>
      {panel}
    </div>
  );
}

export function Panel({
  title,
  children,
  footer,
}: {
  /** Names the panel for screen readers; the page heading already shows it. */
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <aside className="ws-panel" aria-label={`${title}: options`}>
      <div className="custom-scrollbar space-y-7 p-5 sm:p-6 md:flex-1 md:overflow-y-auto">{children}</div>
      {footer && <div className="sticky bottom-0 z-10 border-t border-border bg-card p-4 md:static md:px-6">{footer}</div>}
    </aside>
  );
}

export function Section({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-2.5">
      <div>
        <h3 className="text-[16px] font-semibold">{label}</h3>
        {hint && <p className="text-[15px] text-muted-foreground mt-0.5 leading-snug">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

// ─── Upload ──────────────────────────────────────────────────────────────────

export function UploadZone({
  accept,
  multiple = false,
  onFiles,
  onError,
  title,
  hint,
  compact = false,
}: {
  accept: string[];
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  onError?: (message: string) => void;
  title?: string;
  hint?: string;
  compact?: boolean;
}) {
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();

  const take = useCallback(
    (list: FileList | File[] | null) => {
      if (!list) return;
      const arr = Array.from(list);
      const ok: File[] = [];
      for (const f of arr) {
        if (!matchesAccept(f, accept)) {
          onError?.(`"${f.name}" isn't a supported file. Please choose ${accept.join(", ").toUpperCase()}.`);
          continue;
        }
        if (f.size > MAX_FILE_BYTES) {
          onError?.(`"${f.name}" is ${formatFileSize(f.size)} — the limit is ${formatFileSize(MAX_FILE_BYTES)}.`);
          continue;
        }
        if (f.size === 0) {
          onError?.(`"${f.name}" is empty.`);
          continue;
        }
        ok.push(f);
      }
      if (ok.length) onFiles(multiple ? ok : ok.slice(0, 1));
    },
    [accept, multiple, onFiles, onError]
  );

  return (
    <label
      htmlFor={id}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files);
      }}
      className={cn(START_BOX, over && "border-primary bg-primary/15", compact && "min-h-0 py-8")}
    >
      <input
        id={id}
        ref={inputRef}
        type="file"
        data-testid="file-input"
        className="sr-only"
        accept={accept.join(",")}
        multiple={multiple}
        onChange={(e) => {
          take(e.target.files);
          e.target.value = "";
        }}
      />
      <StartText title={title ?? (multiple ? "Choose your files" : "Choose a file")} button={multiple ? "Choose files" : "Choose file"} note={hint} over={over} accept={accept} />
    </label>
  );
}

const START_BOX = cn(
  "flex min-h-[360px] w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary/45 bg-accent px-6 py-12 text-center transition-colors hover:border-primary",
  "focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-ring"
);

/** Everyday names for the file types a tool accepts. */
function describeTypes(accept: string[]) {
  const names = accept.map((a) => a.replace(".", "").toUpperCase()).filter((a) => !["JPEG", "HTM", "TIF", "TEXT", "MARKDOWN", "DOC", "XLS", "PPT"].includes(a));
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}` : names[0];
}

function StartText({ title, button, note, over, accept }: { title: string; button: string; note?: string; over?: boolean; accept?: string[] }) {
  return (
    <>
      <span className="block text-[1.5rem] font-bold leading-tight sm:text-[1.75rem]">{over ? "Drop it here" : title}</span>
      {note && <span className="mt-2 block text-[17px] text-muted-foreground">{note}</span>}
      <span className="btn-primary pointer-events-none mt-6 h-14 px-8 text-[18px]">{button}</span>
      <span className="mt-4 block text-[17px] font-medium [@media(pointer:coarse)]:hidden">or drag it here</span>
      <span className="mt-6 block text-[15px] text-muted-foreground">{accept ? `${describeTypes(accept)}, up to 100 MB. ` : "PDF, up to 100 MB. "}It stays on your device.</span>
    </>
  );
}

/** The same start screen for tools that manage their own file input. */
export function StartButton({ onClick, title, note, button = "Choose file", accept, className }: { className?: string; onClick: () => void; title: string; note?: string; button?: string; accept?: string[] }) {
  return (
    <button type="button" onClick={onClick} className={cn(START_BOX, "m-4 max-w-2xl", className)}>
      <StartText title={title} note={note} button={button} accept={accept} />
    </button>
  );
}

export function FileRow({
  name,
  size,
  meta,
  onRemove,
  thumb,
}: {
  name: string;
  size?: number;
  meta?: string;
  onRemove?: () => void;
  thumb?: string;
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/40">
      {thumb ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumb} alt="" className="w-10 h-12 object-cover rounded-md border border-border bg-white flex-shrink-0" />
      ) : (
        <div className="w-10 h-12 rounded-md bg-accent text-primary flex items-center justify-center text-[13px] font-semibold flex-shrink-0">
          {name.split(".").pop()?.toUpperCase().slice(0, 4)}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-semibold text-foreground truncate" title={name}>
          {name}
        </p>
        <p className="text-[14px] text-muted-foreground">
          {[size !== undefined ? formatFileSize(size) : null, meta].filter(Boolean).join(" · ")}
        </p>
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${name}`}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

// ─── Inputs ──────────────────────────────────────────────────────────────────

export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  cols,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; hint?: string }[];
  cols?: number;
}) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols ?? Math.min(options.length, 3)}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "min-h-[48px] rounded-lg border px-3 py-2 text-left",
              active ? "border-primary bg-accent ring-1 ring-primary" : "border-input bg-card hover:border-foreground"
            )}
          >
            <span className={cn("block text-[15px] font-semibold", active ? "text-primary" : "text-foreground")}>{o.label}</span>
            {o.hint && <span className="block text-[14px] text-muted-foreground leading-snug mt-0.5">{o.hint}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full flex items-start justify-between gap-3 text-left group"
    >
      <span>
        <span className="block text-[15px] font-semibold text-foreground">{label}</span>
        {description && <span className="block text-[14px] text-muted-foreground leading-snug mt-0.5">{description}</span>}
      </span>
      <span
        className={cn(
          "relative mt-0.5 inline-flex h-5 w-9 flex-shrink-0 rounded-full transition-colors",
          checked ? "bg-primary" : "bg-input"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-4 w-4 rounded-full bg-white  transition-transform",
            checked ? "translate-x-[18px]" : "translate-x-0.5"
          )}
        />
      </span>
    </button>
  );
}

export function RangeField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  format = (v) => String(v),
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  format?: (v: number) => string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[15px]">
        <span className="font-semibold text-foreground">{label}</span>
        <span className="font-semibold tabular-nums">{format(value)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--primary)]"
        aria-label={label}
      />
    </div>
  );
}

export const inputClass =
  "w-full h-12 px-3.5 rounded-lg border border-input bg-card text-[16px] text-foreground placeholder:text-muted-foreground focus:border-primary";

export function SelectField<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)} className={inputClass}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

// ─── Actions & feedback ──────────────────────────────────────────────────────

export function PrimaryButton({
  onClick,
  disabled,
  loading,
  children,
  icon,
}: {
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      data-testid="process-btn"
      onClick={onClick}
      disabled={disabled || loading}
      className="btn-primary h-14 w-full text-[18px]"
    >
      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : icon}
      {children}
    </button>
  );
}

export function Notice({
  tone = "info",
  children,
  onDismiss,
}: {
  tone?: "info" | "error" | "warn" | "success";
  children: ReactNode;
  onDismiss?: () => void;
}) {
  const styles = {
    info: "bg-muted text-foreground border-border",
    error: "bg-destructive/5 text-destructive border-destructive/40",
    warn: "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25",
    success: "bg-success-soft text-success border-success/30",
  }[tone];
  const Icon = { info: Info, error: AlertCircle, warn: TriangleAlert, success: CheckCircle2 }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} data-testid={tone === "error" ? "error-notice" : undefined} className={cn("flex gap-2.5 items-start rounded-lg border px-3.5 py-3 text-[15px] leading-snug", styles)}>
      <Icon className="w-4 h-4 mt-px flex-shrink-0" />
      <div className="flex-1 font-medium">{children}</div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss" className="opacity-60 hover:opacity-100">
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function ProgressCard({ pct, stage }: { pct: number; stage?: string }) {
  return (
    <div className="space-y-2" aria-live="polite">
      <div className="flex justify-between text-[15px] font-semibold">
        <span className="text-foreground truncate pr-2">{stage ?? "Working…"}</span>
        <span className="text-primary tabular-nums">{Math.round(pct)}%</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300"
          style={{ width: `${Math.max(3, Math.min(100, pct))}%` }}
        />
      </div>
    </div>
  );
}

export interface OutputFile {
  name: string;
  blob: Blob;
}

export function ResultCard({
  title = "Your file is ready",
  description,
  outputs,
  primaryLabel,
  onReset,
  resetLabel = "Start over",
  stats,
  children,
}: {
  title?: string;
  description?: ReactNode;
  outputs: OutputFile[];
  primaryLabel?: string;
  onReset: () => void;
  resetLabel?: string;
  stats?: { label: string; value: string; accent?: boolean }[];
  children?: ReactNode;
}) {
  const main = outputs[0];
  return (
    <div className="space-y-4" data-testid="result-card">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-success-soft text-success flex items-center justify-center flex-shrink-0">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <div>
          <p className="text-[17px] font-semibold text-foreground">{title}</p>
          {description && <p className="text-[15px] text-muted-foreground mt-0.5 leading-snug">{description}</p>}
        </div>
      </div>
      {stats && stats.length > 0 && (
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0,1fr))` }}>
          {stats.map((s) => (
            <div key={s.label} className="rounded-lg border border-border bg-muted/40 px-3 py-2.5">
              <p className="text-[13px] font-semibold text-muted-foreground">{s.label}</p>
              <p className={cn("text-[18px] font-semibold tabular-nums", s.accent ? "text-primary" : "text-foreground")}>{s.value}</p>
            </div>
          ))}
        </div>
      )}
      {children}
      {main && (
        <button
          type="button"
          data-testid="download-btn"
          onClick={() => downloadBlob(main.blob, main.name)}
          className="btn-primary h-14 w-full text-[18px]"
        >
          <Download className="w-5 h-5" />
          {primaryLabel ?? `Download ${main.name.split(".").pop()?.toUpperCase()}`}
        </button>
      )}
      {outputs.length > 1 && (
        <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar">
          {outputs.slice(1).map((o) => (
            <button
              key={o.name}
              type="button"
              onClick={() => downloadBlob(o.blob, o.name)}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-border text-[15px] hover:border-primary/50 hover:bg-primary/5 transition"
            >
              <span className="truncate text-foreground">{o.name}</span>
              <span className="flex items-center gap-1 text-muted-foreground flex-shrink-0">
                {formatFileSize(o.blob.size)} <Download className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      )}
      {main && <NextTools file={main} />}
      <button
        type="button"
        onClick={onReset}
        className="w-full h-10 rounded-lg text-[15px] font-semibold text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center gap-2 transition"
      >
        <RotateCcw className="w-4 h-4" /> {resetLabel}
      </button>
    </div>
  );
}

const NEXT = ["compress-pdf", "pdf-forms", "protect-pdf", "merge-pdf"];

/** Lets people carry the finished PDF straight into another tool. */
function NextTools({ file }: { file: OutputFile }) {
  const router = useRouter();
  const current = useCurrentTool();
  if (!file.name.endsWith(".pdf") || current?.slug === "protect-pdf") return null;
  return (
    <div className="border-t border-border pt-4">
      <p className="text-[15px] text-muted-foreground">Do something else with this file</p>
      <ul className="mt-1">
        {NEXT.filter((s) => s !== current?.slug).slice(0, 3).map((slug) => {
          const tool = getToolBySlug(slug)!;
          return (
            <li key={slug}>
              <button
                type="button"
                onClick={() => {
                  setHandoff([new File([file.blob], file.name, { type: "application/pdf" })]);
                  router.push(`/tools/${slug}`);
                }}
                className="-mx-2 flex min-h-[44px] w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 text-left text-[16px] font-medium hover:bg-muted"
              >
                <ToolIcon slug={slug} size={26} />
                {tool.name}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ─── Job state ───────────────────────────────────────────────────────────────

export type JobStatus = "idle" | "working" | "done" | "error";

/** Tracks one async job with progress, errors, outputs and safe cancellation on unmount. */
export function useJob() {
  const [status, setStatus] = useState<JobStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [outputs, setOutputs] = useState<OutputFile[]>([]);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const report = useCallback((pct: number, s?: string) => {
    if (!alive.current) return;
    setProgress(pct);
    if (s) setStage(s);
  }, []);

  const run = useCallback(
    async (fn: (report: (pct: number, stage?: string) => void) => Promise<OutputFile[]>, fallbackError?: string) => {
      setStatus("working");
      setError(null);
      setProgress(1);
      setStage("Starting…");
      setOutputs([]);
      try {
        const out = await fn(report);
        if (!alive.current) return;
        setOutputs(out);
        setProgress(100);
        setStatus("done");
      } catch (e) {
        console.warn("[BloomPDF]", e);
        if (!alive.current) return;
        setError(friendlyError(e, fallbackError));
        setStatus("error");
      }
    },
    [report]
  );

  const reset = useCallback(() => {
    setStatus("idle");
    setProgress(0);
    setStage(undefined);
    setError(null);
    setOutputs([]);
  }, []);

  return { status, progress, stage, error, outputs, run, reset, setError, setStatus };
}

// ─── PDF preview ─────────────────────────────────────────────────────────────

/** Lets people leave pages of the chosen PDF out before a tool works on it. */
export function usePageRemoval(file: File | null) {
  const [total, setTotal] = useState(0);
  /** Page numbers in the chosen file, in the order they were removed. */
  const [removed, setRemoved] = useState<number[]>([]);
  const cache = useRef<{ file: File; removed: number[]; made: Promise<File> } | null>(null);

  /** The chosen file without the removed pages. */
  const keptFile = useCallback((): Promise<File> => {
    if (!file) return Promise.reject(new Error("Choose a PDF first."));
    if (!removed.length) return Promise.resolve(file);
    if (cache.current?.file !== file || cache.current.removed !== removed) {
      const made = removePagesFromPDF(file, removed.map((n) => n - 1)).then((bytes) => new File([bytes as BlobPart], file.name, { type: "application/pdf" }));
      cache.current = { file, removed, made };
    }
    return cache.current.made;
  }, [file, removed]);

  return {
    /** Pages that are left. */
    count: total ? total - removed.length : 0,
    /** Their places in the chosen file, from 0. Undefined when nothing was removed. */
    kept: removed.length ? Array.from({ length: total }, (_, i) => i).filter((i) => !removed.includes(i + 1)) : undefined,
    removed,
    setTotal,
    remove: (n: number) => setRemoved((r) => (r.includes(n) || r.length + 1 >= total ? r : [...r, n])),
    undo: () => setRemoved((r) => r.slice(0, -1)),
    reset: () => {
      setTotal(0);
      setRemoved([]);
    },
    keptFile,
  };
}

/** Says how many pages were removed, with a way back. */
export function RemovedPages({ pages, disabled, onUndo }: { pages: ReturnType<typeof usePageRemoval>; disabled?: boolean; onUndo?: () => void }) {
  const n = pages.removed.length;
  return (
    <div aria-live="polite" className={n ? undefined : "sr-only"}>
      {n > 0 && (
        <div className="flex items-center justify-between gap-3 text-[15px]">
          <span>
            {n} page{n > 1 ? "s" : ""} removed. Your own file isn&apos;t changed.
          </span>
          {!disabled && (
            <button type="button" onClick={onUndo ?? pages.undo} className="flex h-10 flex-shrink-0 items-center gap-1.5 rounded-lg px-3 font-semibold text-primary hover:bg-muted">
              <Undo2 className="h-4 w-4" aria-hidden /> Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Renders page thumbnails of a PDF progressively. */
export function PdfThumbs({
  source,
  max = 40,
  scale = 0.45,
  onCount,
  selected,
  onToggle,
  removed,
  onRemove,
  className,
}: {
  source: Blob | null;
  max?: number;
  scale?: number;
  onCount?: (n: number) => void;
  /** Chosen pages, counted without the removed ones. */
  selected?: Set<number>;
  onToggle?: (page: number) => void;
  /** Pages of the file to leave out of the preview. */
  removed?: number[];
  /** Adds a delete button to each page. Gets its number in the file, and its place among the pages left. */
  onRemove?: (page: number, place: number) => void;
  className?: string;
}) {
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const countRef = useRef(onCount);
  countRef.current = onCount;

  useEffect(() => {
    let cancelled = false;
    setThumbs([]);
    setTotal(0);
    setFailed(false);
    if (!source) return;
    (async () => {
      try {
        const pdf = await openPdf(source);
        if (cancelled) return;
        setTotal(pdf.numPages);
        countRef.current?.(pdf.numPages);
        const n = Math.min(pdf.numPages, max);
        for (let i = 1; i <= n; i++) {
          const page = await pdf.getPage(i);
          const vp = page.getViewport({ scale });
          const c = document.createElement("canvas");
          c.width = Math.ceil(vp.width);
          c.height = Math.ceil(vp.height);
          const ctx = c.getContext("2d")!;
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, c.width, c.height);
          await page.render({ canvasContext: ctx, viewport: vp, canvas: c } as never).promise;
          const url = c.toDataURL("image/jpeg", 0.8);
          c.width = c.height = 0;
          if (cancelled) return;
          setThumbs((t) => [...t, url]);
        }
        pdf.loadingTask.destroy();
      } catch (e) {
        console.warn("Preview failed", e);
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [source, max, scale]);

  if (!source) return null;
  if (failed) return <p className="text-[15px] text-muted-foreground text-center py-10">Preview isn&apos;t available for this file.</p>;

  const shown = Array.from({ length: Math.min(total || 1, max) }, (_, i) => i + 1).filter((n) => !removed?.includes(n));
  const canRemove = !!onRemove && total - (removed?.length ?? 0) > 1;

  return (
    <div ref={grid} className={cn("grid gap-4 grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(160px,1fr))]", className)}>
      {shown.map((n, i) => {
        const src = thumbs[n - 1];
        const place = i + 1;
        const isSel = selected?.has(place);
        return (
          <div key={n} className="group relative">
            <button
              type="button"
              disabled={!onToggle}
              onClick={() => onToggle?.(place)}
              className={cn("flex w-full flex-col items-center gap-1.5 disabled:cursor-default", onToggle && "cursor-pointer")}
            >
              <div
                className={cn(
                  "w-full aspect-[3/4] rounded-lg bg-white border overflow-hidden flex items-center justify-center transition",
                  isSel ? "border-primary ring-2 ring-primary/40" : "border-border"
                )}
              >
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt={`Page ${place}`} className="w-full h-full object-contain" />
                ) : (
                  <Loader2 className="w-5 h-5 text-muted-foreground animate-spin" />
                )}
              </div>
              <span className={cn("text-[14px] font-semibold", isSel ? "text-primary" : "text-muted-foreground")}>{place}</span>
            </button>
            {canRemove && (
              <button
                type="button"
                data-remove-page
                aria-label={`Delete page ${place}`}
                title="Delete page"
                onClick={(e) => {
                  onRemove(n, place);
                  // From the keyboard, go on to the page that takes this one's place.
                  if (e.detail === 0) {
                    requestAnimationFrame(() => {
                      const left = grid.current?.querySelectorAll<HTMLElement>("[data-remove-page]");
                      left?.[Math.min(i, left.length - 1)]?.focus();
                    });
                  }
                }}
                className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-foreground transition-opacity hover:border-primary hover:bg-accent hover:text-primary focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100"
              >
                <Trash2 className="h-[18px] w-[18px]" aria-hidden />
              </button>
            )}
          </div>
        );
      })}
      {total > max && (
        <div className="flex items-center justify-center text-[15px] text-muted-foreground aspect-[3/4] rounded-lg border border-dashed border-border">
          +{total - max} more
        </div>
      )}
    </div>
  );
}

/** Centered wrapper for the main area of a workspace. */
export function Stage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("w-full flex-1 p-4 sm:p-8 flex flex-col", className)}>{children}</div>;
}

/** Main-area message shown after a file is picked but before the result exists. */
export function ReadyCard({ from, to = "PDF", title, note, working }: { from: string; to?: string; title: string; note?: ReactNode; working?: boolean }) {
  return (
    <div className="m-auto flex max-w-md flex-col items-center gap-2 px-4 py-10 text-center" aria-live="polite">
      <div className="mb-3 flex items-center gap-4" aria-hidden>
        <PageBadge label={from} />
        {working ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : <ArrowRight className="h-6 w-6 text-muted-foreground" />}
        <PageBadge label={to} filled />
      </div>
      <p className="break-all text-[18px] font-semibold">{title}</p>
      {note && <p className="text-[16px] text-muted-foreground">{note}</p>}
    </div>
  );
}

function PageBadge({ label, filled }: { label: string; filled?: boolean }) {
  return (
    <span className={cn("flex h-24 w-[72px] items-end justify-center rounded-md border-2 pb-3 text-[15px] font-bold", filled ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card")}>
      {label}
    </span>
  );
}
