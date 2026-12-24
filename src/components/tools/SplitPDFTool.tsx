"use client";
import { StartButton } from "./kit";

import { useState, useCallback, useRef, useMemo } from "react";
import {
  X, Download, Loader2, CheckCircle2, AlertCircle, RefreshCw,
  FileText, Scissors, FileOutput, Layers, Upload, ZoomIn, ZoomOut
} from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";
import {
  validatePDFFile, parseCustomRanges, parseSpecificPages,
  generateFixedRanges, splitPDF, downloadFile, type SplitRange, type GeneratedFile
} from "@/lib/splitPdf";
import { loadPdfForRendering, renderPageToDataURL } from "@/lib/pdfRender";

type SplitMode = "custom" | "specific" | "fixed";
type SplitState = "idle" | "splitting" | "done" | "error";

interface PDFInfo {
  file: File;
  name: string;
  size: number;
  totalPages: number;
}

interface Thumbnail {
  index: number;
  dataUrl: string;
}

export function SplitPDFTool() {
  const [pdfInfo, setPdfInfo] = useState<PDFInfo | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [parsingPdf, setParsingPdf] = useState(false);
  const [thumbnails, setThumbnails] = useState<Thumbnail[]>([]);
  
  const [mode, setMode] = useState<SplitMode>("custom");
  const [customInput, setCustomInput] = useState("");
  const [specificInput, setSpecificInput] = useState("");
  const [fixedInput, setFixedInput] = useState("2");
  
  const [splitState, setSplitState] = useState<SplitState>("idle");
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [results, setResults] = useState<GeneratedFile[]>([]);
  
  const [zoom, setZoom] = useState(100);

  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef(false);

  // ─── File handling ────────────────────────────────────────────────────────

  const handleFiles = async (raw: FileList | File[]) => {
    const file = raw[0];
    if (!file) return;

    const err = validatePDFFile(file);
    if (err) {
      setErrorMessage(err);
      setSplitState("error");
      return;
    }

    setParsingPdf(true);
    setErrorMessage(null);
    setThumbnails([]);
    abortRef.current = false;

    try {
      const pdfDoc = await loadPdfForRendering(file);
      const totalPages = pdfDoc.numPages;
      setPdfInfo({ file, name: file.name, size: file.size, totalPages });
      setSplitState("idle");
      
      // Set sensible defaults based on page count
      setCustomInput(`1-${Math.min(5, totalPages)}`);
      setSpecificInput("1, 3");

      // Render actual PDF page previews
      for (let i = 1; i <= totalPages; i++) {
        if (abortRef.current) break;
        try {
          const dataUrl = await renderPageToDataURL(pdfDoc, i, 0.4);
          setThumbnails((prev) => [...prev, { index: i - 1, dataUrl }]);
        } catch (renderErr) {
          console.warn(`Page ${i} thumbnail render error:`, renderErr);
        }
        await new Promise<void>((resolve) => setTimeout(resolve, 8));
      }
    } catch {
      setErrorMessage("Could not read PDF. It might be corrupted or password protected.");
      setSplitState("error");
    } finally {
      setParsingPdf(false);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  }, []);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(true); };
  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsDragOver(false);
  };
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) handleFiles(e.target.files);
    e.target.value = "";
  };

  const handleRemoveFile = () => {
    abortRef.current = true;
    setPdfInfo(null);
    setThumbnails([]);
    setSplitState("idle");
    setErrorMessage(null);
    setResults([]);
  };

  // ─── Mode and Validation ──────────────────────────────────────────────────

  const parsedResult: SplitRange[] | string = useMemo(() => {
    if (!pdfInfo) return [];
    if (mode === "custom") return parseCustomRanges(customInput, pdfInfo.totalPages);
    if (mode === "specific") return parseSpecificPages(specificInput, pdfInfo.totalPages);
    if (mode === "fixed") return generateFixedRanges(parseInt(fixedInput, 10) || 0, pdfInfo.totalPages);
    return [];
  }, [mode, customInput, specificInput, fixedInput, pdfInfo]);

  const rangesToGenerate = Array.isArray(parsedResult) ? parsedResult : [];
  const validationError = typeof parsedResult === "string" ? parsedResult : null;
  const canSplit = rangesToGenerate.length > 0 && splitState !== "splitting" && splitState !== "done";

  // Helper to check if a page is included in any generated range
  const isPageSelected = (pageNum: number) => {
    if (!Array.isArray(parsedResult)) return false;
    return parsedResult.some(r => pageNum >= r.start && pageNum <= r.end);
  };

  const handlePageClick = (pageNum: number) => {
    if (mode !== "specific") return;
    
    // Toggle page in specificInput
    let pages = specificInput.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
    if (pages.includes(pageNum)) {
      pages = pages.filter(p => p !== pageNum);
    } else {
      pages.push(pageNum);
      pages.sort((a, b) => a - b);
    }
    setSpecificInput(pages.join(', '));
  };

  // ─── Processing ───────────────────────────────────────────────────────────

  const handleSplit = async () => {
    if (!pdfInfo || !canSplit) return;
    
    setSplitState("splitting");
    setProgress(0);
    setErrorMessage(null);
    setResults([]);
    
    try {
      const generated = await splitPDF(pdfInfo.file, rangesToGenerate, setProgress);
      setResults(generated);
      setSplitState("done");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "An unexpected error occurred during splitting.");
      setSplitState("error");
    }
  };

  const handleDownloadAll = () => {
    results.forEach((res, index) => {
      setTimeout(() => downloadFile(res.bytes, res.name), index * 300);
    });
  };

  const handleReset = () => {
    setSplitState("idle");
    setProgress(0);
    setErrorMessage(null);
    setResults([]);
  };

  const handleDismissError = () => {
    setSplitState("idle");
    setErrorMessage(null);
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="ws" data-empty={!pdfInfo}>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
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
                  disabled={splitState === "splitting"}
                  className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors disabled:opacity-50 flex-shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Mode Selection */}
              <div className="space-y-3">
                <h3 className="text-[15px] font-semibold text-foreground">How should it be split?</h3>
                
                <div className="flex bg-muted rounded-lg p-1 border border-border">
                  <button
                    onClick={() => setMode("custom")}
                    className={cn(
                      "flex-1 text-[14px] font-semibold py-1.5 rounded-lg transition-all",
                      mode === "custom" ? "bg-card text-foreground  border border-border/50" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    By range
                  </button>
                  <button
                    onClick={() => setMode("specific")}
                    className={cn(
                      "flex-1 text-[14px] font-semibold py-1.5 rounded-lg transition-all",
                      mode === "specific" ? "bg-card text-foreground  border border-border/50" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Specific
                  </button>
                  <button
                    onClick={() => setMode("fixed")}
                    className={cn(
                      "flex-1 text-[14px] font-semibold py-1.5 rounded-lg transition-all",
                      mode === "fixed" ? "bg-card text-foreground  border border-border/50" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Fixed
                  </button>
                </div>

                {/* Input for Custom */}
                {mode === "custom" && (
                  <div className="space-y-2 animate-fade-in">
                    <label className="text-[15px] font-medium text-muted-foreground">
                      Pages for each new file, such as 1-5, 8-10
                    </label>
                    <input aria-label="Pages for each new file, such as 1-5, 8-10"
                      type="text"
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      disabled={splitState === "splitting"}
                      className="w-full h-11 px-3 border border-input rounded-lg text-[15px] focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </div>
                )}

                {/* Input for Specific */}
                {mode === "specific" && (
                  <div className="space-y-2 animate-fade-in">
                    <label className="text-[15px] font-medium text-muted-foreground">
                      Click pages, or type their numbers
                    </label>
                    <input aria-label="Click pages, or type their numbers"
                      type="text"
                      value={specificInput}
                      onChange={(e) => setSpecificInput(e.target.value)}
                      disabled={splitState === "splitting"}
                      className="w-full h-11 px-3 border border-input rounded-lg text-[15px] focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </div>
                )}

                {/* Input for Fixed */}
                {mode === "fixed" && (
                  <div className="space-y-2 animate-fade-in">
                    <label className="text-[15px] font-medium text-muted-foreground">
                      Pages in each new file
                    </label>
                    <input aria-label="Pages in each new file"
                      type="number"
                      min="1"
                      value={fixedInput}
                      onChange={(e) => setFixedInput(e.target.value)}
                      disabled={splitState === "splitting"}
                      className="w-full h-11 px-3 border border-input rounded-lg text-[15px] focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                  </div>
                )}
              </div>

              {/* Output Preview */}
              <div className="pt-4 border-t border-border flex-1 flex flex-col min-h-[150px]">
                <h3 className="text-[15px] font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-muted-foreground" />
                  New files ({rangesToGenerate.length})
                </h3>
                
                <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-2">
                  {validationError ? (
                    <div className="p-3 bg-accent text-primary text-[15px] font-medium rounded-lg border border-primary/20">
                      {validationError}
                    </div>
                  ) : rangesToGenerate.length > 0 ? (
                    rangesToGenerate.map((r, i) => (
                      <div key={i} className="flex items-center justify-between p-2.5 bg-card border border-border rounded-lg ">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-6 h-6 bg-muted rounded flex items-center justify-center flex-shrink-0">
                            <FileOutput className="w-3 h-3 text-muted-foreground" />
                          </div>
                          <span className="text-[15px] font-semibold text-foreground truncate">
                            File {i + 1}
                          </span>
                        </div>
                        <span className="text-[13px] text-muted-foreground font-semibold bg-muted px-2 py-0.5 rounded-full flex-shrink-0 border border-border/50">
                          {r.start === r.end ? `Page ${r.start}` : `p. ${r.start}-${r.end}`}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-[15px] text-muted-foreground text-center mt-6 font-medium">No pages chosen yet</p>
                  )}
                </div>
              </div>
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
                 <StartButton onClick={() => inputRef.current?.click()} title="Choose a PDF to split" />
              </div>
           ) : splitState === "done" ? (
             <div className="max-w-3xl mx-auto py-10 space-y-6">
                <div className="bg-card p-8 rounded-2xl border border-border text-center">
                   <div className="w-16 h-16 rounded-full bg-success-soft flex items-center justify-center mx-auto mb-4">
                     <CheckCircle2 className="w-8 h-8 text-success" />
                   </div>
                   <h2 className="text-[24px] font-semibold text-foreground mb-2">Your PDF is split</h2>
                   <p className="text-muted-foreground text-[16px] mb-6">{results.length} {results.length === 1 ? "file is" : "files are"} ready.</p>
                   
                   {results.length > 1 && (
                     <button
                       onClick={handleDownloadAll}
                       className="h-11 px-6 bg-primary hover:bg-primary-hover text-white rounded-lg font-semibold text-[16px] transition-all mx-auto flex items-center gap-2"
                     >
                       <Download className="w-4 h-4" />
                       Download all
                     </button>
                   )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.map((res, i) => (
                    <div key={i} className="bg-card p-4 rounded-lg border border-border flex items-center justify-between">
                       <div className="flex items-center gap-3 min-w-0">
                         <div className="w-10 h-10 bg-accent rounded-lg flex items-center justify-center flex-shrink-0">
                           <FileOutput className="w-5 h-5 text-primary" />
                         </div>
                         <div className="min-w-0">
                           <p className="text-[15px] font-semibold text-foreground truncate">{res.name}</p>
                           <p className="text-[14px] text-muted-foreground font-medium">{formatFileSize(res.bytes.byteLength)}</p>
                         </div>
                       </div>
                       <button aria-label="Download this file"
                         onClick={() => downloadFile(res.bytes, res.name)}
                         className="w-8 h-8 rounded-lg bg-muted hover:bg-primary-hover hover:text-white text-muted-foreground flex items-center justify-center transition-colors flex-shrink-0 ml-2"
                       >
                         <Download className="w-4 h-4" />
                       </button>
                    </div>
                  ))}
                </div>
             </div>
           ) : (
             <div 
               className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4 sm:gap-6"
               style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top left", transition: "transform 0.2s ease" }}
             >
                {Array.from({ length: pdfInfo.totalPages }).map((_, i) => {
                  const pageNum = i + 1;
                  const isSelected = isPageSelected(pageNum);
                  const thumb = thumbnails.find((t) => t.index === i);
                  
                  // Visual cut marker for Fixed mode
                  let showCutMarker = false;
                  if (mode === "fixed" && !validationError) {
                    const N = parseInt(fixedInput, 10);
                    if (N > 0 && pageNum % N === 0 && pageNum < pdfInfo.totalPages) {
                      showCutMarker = true;
                    }
                  }

                  return (
                    <div key={pageNum} className="relative flex flex-col gap-2 items-center">
                      <button
                        onClick={() => handlePageClick(pageNum)}
                        disabled={mode !== "specific"}
                        className={cn(
                          "w-full aspect-[1/1.414] rounded-lg  border p-2 flex flex-col relative overflow-hidden transition-all text-left bg-card group",
                          isSelected
                            ? "border-primary  ring-2 ring-primary"
                            : "border-border opacity-70 hover:opacity-100",
                          mode === "specific" && "cursor-pointer hover:border-primary/50 ",
                          mode !== "specific" && "cursor-default"
                        )}
                      >
                         <div className="flex-1 w-full h-full relative overflow-hidden rounded-lg bg-muted/50 flex items-center justify-center border border-border/30">
                            {thumb?.dataUrl ? (
                              <img
                                src={thumb.dataUrl}
                                alt={`Page ${pageNum}`}
                                className="w-full h-full object-contain pointer-events-none select-none rounded"
                              />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center p-3 animate-pulse">
                                <div className="w-12 h-1.5 bg-muted rounded mb-2" />
                                <div className="w-16 h-1 bg-muted rounded mb-1" />
                                <div className="w-10 h-1 bg-muted rounded" />
                              </div>
                            )}
                         </div>

                         {isSelected && mode === "specific" && (
                           <div className="absolute top-2 right-2 w-5 h-5 bg-primary text-white rounded-full flex items-center justify-center ">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                           </div>
                         )}
                      </button>

                      <span className={cn(
                        "text-[15px] font-semibold px-2.5 py-0.5 rounded-full transition-colors",
                        isSelected ? "bg-primary text-white" : "text-muted-foreground"
                      )}>
                        Page {pageNum}
                      </span>

                      {/* Visual Split Marker for fixed mode */}
                      {showCutMarker && (
                        <div className="absolute -right-3 top-1/2 -translate-y-1/2 translate-x-1/2 z-10 hidden sm:flex flex-col items-center gap-1">
                          <Scissors className="w-4 h-4 text-primary" />
                          <div className="w-[1px] h-12 border-l-2 border-dashed border-primary/50" />
                        </div>
                      )}
                    </div>
                  );
                })}
             </div>
           )}
        </div>

        {/* Sticky Action Bar */}
        <div className="ws-bar">
          
          {errorMessage && splitState === "error" && (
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
             {pdfInfo && splitState !== "done" && (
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
            {splitState === "done" ? (
              <button
                onClick={handleReset}
                className="h-11 px-5 bg-card border border-border hover:bg-muted text-foreground rounded-lg font-semibold text-[16px] transition-colors flex items-center gap-2 w-full sm:w-auto justify-center"
              >
                <RefreshCw className="w-4 h-4" />
                Start over
              </button>
            ) : (
              <button
                onClick={handleSplit}
                disabled={!canSplit}
                className={cn(
                  "flex-1 sm:flex-none h-11 px-8 rounded-lg font-semibold text-[16px] flex items-center justify-center gap-2 transition-all w-full sm:w-auto",
                  splitState === "splitting"
                    ? "bg-primary/80 text-white cursor-wait"
                    : !canSplit
                    ? "bg-muted text-muted-foreground cursor-not-allowed border border-border"
                    : "bg-primary hover:bg-primary-hover text-white  "
                )}
              >
                {splitState === "splitting" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Splitting ({progress}%)...
                  </>
                ) : (
                  <>
                    <Scissors className="w-4 h-4" />
                    Split PDF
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
