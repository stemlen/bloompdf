"use client";
import { StartButton } from "./kit";

import { useState, useRef, useEffect } from "react";
import {
  X, Upload, Download, Loader2, CheckCircle2, AlertCircle, RefreshCw,
  Hash, LayoutGrid, FileDigit, ChevronLeft, ChevronRight, CheckSquare,
  FileText
} from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";
import { validatePDFFile } from "@/lib/splitPdf";
import { loadPdfForRendering, renderPageToDataURL } from "@/lib/pdfRender";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

// ─── Types ────────────────────────────────────────────────────────────────────

type ToolState = "idle" | "loading" | "ready" | "processing" | "done" | "error";
type PageMode = "single" | "facing";
type Position = "tl" | "tc" | "tr" | "ml" | "mc" | "mr" | "bl" | "bc" | "br";
type Margin = "none" | "recommended" | "small" | "medium";

interface PDFInfo {
  file: File;
  name: string;
  size: number;
  totalPages: number;
}

interface PageThumb {
  index: number;
  dataUrl: string;
}

// ─── Component ──────────────────────────────────────────────────────────────

const POSITION_NAMES: Record<Position, string> = {
  tl: "Top left", tc: "Top centre", tr: "Top right",
  ml: "Middle left", mc: "Centre", mr: "Middle right",
  bl: "Bottom left", bc: "Bottom centre", br: "Bottom right",
};

/** Preview pictures are drawn at this many pixels per PDF point. */
const PREVIEW_SCALE = 1.2;

export function AddPageNumbersTool() {
  // State
  const [pdfInfo, setPdfInfo] = useState<PDFInfo | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [toolState, setToolState] = useState<ToolState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Thumbnails
  const [thumbnails, setThumbnails] = useState<PageThumb[]>([]);
  const [currentPreviewSlide, setCurrentPreviewSlide] = useState(0);
  const [pdfBytes, setPdfBytes] = useState<ArrayBuffer | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Settings
  const [pageMode, setPageMode] = useState<PageMode>("single");
  const [firstPageIsCover, setFirstPageIsCover] = useState(true);
  const [position, setPosition] = useState<Position>("bc");
  const [margin, setMargin] = useState<Margin>("recommended");
  
  const [firstNumber, setFirstNumber] = useState(1);
  const [fromPage, setFromPage] = useState(1);
  const [toPage, setToPage] = useState(1);
  
  const [textFormat, setTextFormat] = useState("{n}");
  const [fontSize, setFontSize] = useState(12);
  const [color, setColor] = useState("#000000");
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);

  const [resultBlobUrl, setResultBlobUrl] = useState<string | null>(null);
  
  useEffect(() => {
    return () => {
      if (resultBlobUrl) URL.revokeObjectURL(resultBlobUrl);
    };
  }, [resultBlobUrl]);

  // ── File Handling ────────────────────────────────────────────────────────

  const handleFiles = async (raw: FileList | File[]) => {
    const file = raw[0];
    if (!file) return;
    const err = validatePDFFile(file);
    if (err) { setErrorMessage(err); setToolState("error"); return; }

    setPdfInfo(null);
    setThumbnails([]);
    setErrorMessage(null);
    setToolState("loading");
    setCurrentPreviewSlide(0);

    try {
      const buffer = await file.arrayBuffer();
      setPdfBytes(buffer);

      const pdfDoc = await loadPdfForRendering(file);
      const total = pdfDoc.numPages;
      setPdfInfo({ file, name: file.name, size: file.size, totalPages: total });
      setFromPage(1);
      setToPage(total);

      const limit = Math.min(total, 50);
      const newThumbs: PageThumb[] = [];
      for (let i = 1; i <= limit; i++) {
        const dataUrl = await renderPageToDataURL(pdfDoc, i, PREVIEW_SCALE);
        newThumbs.push({ index: i - 1, dataUrl });
      }
      setThumbnails(newThumbs);
      setToolState("ready");
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : "Failed to load PDF");
      setToolState("error");
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragOver(false);
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  };
  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(true); };
  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsDragOver(false);
  };
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) handleFiles(e.target.files);
    e.target.value = "";
  };

  const handleReset = () => {
    setPdfInfo(null); setPdfBytes(null); setThumbnails([]);
    if (resultBlobUrl) { URL.revokeObjectURL(resultBlobUrl); setResultBlobUrl(null); }
    setToolState("idle"); setErrorMessage(null);
  };

  // ── Engine Helpers ───────────────────────────────────────────────────────

  const isLeftPage = (pageIndex0: number) => {
    if (pageMode === "single") return false;
    if (firstPageIsCover) return pageIndex0 % 2 !== 0;
    return pageIndex0 % 2 === 0;
  };

  const getEffectivePosition = (basePos: Position, isLeft: boolean): Position => {
    if (!isLeft) return basePos;
    if (basePos === "tl") return "tr";
    if (basePos === "tr") return "tl";
    if (basePos === "ml") return "mr";
    if (basePos === "mr") return "ml";
    if (basePos === "bl") return "br";
    if (basePos === "br") return "bl";
    return basePos;
  };

  const getPreviewText = (pageIndex0: number) => {
    const pageNum = pageIndex0 + 1;
    const startPage = Number(fromPage);
    const endPage = Number(toPage);
    
    if (pageNum < startPage || pageNum > endPage) return null;
    
    // The last number printed, so "2 of 10" ends at "10 of 10".
    const numberedTotal = Number(firstNumber) + endPage - startPage;
    const startPageIndex = startPage - 1;
    const currentPageIndex = pageIndex0;
    const n = Number(firstNumber) + (currentPageIndex - startPageIndex);
    
    return textFormat
      .replace(/\{n\}/g, String(n))
      .replace(/\{total\}/g, String(numberedTotal));
  };

  /** Size of the page on screen, in PDF points, so the preview matches the saved file. */
  const [pageSize, setPageSize] = useState({ w: 595, h: 842 });
  /** A length in points as a share of the preview's width. */
  const pt = (points: number) => `${(points / pageSize.w) * 100}cqw`;
  const marginPt = { none: 9, small: 18, medium: 36, recommended: 54 }[margin];

  const numberStyle = (pos: Position): React.CSSProperties => {
    const edge = pt(marginPt);
    const across = pos.endsWith("l") ? { left: edge } : pos.endsWith("r") ? { right: edge } : { left: "50%" };
    const down = pos.startsWith("t") ? { top: edge } : pos.startsWith("b") ? { bottom: edge } : { top: "50%" };
    return { ...across, ...down, transform: `translate(${pos.endsWith("c") ? "-50%" : "0"}, ${pos.startsWith("m") ? "-50%" : "0"})` };
  };

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16) / 255,
      g: parseInt(result[2], 16) / 255,
      b: parseInt(result[3], 16) / 255
    } : { r: 0, g: 0, b: 0 };
  };

  // ── Processing ───────────────────────────────────────────────────────────

  const handleProcess = async () => {
    if (!pdfBytes) return;
    
    if (fromPage < 1 || toPage < fromPage || toPage > (pdfInfo?.totalPages || 1)) {
      setErrorMessage("Invalid page range.");
      setToolState("error");
      return;
    }

    setToolState("processing");
    setErrorMessage(null);

    try {
      const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
      const pages = pdfDoc.getPages();
      const numPages = pages.length;

      let font;
      if (isBold && isItalic) font = await pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique);
      else if (isBold) font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      else if (isItalic) font = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
      else font = await pdfDoc.embedFont(StandardFonts.Helvetica);

      const colorRgb = hexToRgb(color);

      let marginPts = 36;
      switch (margin) {
        case "none": marginPts = 9; break;
        case "small": marginPts = 18; break;
        case "medium": marginPts = 36; break;
        case "recommended": marginPts = 54; break;
      }

      for (let i = 0; i < numPages; i++) {
        const pageNum = i + 1;
        if (pageNum < fromPage || pageNum > toPage) continue;

        const text = getPreviewText(i);
        if (!text) continue;

        const isLeft = isLeftPage(i);
        const effectivePos = getEffectivePosition(position, isLeft);
        const page = pages[i];
        
        const { width, height } = page.getSize();
        const textWidth = font.widthOfTextAtSize(text, fontSize);
        const textHeight = font.heightAtSize(fontSize);

        let x = 0; let y = 0;
        if (effectivePos.endsWith('l')) x = marginPts;
        else if (effectivePos.endsWith('c')) x = (width / 2) - (textWidth / 2);
        else if (effectivePos.endsWith('r')) x = width - marginPts - textWidth;

        if (effectivePos.startsWith('t')) y = height - marginPts - textHeight;
        else if (effectivePos.startsWith('m')) y = (height / 2) - (textHeight / 2);
        else if (effectivePos.startsWith('b')) y = marginPts;

        page.drawText(text, { x, y, size: fontSize, font, color: rgb(colorRgb.r, colorRgb.g, colorRgb.b) });
      }

      const finalBytes = await pdfDoc.save();
      const blob = new Blob([finalBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultBlobUrl(url);
      setToolState("done");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Processing failed.");
      setToolState("error");
    }
  };

  const handleDownload = () => {
    if (!resultBlobUrl || !pdfInfo) return;
    const a = document.createElement("a");
    a.href = resultBlobUrl;
    a.download = pdfInfo.name.replace(/\.pdf$/i, "_numbered.pdf");
    a.click();
  };

  const CheckboxItem = ({ checked, onChange, label, desc, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; desc?: string; disabled?: boolean }) => (
    <label className={cn("flex items-start gap-2.5 p-2 rounded-lg border transition-colors group", checked ? "bg-accent border-primary" : "bg-card border-border", disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:border-primary/50")}>
      <div className={cn("mt-0.5 w-4 h-4 rounded-[4px] border flex items-center justify-center flex-shrink-0 transition-colors", checked && !disabled ? "bg-primary border-primary" : "border-border bg-card")}>
        {checked && <CheckSquare className="w-3 h-3 text-white" />}
        <input type="checkbox" className="hidden" checked={checked} onChange={(e) => !disabled && onChange(e.target.checked)} />
      </div>
      <div>
        <div className={cn("text-[15px] font-semibold leading-tight", checked ? "text-primary" : "text-foreground")}>{label}</div>
        {desc && <div className="text-[14px] text-muted-foreground leading-tight mt-0.5">{desc}</div>}
      </div>
    </label>
  );

  const canProcess = pdfInfo && toolState !== "loading";

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="ws" data-empty={!pdfInfo}>
      <input ref={fileInputRef} type="file" accept=".pdf" onChange={handleInputChange} className="hidden" />

      {/* Left Panel */}
      <div className="ws-panel">

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {pdfInfo && (
            <div className="p-5 flex flex-col gap-6">
              
              {/* File Info */}
              <div className="flex items-center justify-between p-3 bg-muted border border-border rounded-lg ">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center flex-shrink-0">
                    <Hash className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-foreground truncate">{pdfInfo.name}</p>
                    <p className="text-[14px] text-muted-foreground flex items-center gap-1.5">
                      {formatFileSize(pdfInfo.size)} <span className="text-muted-foreground/50">•</span> {pdfInfo.totalPages} pages
                    </p>
                  </div>
                </div>
                <button aria-label="Remove file" onClick={handleReset} className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors disabled:opacity-50 flex-shrink-0">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Position */}
              <div className="space-y-3">
                 <label className="text-[15px] font-semibold text-foreground flex items-center gap-2">
                   <LayoutGrid className="w-3.5 h-3.5 text-muted-foreground" /> Position
                 </label>
                 <div className="w-[150px] aspect-[3/4] mx-auto border-2 border-border rounded-lg bg-card p-1.5 grid grid-cols-3 grid-rows-3 gap-1 ">
                    {(["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"] as Position[]).map(pos => (
                      <button key={pos} type="button" aria-label={POSITION_NAMES[pos]} aria-pressed={position === pos} onClick={() => setPosition(pos)} className={cn("w-full h-full rounded border flex items-center justify-center transition-all", position === pos ? "bg-primary border-primary " : "bg-muted border-border hover:bg-muted")}>
                        {position === pos && <div className="w-2 h-2 bg-card rounded-full " />}
                      </button>
                    ))}
                 </div>
              </div>

              {/* Printing */}
              <div className="space-y-3 border-t border-border pt-5">
                 <label className="text-[15px] font-semibold text-foreground">Printing</label>
                 <div className="flex gap-2">
                   <button onClick={() => setPageMode("single")} className={cn("flex-1 h-10 rounded-lg border text-[15px] font-semibold transition-all", pageMode === "single" ? "bg-primary text-white border-foreground" : "bg-card text-muted-foreground border-border")}>One side</button>
                   <button onClick={() => setPageMode("facing")} className={cn("flex-1 h-10 rounded-lg border text-[15px] font-semibold transition-all", pageMode === "facing" ? "bg-primary text-white border-foreground" : "bg-card text-muted-foreground border-border")}>Like a book</button>
                 </div>
                 {pageMode === "facing" && (
                   <CheckboxItem checked={firstPageIsCover} onChange={setFirstPageIsCover} label="The first page is a cover" desc="Swaps the left and right sides" />
                 )}
              </div>

              {/* Format & Style */}
              <div className="space-y-4 border-t border-border pt-5">
                 <div className="space-y-2">
                   <label className="text-[15px] font-semibold text-foreground">What to print</label>
                   <input aria-label="What to print" type="text" value={textFormat} onChange={e => setTextFormat(e.target.value)} className="w-full h-11 px-3 border border-input rounded-lg text-[15px] font-medium focus:outline-none focus:border-primary transition-colors" />
                   <p className="text-[14px] text-muted-foreground">Use <code className="bg-muted px-1.5 py-0.5 rounded text-primary font-semibold">{`{n}`}</code> for number, <code className="bg-muted px-1.5 py-0.5 rounded text-primary font-semibold">{`{total}`}</code> for total pages.</p>
                 </div>
                 
                 <div className="space-y-2">
                    <label className="text-[15px] font-semibold text-foreground">Style</label>
                    <div className="flex gap-2">
                       <button onClick={() => setIsBold(!isBold)} className={cn("flex-1 h-10 rounded-lg border text-[16px] font-serif font-semibold transition-all", isBold ? "bg-primary text-white border-primary" : "bg-card text-foreground border-border")}>B</button>
                       <button onClick={() => setIsItalic(!isItalic)} className={cn("flex-1 h-10 rounded-lg border text-[16px] font-serif italic transition-all", isItalic ? "bg-primary text-white border-primary" : "bg-card text-foreground border-border")}>I</button>
                       <div className="relative w-14 h-10 rounded-lg border border-border overflow-hidden flex-shrink-0">
                          <input aria-label="Colour" type="color" value={color} onChange={e => setColor(e.target.value)} className="absolute -inset-4 w-24 h-24 cursor-pointer" />
                       </div>
                    </div>
                 </div>
                 <div className="space-y-2 pt-1">
                   <div className="flex justify-between items-center"><label className="text-[15px] font-semibold text-foreground">Font Size</label><span className="text-[15px] text-muted-foreground">{fontSize}px</span></div>
                   <input aria-label="Size" type="range" min="8" max="72" value={fontSize} onChange={e => setFontSize(parseInt(e.target.value))} className="w-full accent-primary" />
                 </div>
              </div>

              {/* Range & Margins */}
              <div className="space-y-4 border-t border-border pt-5">
                 <div className="space-y-2">
                    <label className="text-[15px] font-semibold text-foreground">Numbering Settings</label>
                    <div className="flex items-center justify-between gap-3 bg-muted p-2.5 rounded-lg border border-border">
                       <span className="text-[15px] font-semibold text-muted-foreground px-1">Start counting at</span>
                       <input aria-label="Start counting at" type="number" min="1" value={firstNumber} onChange={e => setFirstNumber(parseInt(e.target.value) || 1)} className="w-20 h-11 px-2 border border-input rounded-lg text-[15px] font-semibold text-center focus:outline-none focus:border-primary" />
                    </div>
                 </div>
                 
                 <div className="space-y-2">
                    <label className="text-[15px] font-semibold text-foreground">Which pages?</label>
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className="text-[13px] font-semibold text-muted-foreground">From</label>
                        <input aria-label="From" type="number" min="1" max={pdfInfo?.totalPages || 1} value={fromPage} onChange={e => setFromPage(parseInt(e.target.value) || 1)} className="w-full h-11 px-3 border border-input rounded-lg text-[15px] font-semibold text-center focus:outline-none focus:border-primary" />
                      </div>
                      <div className="flex-1">
                        <label className="text-[13px] font-semibold text-muted-foreground">To</label>
                        <input aria-label="To" type="number" min="1" max={pdfInfo?.totalPages || 1} value={toPage} onChange={e => setToPage(parseInt(e.target.value) || 1)} className="w-full h-11 px-3 border border-input rounded-lg text-[15px] font-semibold text-center focus:outline-none focus:border-primary" />
                      </div>
                    </div>
                 </div>

                 <div className="space-y-2">
                    <label className="text-[15px] font-semibold text-foreground">Margin</label>
                    <select aria-label="Margin" value={margin} onChange={(e) => setMargin(e.target.value as Margin)} className="w-full h-11 px-3 border border-input rounded-lg text-[15px] font-medium focus:outline-none focus:border-primary bg-card transition-colors">
                      <option value="recommended">Recommended (0.75")</option>
                      <option value="medium">Medium (0.5")</option>
                      <option value="small">Small (0.25")</option>
                    </select>
                 </div>
              </div>

            </div>
          )}
        </div>
      </div>

      {/* Right Panel: Canvas & Action Bar */}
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

        <div className="ws-canvas custom-scrollbar p-4 md:p-8 flex flex-col">
          {!pdfInfo ? (
            <div className="flex-1 flex flex-col items-center justify-center">
              <StartButton onClick={() => fileInputRef.current?.click()} title="Choose a PDF to number" />
            </div>
          ) : toolState === "done" && resultBlobUrl ? (
            <div className="flex-1 flex flex-col items-center justify-center max-w-lg mx-auto w-full animate-slide-up">
              <div className="w-full bg-card rounded-2xl p-8 border border-border text-center">
                <div className="w-20 h-20 bg-success-soft rounded-full flex items-center justify-center mx-auto mb-6 border border-success/20">
                  <CheckCircle2 className="w-10 h-10 text-success" />
                </div>
                <h2 className="text-[24px] font-semibold text-foreground mb-2">Page numbers added</h2>
                <p className="text-[16px] text-muted-foreground mb-8">Successfully numbered {toPage - fromPage + 1} pages.</p>
                <button
                   onClick={handleDownload}
                   className="w-full h-12 bg-primary hover:bg-primary-hover text-white rounded-lg font-semibold text-[17px] flex items-center justify-center gap-2 transition-all "
                >
                   <Download className="w-5 h-5" /> Download PDF
                </button>
              </div>
            </div>
          ) : (
             <div className="flex-1 w-full bg-muted/40 rounded-2xl border border-border overflow-hidden flex flex-col">
                <div className="px-6 py-4 border-b border-border bg-card flex items-center justify-between sticky top-0 z-20">
                   <h3 className="text-[16px] font-semibold text-foreground flex items-center gap-2">
                      <FileText className="w-4 h-4 text-muted-foreground" /> Preview
                   </h3>
                   {thumbnails.length > 0 && (
                     <div className="flex items-center gap-4">
                        <button aria-label="Previous page" onClick={() => setCurrentPreviewSlide(Math.max(0, currentPreviewSlide - 1))} disabled={currentPreviewSlide === 0} className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted hover:bg-primary-hover hover:text-white transition-colors disabled:opacity-30 disabled:hover:bg-muted disabled:hover:text-inherit">
                           <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="text-[15px] font-semibold text-muted-foreground min-w-[50px] text-center">
                           {currentPreviewSlide + 1} / {pdfInfo.totalPages}
                        </span>
                        <button aria-label="Next page" onClick={() => setCurrentPreviewSlide(Math.min(thumbnails.length - 1, currentPreviewSlide + 1))} disabled={currentPreviewSlide === thumbnails.length - 1} className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted hover:bg-primary-hover hover:text-white transition-colors disabled:opacity-30 disabled:hover:bg-muted disabled:hover:text-inherit">
                           <ChevronRight className="w-4 h-4" />
                        </button>
                     </div>
                   )}
                </div>

                <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-muted p-5">
                   {toolState === "loading" ? (
                      <div className="flex flex-col items-center">
                         <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
                         <p className="text-[16px] font-semibold text-muted-foreground">Loading preview…</p>
                      </div>
                   ) : thumbnails.length > 0 ? (
                      <div className="relative bg-white shadow-page [--ph:440px] md:[--ph:max(300px,calc(100vh-530px))]" style={{ containerType: "inline-size", aspectRatio: `${pageSize.w} / ${pageSize.h}`, height: `min(var(--ph), ${(pageSize.h / pageSize.w) * 75}vw)` }}>
                         {/* eslint-disable-next-line @next/next/no-img-element */}
                         <img
                           src={thumbnails[currentPreviewSlide].dataUrl}
                           alt="Preview"
                           onLoad={(e) => setPageSize({ w: e.currentTarget.naturalWidth / PREVIEW_SCALE, h: e.currentTarget.naturalHeight / PREVIEW_SCALE })}
                           className="h-full w-full"
                         />
                         {getPreviewText(currentPreviewSlide) && (
                            <div
                              className="pointer-events-none absolute whitespace-nowrap"
                              style={{
                                ...numberStyle(getEffectivePosition(position, isLeftPage(currentPreviewSlide))),
                                color,
                                fontSize: pt(fontSize),
                                lineHeight: 1,
                                fontFamily: "Helvetica, Arial, sans-serif",
                                fontWeight: isBold ? "bold" : "normal",
                                fontStyle: isItalic ? "italic" : "normal",
                              }}
                            >
                              {getPreviewText(currentPreviewSlide)}
                            </div>
                         )}
                      </div>
                   ) : null}
                </div>
             </div>
          )}
        </div>

        {/* Action Bar */}
        <div className="ws-bar">
          {errorMessage && toolState === "error" && (
            <div className="absolute -top-16 right-6 flex items-center gap-3 p-3 bg-accent rounded-lg border border-primary/20 animate-slide-up">
              <AlertCircle className="w-5 h-5 text-primary flex-shrink-0" />
              <p className="text-[15px] font-semibold text-foreground leading-tight max-w-sm">{errorMessage}</p>
              <button aria-label="Close message" onClick={() => { setErrorMessage(null); setToolState(pdfInfo ? "ready" : "idle"); }} className="p-1 hover:bg-primary/20 rounded-lg text-primary"><X className="w-4 h-4" /></button>
            </div>
          )}

          <div className="flex-1" />

          <div className="flex items-center gap-3 w-full md:w-auto">
             {toolState === "done" ? (
               <button onClick={handleReset} className="h-11 px-5 bg-card border border-border hover:bg-muted text-foreground rounded-lg font-semibold text-[16px] transition-colors flex items-center justify-center gap-2 w-full md:w-auto">
                  <RefreshCw className="w-4 h-4" /> Reset
               </button>
             ) : (
                <button
                  onClick={handleProcess}
                  disabled={!canProcess || toolState === "processing"}
                  className={cn(
                    "flex-1 md:flex-none h-11 px-8 rounded-lg font-semibold text-[16px] flex items-center justify-center gap-2 transition-all   w-full md:w-auto",
                    toolState === "processing" ? "bg-primary/80 text-white cursor-wait" : !canProcess ? "bg-muted text-muted-foreground cursor-not-allowed border border-border" : "bg-primary hover:bg-primary-hover text-white"
                  )}
                >
                  {toolState === "processing" ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</> : <><FileDigit className="w-4 h-4" /> Add Page Numbers</>}
                </button>
             )}
          </div>
        </div>
      </div>
    </div>
  );
}
