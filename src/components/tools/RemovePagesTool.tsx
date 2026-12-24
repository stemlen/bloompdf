"use client";
import { StartButton } from "./kit";

import { useState, useCallback, useRef, useEffect } from "react";
import {
  X,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  FileText,
  Trash2,
  CheckSquare,
  Square,
  Upload,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";
import { validatePDFFile, downloadFile } from "@/lib/splitPdf";
import { loadPdfForRendering, renderPageToDataURL } from "@/lib/pdfRender";
import { removePagesFromPDF } from "@/lib/removePages";

// ─── Types ─────────────────────────────────────────────────────────────────

type ToolState =
  | "idle"
  | "loading_thumbnails"
  | "ready"
  | "processing"
  | "done"
  | "error";

interface PageThumbnail {
  index: number;
  dataUrl: string;
  selectedForRemoval: boolean;
}

interface PDFInfo {
  file: File;
  name: string;
  size: number;
  totalPages: number;
}

interface DoneSnapshot {
  removedCount: number;
  remainingCount: number;
  outputBytes: number;
}

// ─── Component ─────────────────────────────────────────────────────────────

export function RemovePagesTool() {
  const [pdfInfo, setPdfInfo] = useState<PDFInfo | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [toolState, setToolState] = useState<ToolState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [thumbnails, setThumbnails] = useState<PageThumbnail[]>([]);
  const [thumbnailsProgress, setThumbnailsProgress] = useState(0);

  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [doneSnapshot, setDoneSnapshot] = useState<DoneSnapshot | null>(null);

  const [zoom, setZoom] = useState(100);

  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      abortRef.current = true;
    };
  }, []);

  // ─── Derived values ──────────────────────────────────────────────────────

  const selectedCount = thumbnails.filter((t) => t.selectedForRemoval).length;
  const loadedCount = thumbnails.length;
  const totalPages = pdfInfo?.totalPages ?? 0;
  const isAllSelected = totalPages > 0 && selectedCount === totalPages;
  const isNoneSelected = selectedCount === 0;

  const canProcess =
    toolState === "ready" && selectedCount > 0 && !isAllSelected;

  // ─── File handling & Thumbnail generation ────────────────────────────────

  const handleFiles = async (raw: FileList | File[]) => {
    const file = raw[0];
    if (!file) return;

    const validationError = validatePDFFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      setToolState("error");
      return;
    }

    setPdfInfo(null);
    setThumbnails([]);
    setErrorMessage(null);
    setResultBytes(null);
    setDoneSnapshot(null);
    setToolState("loading_thumbnails");
    setThumbnailsProgress(0);
    abortRef.current = false;

    try {
      const pdfDoc = await loadPdfForRendering(file);
      const total = pdfDoc.numPages;

      setPdfInfo({ file, name: file.name, size: file.size, totalPages: total });

      for (let i = 1; i <= total; i++) {
        if (abortRef.current) break;

        try {
          const dataUrl = await renderPageToDataURL(pdfDoc, i, 0.35);
          setThumbnails((prev) => [
            ...prev,
            { index: i - 1, dataUrl, selectedForRemoval: false },
          ]);
          setThumbnailsProgress(Math.round((i / total) * 100));
        } catch (renderErr) {
          console.warn(`Page ${i} thumbnail failed:`, renderErr);
          const fallbackCanvas = document.createElement("canvas");
          fallbackCanvas.width = 80;
          fallbackCanvas.height = 110;
          const ctx = fallbackCanvas.getContext("2d");
          if (ctx) {
            ctx.fillStyle = "#F3F3F2";
            ctx.fillRect(0, 0, 80, 110);
          }
          setThumbnails((prev) => [
            ...prev,
            {
              index: i - 1,
              dataUrl: fallbackCanvas.toDataURL(),
              selectedForRemoval: false,
            },
          ]);
          setThumbnailsProgress(Math.round((i / total) * 100));
        }

        await new Promise<void>((resolve) => setTimeout(resolve, 8));
      }

      if (!abortRef.current) {
        setToolState("ready");
      }
    } catch (err) {
      console.error("PDF load error:", err);
      const msg =
        err instanceof Error ? err.message : "Unknown error loading PDF.";
      if (
        msg.toLowerCase().includes("password") ||
        msg.toLowerCase().includes("encrypt")
      ) {
        setErrorMessage(
          "This PDF is password-protected. Please unlock it before uploading."
        );
      } else {
        setErrorMessage(
          "Could not load the PDF. The file may be corrupted or in an unsupported format."
        );
      }
      setToolState("error");
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files.length > 0) handleFiles(e.dataTransfer.files);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node))
      setIsDragOver(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) handleFiles(e.target.files);
    e.target.value = "";
  };

  // ─── Page selection ──────────────────────────────────────────────────────

  const togglePageSelection = (index: number) => {
    if (toolState !== "ready") return;
    setThumbnails((prev) =>
      prev.map((t) =>
        t.index === index ? { ...t, selectedForRemoval: !t.selectedForRemoval } : t
      )
    );
  };

  const selectAll = () => {
    if (toolState !== "ready") return;
    setThumbnails((prev) =>
      prev.map((t) => ({ ...t, selectedForRemoval: true }))
    );
  };

  const deselectAll = () => {
    if (toolState !== "ready") return;
    setThumbnails((prev) =>
      prev.map((t) => ({ ...t, selectedForRemoval: false }))
    );
  };

  const handleRemoveFile = () => {
    abortRef.current = true;
    setPdfInfo(null);
    setThumbnails([]);
    setToolState("idle");
    setErrorMessage(null);
    setResultBytes(null);
    setDoneSnapshot(null);
  };

  const handleReset = () => handleRemoveFile();

  const handleDismissError = () => {
    setErrorMessage(null);
    if (pdfInfo && thumbnails.length > 0) {
      setToolState("ready");
    } else if (pdfInfo) {
      setToolState("loading_thumbnails");
    } else {
      setToolState("idle");
    }
  };

  // ─── Processing ──────────────────────────────────────────────────────────

  const handleRemovePages = async () => {
    if (!pdfInfo || !canProcess) return;

    const indicesToRemove = thumbnails
      .filter((t) => t.selectedForRemoval)
      .map((t) => t.index);

    setToolState("processing");
    setErrorMessage(null);
    setResultBytes(null);
    setDoneSnapshot(null);

    try {
      const bytes = await removePagesFromPDF(pdfInfo.file, indicesToRemove);

      const snapshot: DoneSnapshot = {
        removedCount: indicesToRemove.length,
        remainingCount: pdfInfo.totalPages - indicesToRemove.length,
        outputBytes: bytes.byteLength,
      };

      setResultBytes(bytes);
      setDoneSnapshot(snapshot);
      setToolState("done");
    } catch (err) {
      console.error("Remove pages error:", err);
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while removing pages."
      );
      setToolState("error");
    }
  };

  const handleDownload = () => {
    if (!resultBytes || !pdfInfo) return;
    const baseName = pdfInfo.name.replace(/\.pdf$/i, "");
    downloadFile(resultBytes, `${baseName}_pages_removed.pdf`);
  };

  // ─── Render helpers ──────────────────────────────────────────────────────

  const isLoadingWithPartialThumbnails =
    toolState === "loading_thumbnails" && thumbnails.length > 0;

  const showThumbnailGrid =
    toolState === "ready" ||
    toolState === "processing" ||
    toolState === "done" ||
    isLoadingWithPartialThumbnails;

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="ws" data-empty={!pdfInfo}>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleInputChange}
        className="hidden"
        aria-hidden
      />

      {/* ── Left Panel: Sidebar ────────────────────────────────────────────── */}
      <div className="ws-panel">

        <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col">
          {pdfInfo && (
            <div className="p-5 flex flex-col gap-6">
              {/* File Info */}
              <div className="flex items-center justify-between p-3 bg-muted border border-border rounded-lg ">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileText className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-foreground truncate">{pdfInfo.name}</p>
                    <p className="text-[14px] text-muted-foreground flex items-center gap-1.5">
                      {formatFileSize(pdfInfo.size)} 
                      <span className="text-muted-foreground/50">•</span> 
                      {pdfInfo.totalPages} pages
                    </p>
                  </div>
                </div>
                <button aria-label="Remove file"
                  onClick={handleRemoveFile}
                  disabled={toolState === "processing"}
                  className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors disabled:opacity-50 flex-shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Selection Controls */}
              {toolState !== "done" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15px] font-semibold text-foreground">Selection</h3>
                    <span className="text-[15px] font-medium text-muted-foreground">
                      <span className={cn("font-semibold", selectedCount > 0 ? "text-primary" : "")}>{selectedCount}</span> / {totalPages}
                    </span>
                  </div>
                  
                  <p className="text-[16px]">Click the pages you want to take out.</p>
                  
                  <div className="flex bg-muted rounded-lg p-1 border border-border">
                    <button
                      onClick={selectAll}
                      disabled={toolState !== "ready"}
                      className="flex-1 flex items-center justify-center gap-2 text-[14px] font-semibold py-2 rounded-lg transition-all hover:bg-card hover:text-foreground hover:border-border/50 text-muted-foreground disabled:opacity-50"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      Select all
                    </button>
                    <button
                      onClick={deselectAll}
                      disabled={toolState !== "ready"}
                      className="flex-1 flex items-center justify-center gap-2 text-[14px] font-semibold py-2 rounded-lg transition-all hover:bg-card hover:text-foreground hover:border-border/50 text-muted-foreground disabled:opacity-50"
                    >
                      <Square className="w-3.5 h-3.5" />
                      Clear
                    </button>
                  </div>

                  {isAllSelected && toolState === "ready" && (
                    <div className="flex items-start gap-2 p-3 bg-accent text-primary rounded-lg border border-primary/20 text-[14px] font-semibold mt-2">
                      <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                      You can&apos;t remove every page. Leave at least one.
                    </div>
                  )}
                </div>
              )}

              {/* Loading Status */}
              {toolState === "loading_thumbnails" && (
                <div className="pt-4 border-t border-border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[15px] font-semibold text-foreground flex items-center gap-2">
                      <Loader2 className="w-3 h-3 animate-spin text-primary" />
                      Generating Previews
                    </span>
                    <span className="text-[15px] font-medium text-muted-foreground tabular-nums">{thumbnailsProgress}%</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary rounded-full transition-all duration-300"
                      style={{ width: `${thumbnailsProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Done Status */}
              {toolState === "done" && doneSnapshot && (
                <div className="pt-4 border-t border-border space-y-3">
                  <h3 className="text-[15px] font-semibold text-foreground">What you&apos;ll get</h3>
                  <div className="bg-muted border border-border rounded-lg p-4 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[14px] text-muted-foreground font-medium mb-1">Removed</p>
                      <p className="text-[20px] font-semibold text-primary tabular-nums leading-none">
                        {doneSnapshot.removedCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[14px] text-muted-foreground font-medium mb-1">Remaining</p>
                      <p className="text-[20px] font-semibold text-success tabular-nums leading-none">
                        {doneSnapshot.remainingCount}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Right Panel: Canvas & Action Bar ───────────────────────────────── */}
      <div 
         className="ws-main"
         onDrop={handleDrop}
         onDragOver={handleDragOver}
         onDragLeave={handleDragLeave}
      >
        {isDragOver && (
          <div className="absolute inset-0 z-50 bg-accent border-4 border-dashed border-primary m-4 rounded-2xl flex items-center justify-center pointer-events-none">
            <div className="bg-card px-6 py-4 rounded-lg flex flex-col items-center border border-primary/30">
              <Upload className="w-8 h-8 text-primary mb-2 " />
              <p className="text-[17px] font-semibold text-foreground">Drop PDF here</p>
            </div>
          </div>
        )}

        {/* Canvas Area */}
        <div className="ws-canvas custom-scrollbar p-6 md:p-10">
           
           {!pdfInfo ? (
              <div className="absolute inset-0 flex items-center justify-center">
                 <StartButton onClick={() => inputRef.current?.click()} title="Choose a PDF to remove pages from" />
              </div>
           ) : toolState === "done" && doneSnapshot ? (
             <div className="max-w-xl mx-auto py-10 space-y-6">
                <div className="bg-card p-8 rounded-2xl border border-border text-center">
                   <div className="w-16 h-16 rounded-full bg-success-soft flex items-center justify-center mx-auto mb-4">
                     <CheckCircle2 className="w-8 h-8 text-success" />
                   </div>
                   <h2 className="text-[24px] font-semibold text-foreground mb-2">The pages are gone</h2>
                   <p className="text-muted-foreground text-[16px] mb-6">Your new PDF is ready to download.</p>
                   
                   <button
                     onClick={handleDownload}
                     className="h-12 px-8 bg-primary hover:bg-primary-hover text-white rounded-lg font-semibold text-[17px] transition-all mx-auto flex items-center gap-2"
                   >
                     <Download className="w-5 h-5" />
                     Download PDF ({formatFileSize(doneSnapshot.outputBytes)})
                   </button>
                </div>
             </div>
           ) : (
             <div 
               className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4 sm:gap-6"
               style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top left", transition: "transform 0.2s ease" }}
             >
                {thumbnails.map((thumb) => {
                  const isSelected = thumb.selectedForRemoval;
                  const isInteractive = toolState === "ready";

                  return (
                    <div
                      key={thumb.index}
                      role={isInteractive ? "checkbox" : "img"}
                      aria-checked={isInteractive ? isSelected : undefined}
                      tabIndex={isInteractive ? 0 : -1}
                      onClick={() => isInteractive && togglePageSelection(thumb.index)}
                      className={cn(
                        "relative flex flex-col group transition-all duration-200 rounded-lg overflow-hidden",
                        isInteractive && "cursor-pointer"
                      )}
                    >
                      <div className={cn(
                        "relative aspect-[1/1.4] bg-card rounded-lg  overflow-hidden transition-all border-2",
                        isSelected 
                          ? "border-primary ring-2 ring-primary/20 " 
                          : "border-border hover:border-primary/50 "
                      )}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumb.dataUrl}
                          alt={`Page ${thumb.index + 1}`}
                          draggable={false}
                          className={cn(
                            "w-full h-full object-cover transition-all duration-200",
                            isSelected ? "opacity-30 grayscale" : "opacity-100"
                          )}
                        />

                        {isSelected && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center animate-scale-in">
                              <Trash2 className="w-5 h-5 text-white" />
                            </div>
                          </div>
                        )}

                        {!isSelected && isInteractive && (
                          <div className="absolute inset-0 bg-accent [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity" />
                        )}
                      </div>

                      <div className="py-2 text-center">
                        <span
                          className={cn(
                            "text-[15px] font-semibold px-2 py-0.5 rounded-full transition-colors",
                            isSelected
                              ? "bg-accent text-primary"
                              : "bg-muted text-muted-foreground group-hover:bg-border group-hover:text-foreground"
                          )}
                        >
                          Page {thumb.index + 1}
                        </span>
                      </div>
                    </div>
                  );
                })}

                {/* Skeletons */}
                {toolState === "loading_thumbnails" &&
                  loadedCount < totalPages &&
                  Array.from({
                    length: Math.min(totalPages - loadedCount, 6),
                  }).map((_, i) => (
                    <div
                      key={`skel-${i}`}
                      className="flex flex-col gap-2 rounded-lg"
                    >
                      <div className="relative aspect-[1/1.4] bg-border rounded-lg overflow-hidden animate-pulse" />
                      <div className="py-2 flex justify-center">
                        <div className="w-12 h-5 bg-border rounded-full animate-pulse" />
                      </div>
                    </div>
                  ))}
             </div>
           )}
        </div>

        {/* Sticky Action Bar */}
        <div className="ws-bar">
          
          {errorMessage && toolState === "error" && (
            <div className="absolute -top-16 right-6 flex items-center gap-3 p-3 bg-accent rounded-lg border border-primary/20 animate-slide-up max-w-sm">
              <AlertCircle className="w-5 h-5 text-primary flex-shrink-0" />
              <p className="text-[15px] font-semibold text-foreground leading-tight">
                {errorMessage}
              </p>
              <button aria-label="Close message" onClick={handleDismissError} className="p-1 hover:bg-primary/20 rounded-lg text-primary">
                 <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Left Controls (Zoom) */}
          <div className="flex items-center gap-3">
             {pdfInfo && toolState !== "done" && (
               <div className="hidden sm:flex items-center bg-muted border border-border rounded-lg p-1">
                  <button aria-label="Zoom out" 
                    onClick={() => setZoom(Math.max(50, zoom - 10))}
                    className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card rounded-md transition-all"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="text-[15px] font-semibold text-foreground w-12 text-center tabular-nums">{zoom}%</span>
                  <button aria-label="Zoom in" 
                    onClick={() => setZoom(Math.min(200, zoom + 10))}
                    className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-card rounded-md transition-all"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
               </div>
             )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3 w-full sm:w-auto">
            {toolState === "done" ? (
              <button
                onClick={handleReset}
                className="h-11 px-5 bg-card border border-border hover:bg-muted text-foreground rounded-lg font-semibold text-[16px] transition-colors flex items-center gap-2 w-full sm:w-auto justify-center"
              >
                <RefreshCw className="w-4 h-4" />
                Start over
              </button>
            ) : (
              <button
                onClick={handleRemovePages}
                disabled={!canProcess}
                className={cn(
                  "flex-1 sm:flex-none h-11 px-8 rounded-lg font-semibold text-[16px] flex items-center justify-center gap-2 transition-all w-full sm:w-auto",
                  toolState === "processing"
                    ? "bg-primary/80 text-white cursor-wait"
                    : !canProcess
                    ? "bg-muted text-muted-foreground cursor-not-allowed border border-border"
                    : "bg-primary hover:bg-primary-hover text-white  "
                )}
              >
                {toolState === "processing" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Removing...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Remove {selectedCount > 0 ? selectedCount : ""} {selectedCount === 1 ? "Page" : "Pages"}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
