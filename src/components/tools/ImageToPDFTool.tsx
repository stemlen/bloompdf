"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import {
  Upload, X, Download, Loader2,
  CheckCircle2, AlertCircle, RefreshCw, Image as ImageIcon,
  LayoutTemplate, Maximize2, ArrowLeft, ArrowRight, Plus,
} from "lucide-react";
import { StartButton } from "./kit";
import { cn, formatFileSize } from "@/lib/utils";
import {
  imagesToPDF,
  downloadPDF,
  validateImageFile,
  createPreviewURL,
  ACCEPTED_EXTENSIONS,
  MAX_IMAGE_COUNT,
  type PageOrientation,
  type PageMarginSize,
  type FitMode,
  type ImageToPDFOptions,
} from "@/lib/imageToPdf";

// ─── Types ─────────────────────────────────────────────────────────────────

interface ImageFile {
  id: string;
  file: File;
  name: string;
  size: number;
  previewUrl: string;
}

type ConvertState = "idle" | "converting" | "done" | "error";

// ─── Helpers ───────────────────────────────────────────────────────────────

function makeImageFile(file: File): ImageFile {
  return {
    id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
    file,
    name: file.name,
    size: file.size,
    previewUrl: createPreviewURL(file),
  };
}

// ─── Option controls ───────────────────────────────────────────────────────

const FIT_MODES: { value: FitMode; label: string; sub: string }[] = [
  { value: "fit", label: "Whole picture", sub: "Maintains margins & centers image" },
  { value: "fill", label: "Fill the page", sub: "Fills page preserving aspect ratio" },
  { value: "original", label: "Actual size", sub: "1:1 size without scaling up" },
];

const ORIENTATIONS: { value: PageOrientation; label: string; sub: string }[] = [
  { value: "auto", label: "Automatic", sub: "A4 Portrait/Landscape per image" },
  { value: "portrait", label: "Upright (A4)", sub: "595 × 842 pt" },
  { value: "landscape", label: "Sideways (A4)", sub: "842 × 595 pt" },
];

const MARGINS: { value: PageMarginSize; label: string }[] = [
  { value: "none", label: "No margin" },
  { value: "small", label: "Small (5 mm)" },
  { value: "medium", label: "Medium (10 mm)" },
  { value: "large", label: "Large (20 mm)" },
];

// ─── Main component ────────────────────────────────────────────────────────

export function ImageToPDFTool() {
  const [images, setImages] = useState<ImageFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [convertState, setConvertState] = useState<ConvertState>("idle");
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [orientation, setOrientation] = useState<PageOrientation>("auto");
  const [margin, setMargin] = useState<PageMarginSize>("medium");
  const [fitMode, setFitMode] = useState<FitMode>("fit");

  // Drag-to-reorder
  const dragIndexRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Revoke preview URLs on unmount
  useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── File handling ────────────────────────────────────────────────────────

  const addFiles = useCallback((raw: FileList | File[]) => {
    const arr = Array.from(raw);
    const errors: string[] = [];
    const valid: ImageFile[] = [];

    for (const f of arr) {
      const err = validateImageFile(f);
      if (err) { errors.push(err); continue; }
      valid.push(makeImageFile(f));
    }

    setImages((prev) => {
      const combined = [...prev, ...valid].slice(0, MAX_IMAGE_COUNT);
      return combined;
    });

    if (errors.length > 0) {
      setErrorMessage(errors.join("\n"));
      setConvertState("error");
    }

    // Reset result if new images added after a successful run
    setResultBytes(null);
    if (convertState === "done") setConvertState("idle");
  }, [convertState]);

  const removeImage = (id: string) => {
    setImages((prev) => {
      const removed = prev.find((i) => i.id === id);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
    if (convertState === "error") { setErrorMessage(null); setConvertState("idle"); }
  };

  // ── Drop zone ─────────────────────────────────────────────────────────────

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(true); };
  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsDragOver(false);
  };
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) addFiles(e.target.files);
    e.target.value = "";
  };

  // ── Drag-to-reorder ───────────────────────────────────────────────────────

  const handleItemDragStart = (index: number) => { dragIndexRef.current = index; };
  const handleItemDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    const from = dragIndexRef.current;
    if (from === null || from === index) return;
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(index, 0, moved);
      return next;
    });
    dragIndexRef.current = index;
  };
  const moveImage = (from: number, to: number) => {
    setImages((prev) => {
      const next = [...prev];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  };
  const handleItemDrop = (e: React.DragEvent) => { e.preventDefault(); dragIndexRef.current = null; };

  // ── Conversion ────────────────────────────────────────────────────────────

  const handleConvert = async () => {
    if (!images.length || convertState === "converting") return;
    setConvertState("converting");
    setProgress(0);
    setErrorMessage(null);
    setResultBytes(null);

    const options: ImageToPDFOptions = { orientation, margin, fitMode };

    try {
      const bytes = await imagesToPDF(
        images.map((i) => i.file),
        options,
        setProgress
      );
      setResultBytes(bytes);
      setConvertState("done");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "An unexpected error occurred.");
      setConvertState("error");
    }
  };

  const handleDownload = () => {
    if (!resultBytes) return;
    downloadPDF(resultBytes, "images.pdf");
  };

  const handleReset = () => {
    images.forEach((i) => URL.revokeObjectURL(i.previewUrl));
    setImages([]);
    setConvertState("idle");
    setProgress(0);
    setErrorMessage(null);
    setResultBytes(null);
  };

  const handleDismissError = () => {
    setConvertState("idle");
    setErrorMessage(null);
  };

  // ── Derived ───────────────────────────────────────────────────────────────

  const hasImages = images.length > 0;
  const canAdd = images.length < MAX_IMAGE_COUNT;
  const canConvert = hasImages && convertState !== "converting";

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="ws" data-empty={!hasImages}>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS.join(",")}
        multiple
        onChange={handleInputChange}
        className="hidden"
        aria-hidden
      />

      {/* ── Left Panel (Preview Area) ───────────────────────────────────────── */}
      <div
        className="ws-canvas custom-scrollbar flex flex-col"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        {/* Full-area Drop Overlay */}
        {isDragOver && (
          <div className="absolute inset-0 z-50 bg-accent border-4 border-dashed border-primary m-4 rounded-2xl flex items-center justify-center pointer-events-none">
            <div className="bg-card px-6 py-4 rounded-lg flex flex-col items-center border border-primary/30">
              <Upload className="w-8 h-8 text-primary mb-2 " />
              <p className="text-[17px] font-semibold text-foreground">Drop images here</p>
            </div>
          </div>
        )}

        <div className="flex flex-1 flex-col p-5 sm:p-8">
          {!hasImages && (
            <div className="m-auto w-full max-w-2xl">
              <StartButton className="m-0" onClick={() => inputRef.current?.click()} title="Choose your photos or pictures" button="Choose pictures" accept={ACCEPTED_EXTENSIONS} note={`Up to ${MAX_IMAGE_COUNT} at a time. Each one becomes a page.`} />
            </div>
          )}

          {/* Image thumbnail grid */}
          {hasImages && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold text-foreground">
                  {images.length} {images.length === 1 ? "image" : "images"}
                  <span className="text-muted-foreground font-normal"> · drag to change the order, or use the arrows</span>
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-4">
                {images.map((img, index) => (
                  <div
                    key={img.id}
                    draggable
                    onDragStart={() => handleItemDragStart(index)}
                    onDragOver={(e) => handleItemDragOver(e, index)}
                    onDrop={handleItemDrop}
                    className="relative group bg-card border border-border rounded-lg overflow-hidden cursor-grab active:cursor-grabbing select-none hover:border-primary transition-all animate-slide-up aspect-square"
                  >
                    <img
                      src={img.previewUrl}
                      alt={img.name}
                      className="w-full h-full object-cover pointer-events-none"
                      draggable={false}
                    />

                    <div className="absolute inset-0 bg-black/0  transition-all" />

                    <div className="absolute top-0 left-0 right-0 flex items-center justify-between p-2">
                      <div className="w-6 h-6 bg-black/60 rounded-md flex items-center justify-center">
                        <span className="text-[14px] font-semibold text-white tabular-nums">{index + 1}</span>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); removeImage(img.id); }}
                        className="w-9 h-9 bg-black/65 hover:bg-primary-hover rounded-md flex items-center justify-center [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 transition-all"
                        aria-label={`Remove ${img.name}`}
                      >
                        <X className="w-3.5 h-3.5 text-white" />
                      </button>
                    </div>

                    <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-black/65 p-1 text-white">
                      <button type="button" disabled={index === 0} onClick={() => moveImage(index, index - 1)} aria-label={`Move ${img.name} earlier`} className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md hover:bg-white/20 disabled:opacity-30">
                        <ArrowLeft className="h-5 w-5" />
                      </button>
                      <p className="min-w-0 flex-1 truncate text-center text-[14px]" title={img.name}>{img.name}</p>
                      <button type="button" disabled={index === images.length - 1} onClick={() => moveImage(index, index + 1)} aria-label={`Move ${img.name} later`} className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md hover:bg-white/20 disabled:opacity-30">
                        <ArrowRight className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
                {canAdd && (
                  <button type="button" onClick={() => inputRef.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-input text-[16px] font-semibold hover:border-primary hover:bg-accent">
                    <Plus className="h-6 w-6" aria-hidden /> Add more
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Right Panel (Settings & Action Bar) ────────────────────────────── */}
      <div className="ws-panel">
        <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">
          {hasImages && (
            <>
              {/* How should they fit? */}
              <div className="space-y-3">
                <label className="text-[15px] font-semibold text-foreground flex items-center gap-1.5">
                  <Maximize2 className="w-4 h-4 text-muted-foreground" />
                  How should they fit?
                </label>
                <div className="flex flex-col gap-2">
                  {FIT_MODES.map((fm) => (
                    <button
                      key={fm.value}
                      onClick={() => setFitMode(fm.value)}
                      disabled={convertState === "converting"}
                      className={cn(
                        "w-full px-4 py-3 rounded-lg border text-left transition-all flex items-center justify-between",
                        fitMode === fm.value
                          ? "border-primary bg-accent"
                          : "border-border bg-card hover:border-muted-foreground/50",
                        convertState === "converting" && "opacity-60 cursor-not-allowed"
                      )}
                    >
                      <div>
                        <p className={cn("text-[15px] font-semibold", fitMode === fm.value ? "text-primary" : "text-foreground")}>
                          {fm.label}
                        </p>
                        <p className="text-[15px] text-muted-foreground mt-0.5">{fm.sub}</p>
                      </div>
                      <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center", fitMode === fm.value ? "border-primary" : "border-border")}>
                        {fitMode === fm.value && <div className="w-2 h-2 bg-primary rounded-full" />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Page orientation */}
              <div className="space-y-3 pt-2">
                <label className="text-[15px] font-semibold text-foreground flex items-center gap-1.5">
                  <LayoutTemplate className="w-4 h-4 text-muted-foreground" />
                  Which way round?
                </label>
                <div className="flex flex-col gap-2">
                  {ORIENTATIONS.map((o) => (
                    <button
                      key={o.value}
                      onClick={() => setOrientation(o.value)}
                      disabled={convertState === "converting"}
                      className={cn(
                        "w-full px-4 py-3 rounded-lg border text-left transition-all flex items-center justify-between",
                        orientation === o.value
                          ? "border-primary bg-accent"
                          : "border-border bg-card hover:border-muted-foreground/50",
                        convertState === "converting" && "opacity-60 cursor-not-allowed"
                      )}
                    >
                      <div>
                        <p className={cn("text-[15px] font-semibold", orientation === o.value ? "text-primary" : "text-foreground")}>
                          {o.label}
                        </p>
                        <p className="text-[15px] text-muted-foreground mt-0.5">{o.sub}</p>
                      </div>
                      <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center", orientation === o.value ? "border-primary" : "border-border")}>
                        {orientation === o.value && <div className="w-2 h-2 bg-primary rounded-full" />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Margin */}
              <div className="space-y-3 pt-2">
                <label className="text-[15px] font-semibold text-foreground">Border</label>
                <div className="grid grid-cols-2 gap-2">
                  {MARGINS.map((m) => (
                    <button
                      key={m.value}
                      onClick={() => setMargin(m.value)}
                      disabled={convertState === "converting"}
                      className={cn(
                        "px-3 py-2.5 rounded-lg border text-[15px] font-semibold transition-all",
                        margin === m.value
                          ? "border-primary bg-accent text-primary"
                          : "border-border bg-card text-muted-foreground hover:border-muted-foreground/50 hover:text-foreground",
                        convertState === "converting" && "opacity-60 cursor-not-allowed"
                      )}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Action bar / Sticky Footer */}
        <div className="p-5 border-t border-border bg-muted/50 flex-shrink-0 space-y-4">
          {/* Error state */}
          {convertState === "error" && errorMessage && (
            <div className="flex items-start gap-3 p-3 bg-accent rounded-lg border border-primary/20 animate-slide-up">
              <AlertCircle className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-semibold text-foreground">Error</p>
                {errorMessage.split("\\n").map((line, i) => (
                  <p key={i} className="text-[15px] text-primary mt-0.5">{line}</p>
                ))}
              </div>
              <button aria-label="Close message" onClick={handleDismissError} className="flex-shrink-0 text-primary hover:bg-primary/20 p-1 rounded-md transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Progress */}
          {convertState === "converting" && (
            <div className="space-y-1.5 animate-fade-in">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-medium text-muted-foreground">
                  Converting {images.length} {images.length === 1 ? "image" : "images"}…
                </span>
                <span className="text-[15px] font-semibold text-foreground tabular-nums">{progress}%</span>
              </div>
              <div className="h-1.5 bg-border rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Success */}
          {convertState === "done" && (
            <div className="flex items-center gap-3 p-3 bg-success-soft rounded-lg border border-success/20 animate-slide-up">
              <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
              <div className="flex-1">
                <p className="text-[15px] font-semibold text-foreground">Your PDF is ready</p>
                <p className="text-[14px] text-muted-foreground font-medium mt-0.5">
                  {resultBytes ? formatFileSize(resultBytes.byteLength) : ""}
                </p>
              </div>
            </div>
          )}

          {/* Buttons */}
          <div className="flex flex-col gap-2">
            {convertState === "done" ? (
              <>
                <button
                  id="img-to-pdf-download-btn"
                  onClick={handleDownload}
                  className="w-full h-12 bg-primary hover:bg-primary-hover text-white rounded-lg font-semibold text-[16px] flex items-center justify-center gap-2 transition-all "
                >
                  <Download className="w-5 h-5" />
                  Download PDF
                </button>
                <button
                  id="img-to-pdf-reset-btn"
                  onClick={handleReset}
                  className="w-full h-11 bg-card hover:bg-muted border border-border text-foreground rounded-lg font-semibold text-[15px] transition-colors flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4 text-muted-foreground" />
                  Start over
                </button>
              </>
            ) : (
              <button
                id="img-to-pdf-convert-btn"
                onClick={handleConvert}
                disabled={!canConvert}
                className={cn(
                  "w-full h-12 rounded-lg font-semibold text-[17px] flex items-center justify-center gap-2 transition-all",
                  convertState === "converting"
                    ? "bg-primary/80 text-white cursor-wait"
                    : !canConvert
                      ? "bg-muted text-muted-foreground cursor-not-allowed border border-border"
                      : "bg-primary hover:bg-primary-hover text-white  "
                )}
              >
                {convertState === "converting" ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Converting…</>
                ) : (
                  <><ImageIcon className="w-5 h-5" /> Convert to PDF</>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
