"use client";

/**
 * kit.tsx — shared building blocks for BloomPDF tool workspaces.
 * Every piece uses theme tokens so tools look right in light and dark mode.
 */

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Download, Info, Loader2, RotateCcw, TriangleAlert, X } from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";
import { MAX_FILE_BYTES, downloadBlob, friendlyError, matchesAccept } from "@/lib/fileUtils";
import { openPdf } from "@/lib/pdfjs";
import { ConvertDoodle, UploadDoodle } from "@/components/art/Illustrations";
import { CloudOff, Heart, Lightning } from "@/components/art/Doodles";
import { useCurrentTool } from "./ToolContext";

// ─── Layout ──────────────────────────────────────────────────────────────────

export function Workspace({ main, panel, className }: { main: ReactNode; panel: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col md:flex-row w-full flex-1 md:h-full min-h-0 bg-muted/40 relative", className)}>
      <div className="md:flex-1 min-h-[300px] md:min-h-0 md:overflow-y-auto custom-scrollbar bg-dots relative flex flex-col">{main}</div>
      {panel}
    </div>
  );
}

export function Panel({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <aside className="w-full md:w-[340px] lg:w-[370px] flex-shrink-0 bg-card border-t md:border-t-0 md:border-l border-border flex flex-col md:min-h-0 md:h-full">
      <div className="px-5 py-4 border-b border-border">
        <h2 className="text-[14px] font-bold text-foreground">{title}</h2>
        {subtitle && <p className="text-[12px] text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      <div className="md:flex-1 md:overflow-y-auto custom-scrollbar p-5 space-y-6">{children}</div>
      {footer && <div className="sticky bottom-0 z-10 p-4 border-t border-border bg-card/95 backdrop-blur md:static md:bg-muted/30">{footer}</div>}
    </aside>
  );
}

export function Section({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-2.5">
      <div>
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</h3>
        {hint && <p className="text-[12px] text-muted-foreground/80 mt-0.5 leading-snug">{hint}</p>}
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

  const types = accept.map((a) => a.replace(".", "").toUpperCase()).join(" · ");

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
      className={cn(
        "group relative flex flex-col items-center justify-center text-center cursor-pointer rounded-3xl transition-all",
        "border-2 border-dashed bg-card/80 backdrop-blur-sm",
        compact ? "p-6 gap-2" : "p-8 sm:p-12 gap-3 min-h-[320px]",
        over ? "border-primary bg-primary/5 scale-[1.01]" : "border-border hover:border-primary/60 hover:bg-card"
      )}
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
      {!compact && <UploadDoodle active={over} className="w-40 h-32 sm:w-48 sm:h-36 text-primary" />}
      <div>
        <p className={cn("font-bold text-foreground", compact ? "text-[14px]" : "text-[19px] sm:text-[21px]")}>
          {title ?? (multiple ? "Drop your files here" : "Drop your file here")}
        </p>
        <p className="text-[13px] text-muted-foreground mt-1">{hint ?? "or click to browse from your device"}</p>
      </div>
      <span className="inline-flex items-center gap-2 mt-1 h-10 px-5 rounded-full bg-primary text-primary-foreground text-[13px] font-semibold shadow-sm group-hover:shadow-md transition-shadow">
        Choose {multiple ? "files" : "file"}
      </span>
      <p className="text-[11px] text-muted-foreground/80 font-medium tracking-wide">{types} · stays on your device</p>
    </label>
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
    <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-muted/40">
      {thumb ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumb} alt="" className="w-10 h-12 object-cover rounded-md border border-border bg-white flex-shrink-0" />
      ) : (
        <div className="w-10 h-12 rounded-md bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold flex-shrink-0">
          {name.split(".").pop()?.toUpperCase().slice(0, 4)}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-foreground truncate" title={name}>
          {name}
        </p>
        <p className="text-[11px] text-muted-foreground">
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
              "rounded-xl border px-3 py-2 text-left transition-all",
              active ? "border-primary bg-primary/10 ring-1 ring-primary/30" : "border-border bg-card hover:border-primary/40"
            )}
          >
            <span className={cn("block text-[12.5px] font-semibold", active ? "text-primary" : "text-foreground")}>{o.label}</span>
            {o.hint && <span className="block text-[11px] text-muted-foreground leading-snug mt-0.5">{o.hint}</span>}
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
        <span className="block text-[13px] font-semibold text-foreground">{label}</span>
        {description && <span className="block text-[11.5px] text-muted-foreground leading-snug mt-0.5">{description}</span>}
      </span>
      <span
        className={cn(
          "relative mt-0.5 inline-flex h-5 w-9 flex-shrink-0 rounded-full transition-colors",
          checked ? "bg-primary" : "bg-border"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform",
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
      <div className="flex justify-between text-[12.5px]">
        <span className="font-semibold text-foreground">{label}</span>
        <span className="font-mono text-primary font-semibold">{format(value)}</span>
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
  "w-full h-10 px-3 rounded-xl border border-border bg-card text-[13px] text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition";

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
      className={cn(
        "w-full h-12 rounded-xl font-bold text-[14px] flex items-center justify-center gap-2 transition-all",
        "bg-primary text-primary-foreground shadow-[0_6px_20px_-6px_rgba(232,96,122,0.6)] hover:brightness-105 active:scale-[0.99]",
        "disabled:opacity-50 disabled:shadow-none disabled:cursor-not-allowed"
      )}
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
    info: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20",
    error: "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/25",
    warn: "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25",
    success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  }[tone];
  const Icon = { info: Info, error: AlertCircle, warn: TriangleAlert, success: CheckCircle2 }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} data-testid={tone === "error" ? "error-notice" : undefined} className={cn("flex gap-2.5 items-start rounded-xl border px-3.5 py-3 text-[12.5px] leading-snug", styles)}>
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
      <div className="flex justify-between text-[12px] font-semibold">
        <span className="text-foreground truncate pr-2">{stage ?? "Working…"}</span>
        <span className="text-primary tabular-nums">{Math.round(pct)}%</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-bloom-400 to-primary transition-[width] duration-300"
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
        <div className="w-10 h-10 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
          <CheckCircle2 className="w-5 h-5" />
        </div>
        <div>
          <p className="text-[15px] font-bold text-foreground">{title}</p>
          {description && <p className="text-[12.5px] text-muted-foreground mt-0.5 leading-snug">{description}</p>}
        </div>
      </div>
      {stats && stats.length > 0 && (
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0,1fr))` }}>
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl border border-border bg-muted/40 px-3 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{s.label}</p>
              <p className={cn("text-[16px] font-bold tabular-nums", s.accent ? "text-primary" : "text-foreground")}>{s.value}</p>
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
          className="w-full h-12 rounded-xl font-bold text-[14px] flex items-center justify-center gap-2 bg-primary text-primary-foreground shadow-[0_6px_20px_-6px_rgba(232,96,122,0.6)] hover:brightness-105 active:scale-[0.99] transition"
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
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-border text-[12.5px] hover:border-primary/50 hover:bg-primary/5 transition"
            >
              <span className="truncate text-foreground">{o.name}</span>
              <span className="flex items-center gap-1 text-muted-foreground flex-shrink-0">
                {formatFileSize(o.blob.size)} <Download className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={onReset}
        className="w-full h-10 rounded-xl text-[13px] font-semibold text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center gap-2 transition"
      >
        <RotateCcw className="w-4 h-4" /> {resetLabel}
      </button>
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

/** Renders page thumbnails of a PDF progressively. */
export function PdfThumbs({
  source,
  max = 40,
  scale = 0.45,
  onCount,
  selected,
  onToggle,
  className,
}: {
  source: Blob | null;
  max?: number;
  scale?: number;
  onCount?: (n: number) => void;
  selected?: Set<number>;
  onToggle?: (page: number) => void;
  className?: string;
}) {
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState(false);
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
  if (failed) return <p className="text-[13px] text-muted-foreground text-center py-10">Preview isn&apos;t available for this file.</p>;

  return (
    <div className={cn("grid gap-4 grid-cols-[repeat(auto-fill,minmax(120px,1fr))]", className)}>
      {Array.from({ length: Math.min(total || 1, max) }).map((_, i) => {
        const src = thumbs[i];
        const isSel = selected?.has(i + 1);
        return (
          <button
            type="button"
            key={i}
            disabled={!onToggle}
            onClick={() => onToggle?.(i + 1)}
            className={cn(
              "group relative flex flex-col items-center gap-1.5 disabled:cursor-default",
              onToggle && "cursor-pointer"
            )}
          >
            <div
              className={cn(
                "w-full aspect-[3/4] rounded-lg bg-white border shadow-sm overflow-hidden flex items-center justify-center transition",
                isSel ? "border-primary ring-2 ring-primary/40" : "border-border",
                onToggle && "group-hover:-translate-y-0.5 group-hover:shadow-md"
              )}
            >
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt={`Page ${i + 1}`} className="w-full h-full object-contain" />
              ) : (
                <Loader2 className="w-5 h-5 text-muted-foreground animate-spin" />
              )}
            </div>
            <span className={cn("text-[11px] font-semibold", isSel ? "text-primary" : "text-muted-foreground")}>{i + 1}</span>
          </button>
        );
      })}
      {total > max && (
        <div className="flex items-center justify-center text-[12px] text-muted-foreground aspect-[3/4] rounded-lg border border-dashed border-border">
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

/** Main-area card shown after a file is picked but before the output exists. */
export function ReadyCard({ from, to = "PDF", title, note, working }: { from: string; to?: string; title: string; note?: ReactNode; working?: boolean }) {
  return (
    <div className="m-auto flex flex-col items-center text-center gap-3 max-w-md py-10">
      <ConvertDoodle from={from} to={to} working={working} className="w-64 h-44 text-primary" />
      <p className="text-[16px] font-bold text-foreground break-all">{title}</p>
      {note && <p className="text-[13px] text-muted-foreground leading-relaxed">{note}</p>}
    </div>
  );
}

/** What a tool does + privacy reassurance, shown in the panel before a file is picked. */
export function PanelIntro({ hint }: { hint: string }) {
  const tool = useCurrentTool();
  return (
    <div className="space-y-5">
      <p className="text-[13px] font-semibold text-foreground">{hint}</p>
      {tool && <p className="text-[13px] leading-relaxed text-muted-foreground">{tool.longDescription}</p>}
      <ul className="space-y-3 pt-1">
        {[
          { Icon: CloudOff, t: "Never uploaded", d: "Processed by your browser, on your device." },
          { Icon: Lightning, t: "Instant", d: "No queues or waiting for a server." },
          { Icon: Heart, t: "Free, no sign-up", d: "No limits, watermarks or accounts." },
        ].map(({ Icon, t, d }) => (
          <li key={t} className="flex gap-3">
            <span className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
              <Icon size={18} />
            </span>
            <span>
              <span className="block text-[12.5px] font-semibold text-foreground">{t}</span>
              <span className="block text-[11.5px] text-muted-foreground">{d}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
