"use client";
import { StartButton } from "./kit";

import {
  useState,
  useCallback,
  useRef,
  useEffect,
} from "react";
import {
  X,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  FileText,
  RotateCw,
  RotateCcw,
  Trash2,
  FilePlus,
  ArrowUpToLine,
  ArrowDownToLine,
  CheckSquare,
  Square,
  
  Upload,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";
import { validatePDFFile, downloadFile } from "@/lib/splitPdf";
import { loadPdfForRendering, renderPageToDataURL } from "@/lib/pdfRender";
import { organizePDF, type PageOperation, type RotationAngle } from "@/lib/organizePdf";

// ─── Types ────────────────────────────────────────────────────────────────────

type ToolState =
  | "idle"
  | "loading_thumbnails"
  | "ready"
  | "processing"
  | "done"
  | "error";

interface PageItem {
  id: string; // Unique ID for React keys and DND
  type: "original" | "blank";
  originalIndex?: number; // 0-based index in the original file
  rotation: RotationAngle; // Cumulative visual rotation
  selected: boolean;
  dataUrl?: string; // Rendered thumbnail
}

interface PDFInfo {
  file: File;
  name: string;
  size: number;
  totalPages: number;
}

interface DoneSnapshot {
  outputPages: number;
  outputBytes: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

function addRotation(current: RotationAngle, delta: 90 | 270): RotationAngle {
  return ((current + delta) % 360) as RotationAngle;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function OrganizePDFTool() {
  // ── State ──────────────────────────────────────────────────────────────────
  const [pdfInfo, setPdfInfo] = useState<PDFInfo | null>(null);
  const [isDragOverDropZone, setIsDragOverDropZone] = useState(false);
  const [toolState, setToolState] = useState<ToolState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Pages & Thumbnails
  const [pages, setPages] = useState<PageItem[]>([]);
  const [thumbProgress, setThumbProgress] = useState(0);
  const [zoom, setZoom] = useState(100);

  // Drag and Drop State
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Processing Results
  const [resultBytes, setResultBytes] = useState<Uint8Array | null>(null);
  const [doneSnapshot, setDoneSnapshot] = useState<DoneSnapshot | null>(null);

  const abortRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Abort on unmount
  useEffect(() => () => { abortRef.current = true; }, []);

  // ── Derived ────────────────────────────────────────────────────────────────

  const selectedCount = pages.filter((p) => p.selected).length;
  const canProcess = toolState === "ready" && pages.length > 0;

  // ── File handling ──────────────────────────────────────────────────────────

  const handleFiles = async (raw: FileList | File[]) => {
    const file = raw[0];
    if (!file) return;
    const err = validatePDFFile(file);
    if (err) { setErrorMessage(err); setToolState("error"); return; }

    setPdfInfo(null);
    setPages([]);
    setResultBytes(null);
    setDoneSnapshot(null);
    setErrorMessage(null);
    setToolState("loading_thumbnails");
    setThumbProgress(0);
    abortRef.current = false;

    try {
      const pdfDoc = await loadPdfForRendering(file);
      const total = pdfDoc.numPages;
      setPdfInfo({ file, name: file.name, size: file.size, totalPages: total });

      for (let i = 1; i <= total; i++) {
        if (abortRef.current) break;
        let dataUrl = "";
        try {
          dataUrl = await renderPageToDataURL(pdfDoc, i, 0.35);
        } catch {
          const canvas = document.createElement("canvas");
          canvas.width = 80; canvas.height = 110;
          const ctx = canvas.getContext("2d");
          if (ctx) { ctx.fillStyle = "#F3F3F2"; ctx.fillRect(0, 0, 80, 110); }
          dataUrl = canvas.toDataURL();
        }
        
        setPages((prev) => [
          ...prev,
          {
            id: generateId(),
            type: "original",
            originalIndex: i - 1,
            rotation: 0,
            selected: false,
            dataUrl,
          },
        ]);
        
        setThumbProgress(Math.round((i / total) * 100));
        await new Promise<void>((r) => setTimeout(r, 8));
      }
      if (!abortRef.current) setToolState("ready");
    } catch (e) {
      const m = e instanceof Error ? e.message : "";
      setErrorMessage(
        m.toLowerCase().includes("password") || m.toLowerCase().includes("encrypt")
          ? "This PDF is password-protected. Please unlock it first."
          : "Could not load the PDF. It may be corrupted or in an unsupported format."
      );
      setToolState("error");
    }
  };

  // ── Drop zone handlers ─────────────────────────────────────────────────────

  const handleDropFiles = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragOverDropZone(false);
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const handleDragOverFiles = (e: React.DragEvent) => { e.preventDefault(); setIsDragOverDropZone(true); };
  const handleDragLeaveFiles = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsDragOverDropZone(false);
  };
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) handleFiles(e.target.files);
    e.target.value = "";
  };

  // ── Sorting Drag and Drop logic ────────────────────────────────────────────

  const handleDragStart = (e: React.DragEvent, index: number) => {
    if (toolState !== "ready") return;
    dragItem.current = index;
    // Set dragged element visuals
    e.dataTransfer.effectAllowed = "move";
    setIsDragging(true);
  };

  const handleDragEnter = (e: React.DragEvent, index: number) => {
    if (toolState !== "ready" || !isDragging) return;
    e.preventDefault();
    dragOverItem.current = index;
    
    // Reorder array in real time
    const draggedItemIndex = dragItem.current;
    const targetItemIndex = dragOverItem.current;
    
    if (draggedItemIndex === null || targetItemIndex === null) return;
    if (draggedItemIndex === targetItemIndex) return;

    setPages(prevPages => {
      const newPages = [...prevPages];
      const draggedItemContent = newPages[draggedItemIndex];
      // Remove item
      newPages.splice(draggedItemIndex, 1);
      // Insert item
      newPages.splice(targetItemIndex, 0, draggedItemContent);
      return newPages;
    });

    // Update dragItem to the new index
    dragItem.current = targetItemIndex;
  };

  const handleDragEnd = () => {
    dragItem.current = null;
    dragOverItem.current = null;
    setIsDragging(false);
  };

  // ── Chosen pages ───────────────────────────────────────────────────────────

  const toggleSelect = (id: string) => {
    if (toolState !== "ready") return;
    setPages((prev) => prev.map((p) => p.id === id ? { ...p, selected: !p.selected } : p));
  };
  
  const selectAll = () => setPages(p => p.map(item => ({ ...item, selected: true })));
  const deselectAll = () => setPages(p => p.map(item => ({ ...item, selected: false })));

  const rotateSelected = (angle: 90 | 270) => {
    if (toolState !== "ready") return;
    setPages(prev => prev.map(p => p.selected ? { ...p, rotation: addRotation(p.rotation, angle) } : p));
  };

  const rotatePage = (id: string, angle: 90 | 270) => {
    if (toolState !== "ready") return;
    setPages(prev => prev.map(p => p.id === id ? { ...p, rotation: addRotation(p.rotation, angle) } : p));
  };

  const deleteSelected = () => {
    if (toolState !== "ready") return;
    setPages(prev => prev.filter(p => !p.selected));
  };

  const deletePage = (id: string) => {
    if (toolState !== "ready") return;
    setPages(prev => prev.filter(p => p.id !== id));
  };

  const insertBlankPage = () => {
    if (toolState !== "ready") return;
    // Find the last selected page index to insert after
    let insertIndex = pages.length;
    for (let i = pages.length - 1; i >= 0; i--) {
      if (pages[i].selected) {
        insertIndex = i + 1;
        break;
      }
    }

    const newBlankPage: PageItem = {
      id: generateId(),
      type: "blank",
      rotation: 0,
      selected: false
    };

    setPages(prev => {
      const updated = [...prev];
      updated.splice(insertIndex, 0, newBlankPage);
      return updated;
    });
  };

  const moveSelectedToBeginning = () => {
    if (toolState !== "ready") return;
    setPages(prev => {
      const selected = prev.filter(p => p.selected);
      const unselected = prev.filter(p => !p.selected);
      return [...selected, ...unselected];
    });
  };

  /** Moves the chosen pages one place earlier (-1) or later (1). */
  const nudgeSelected = (step: -1 | 1) => {
    if (toolState !== "ready") return;
    setPages(prev => {
      const next = [...prev];
      const order = next.map((_, i) => i);
      if (step === 1) order.reverse();
      for (const i of order) {
        const j = i + step;
        if (next[i].selected && j >= 0 && j < next.length && !next[j].selected) [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  };

  const moveSelectedToEnd = () => {
    if (toolState !== "ready") return;
    setPages(prev => {
      const selected = prev.filter(p => p.selected);
      const unselected = prev.filter(p => !p.selected);
      return [...unselected, ...selected];
    });
  };

  // ── Reset / file remove ────────────────────────────────────────────────────

  const handleRemoveFile = () => {
    abortRef.current = true;
    setPdfInfo(null); setPages([]); setResultBytes(null); setDoneSnapshot(null);
    setToolState("idle"); setErrorMessage(null);
  };
  const handleReset = () => handleRemoveFile();
  const handleDismissError = () => {
    setErrorMessage(null);
    setToolState(pdfInfo && pages.length > 0 ? "ready" : "idle");
  };

  // ── Processing ─────────────────────────────────────────────────────────────

  const handleApplyChanges = async () => {
    if (!pdfInfo || !canProcess) return;
    setToolState("processing");
    setErrorMessage(null);
    setResultBytes(null);
    setDoneSnapshot(null);

    const operations: PageOperation[] = pages.map((p) => ({
      id: p.id,
      type: p.type,
      originalIndex: p.originalIndex,
      rotation: p.rotation,
    }));

    try {
      const bytes = await organizePDF(pdfInfo.file, operations);
      setResultBytes(bytes);
      setDoneSnapshot({
        outputPages: operations.length,
        outputBytes: bytes.byteLength
      });
      setToolState("done");
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : "An error occurred during processing.");
      setToolState("error");
    }
  };

  const handleDownload = () => {
    if (!resultBytes || !pdfInfo) return;
    const base = pdfInfo.name.replace(/\.pdf$/i, "");
    downloadFile(resultBytes, `${base}_organized.pdf`);
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="ws" data-empty={!pdfInfo}>
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" onChange={handleInputChange} className="hidden" aria-hidden />

      {/* ── Left Panel: Sidebar ────────────────────────────────────────────── */}
      <div className="ws-panel">

        <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col">
          {pdfInfo && (
            <div className="flex flex-col gap-6 p-5">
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
                      {pages.length} pages
                    </p>
                  </div>
                </div>
                <button aria-label="Remove file"
                  onClick={handleRemoveFile}
                  disabled={toolState === "processing"}
                  className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-accent transition-colors disabled:opacity-50 flex-shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {toolState !== "done" && (
                <>
                  {/* Selection Status */}
                  <p className="text-[16px]">Drag pages into the order you want. Click pages to choose them, then turn, move or delete them here.</p>
                  <div className="flex items-center justify-between px-3 py-2 bg-muted rounded-lg border border-border">
                    <span className="text-[15px] font-semibold text-muted-foreground">Selected pages</span>
                    <span className="text-[15px] font-semibold text-foreground">
                       <span className={cn(selectedCount > 0 && "text-primary")}>{selectedCount}</span> / {pages.length}
                    </span>
                  </div>

                  {/* Actions Grid */}
                  <div>
                    <p className="text-[14px] font-semibold text-muted-foreground mb-2 px-1">
                      Chosen pages
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => rotateSelected(270)}
                        disabled={selectedCount === 0 || toolState !== "ready"}
                        className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all disabled:opacity-40"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span className="text-[14px] font-semibold text-center leading-tight">Rotate<br/>Left</span>
                      </button>
                      <button
                        onClick={() => rotateSelected(90)}
                        disabled={selectedCount === 0 || toolState !== "ready"}
                        className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all disabled:opacity-40"
                      >
                        <RotateCw className="w-4 h-4" />
                        <span className="text-[14px] font-semibold text-center leading-tight">Rotate<br/>Right</span>
                      </button>
                      <button
                         onClick={deleteSelected}
                         disabled={selectedCount === 0 || toolState !== "ready"}
                         className="col-span-2 flex items-center justify-center gap-2 p-3 rounded-lg border border-border bg-card text-muted-foreground hover:bg-primary/10 hover:text-primary hover:border-primary/50 transition-all disabled:opacity-40"
                      >
                         <Trash2 className="w-4 h-4" />
                         <span className="text-[15px] font-semibold">Delete Pages</span>
                      </button>
                    </div>
                  </div>
                  
                  {/* Add or move */}
                  <div>
                    <p className="text-[14px] font-semibold text-muted-foreground mb-2 px-1">
                      Add or move
                    </p>
                    <div className="space-y-2">
                      <button
                         onClick={insertBlankPage}
                         disabled={toolState !== "ready"}
                         className="w-full flex items-center justify-between px-3 py-3 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all disabled:opacity-50"
                      >
                         <span className="text-[15px] font-semibold">Add a blank page</span>
                         <FilePlus className="w-4 h-4" />
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        {([[-1, "Earlier"], [1, "Later"]] as const).map(([step, label]) => (
                          <button
                            key={label}
                            type="button"
                            onClick={() => nudgeSelected(step)}
                            disabled={selectedCount === 0 || toolState !== "ready"}
                            className="rounded-lg border border-border bg-card px-3 py-3 text-[15px] font-semibold text-muted-foreground hover:border-foreground/30 hover:text-foreground disabled:opacity-50"
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <button
                         onClick={moveSelectedToBeginning}
                         disabled={selectedCount === 0 || toolState !== "ready"}
                         className="w-full flex items-center justify-between px-3 py-3 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all disabled:opacity-50"
                      >
                         <span className="text-[15px] font-semibold">Move to the start</span>
                         <ArrowUpToLine className="w-4 h-4" />
                      </button>
                      <button
                         onClick={moveSelectedToEnd}
                         disabled={selectedCount === 0 || toolState !== "ready"}
                         className="w-full flex items-center justify-between px-3 py-3 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all disabled:opacity-50"
                      >
                         <span className="text-[15px] font-semibold">Move to the end</span>
                         <ArrowDownToLine className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Selection Toggles */}
                  {toolState === "ready" && (
                    <div className="flex bg-muted rounded-lg p-1 border border-border mt-2">
                       <button
                         onClick={selectAll}
                         className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[14px] font-semibold text-muted-foreground hover:bg-card hover:text-foreground transition-all disabled:opacity-50"
                       >
                         <CheckSquare className="w-3.5 h-3.5" />
                         Select all
                       </button>
                       <button
                         onClick={deselectAll}
                         disabled={selectedCount === 0}
                         className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[14px] font-semibold text-muted-foreground hover:bg-card hover:text-foreground transition-all disabled:opacity-50"
                       >
                         <Square className="w-3.5 h-3.5" />
                         Clear
                       </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Right Panel: Canvas & Action Bar ───────────────────────────────── */}
      <div 
         className="ws-main"
         onDrop={handleDropFiles}
         onDragOver={handleDragOverFiles}
         onDragLeave={handleDragLeaveFiles}
      >
        {isDragOverDropZone && (
          <div className="absolute inset-0 z-50 bg-success/5 border-4 border-dashed border-success m-4 rounded-2xl flex items-center justify-center pointer-events-none">
            <div className="bg-card px-6 py-4 rounded-lg flex flex-col items-center border border-border">
              <Upload className="w-8 h-8 text-primary mb-2 " />
              <p className="text-[17px] font-semibold text-foreground">Drop PDF here</p>
            </div>
          </div>
        )}

        {/* Canvas Area */}
        <div className="ws-canvas custom-scrollbar p-6 md:p-10">
           
           {!pdfInfo ? (
              <div className="absolute inset-0 flex items-center justify-center">
                 <StartButton onClick={() => inputRef.current?.click()} title="Choose a PDF to rearrange" />
              </div>
           ) : toolState === "done" && doneSnapshot ? (
             <div className="max-w-xl mx-auto py-10 space-y-6">
                <div className="bg-card p-8 rounded-2xl border border-border text-center">
                   <div className="w-16 h-16 rounded-full bg-accent flex items-center justify-center mx-auto mb-4">
                     <CheckCircle2 className="w-8 h-8 text-primary" />
                   </div>
                   <h2 className="text-[24px] font-semibold text-foreground mb-2">Your PDF is ready</h2>
                   <p className="text-muted-foreground text-[16px] mb-6">{doneSnapshot.outputPages} pages · {formatFileSize(doneSnapshot.outputBytes)}</p>
                   
                   <button
                     onClick={handleDownload}
                     className="h-12 px-8 bg-primary hover:bg-primary-hover text-white rounded-lg font-semibold text-[17px] transition-all mx-auto flex items-center gap-2"
                   >
                     <Download className="w-5 h-5" />
                     Download PDF
                   </button>
                </div>
             </div>
           ) : (
             <div 
               className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4 sm:gap-6"
               style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top left", transition: "transform 0.2s ease" }}
             >
                {pages.map((page, index) => {
                  const isSelected = page.selected;
                  const isInteractive = toolState === "ready";
                  const isBlank = page.type === "blank";

                  return (
                    <div
                      key={page.id}
                      draggable={isInteractive}
                      onDragStart={(e) => handleDragStart(e, index)}
                      onDragEnter={(e) => handleDragEnter(e, index)}
                      onDragEnd={handleDragEnd}
                      onDragOver={(e) => e.preventDefault()}
                      className={cn(
                        "relative flex flex-col group transition-all duration-200 rounded-lg overflow-hidden",
                        isInteractive && "cursor-grab active:cursor-grabbing",
                      )}
                    >
                      <div 
                        className={cn(
                          "relative aspect-[1/1.4] bg-card rounded-lg  overflow-hidden transition-all border-2",
                          isSelected 
                            ? "border-primary ring-2 ring-primary/20 " 
                            : "border-border",
                          isInteractive && !isSelected && "hover:border-primary/50 "
                        )}
                        onClick={() => isInteractive && toggleSelect(page.id)}
                      >
                        {/* Covers the page, so it can be reached and chosen from the keyboard. */}
                        <button
                          type="button"
                          disabled={!isInteractive}
                          aria-pressed={isSelected}
                          aria-label={`Page ${index + 1}`}
                          onClick={(e) => { e.stopPropagation(); toggleSelect(page.id); }}
                          className="absolute inset-0 h-full w-full cursor-[inherit] rounded-lg focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-4 focus-visible:outline-primary"
                        />
                        {isBlank ? (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-muted/40">
                            <FilePlus className="w-6 h-6 text-muted-foreground mb-2 opacity-50" />
                            <span className="text-[13px] text-muted-foreground font-medium">Blank Page</span>
                          </div>
                        ) : (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={page.dataUrl}
                            alt={`Page`}
                            draggable={false}
                            className="w-full h-full object-cover transition-transform duration-300 ease-in-out pointer-events-none"
                            style={{ transform: `rotate(${page.rotation}deg)` }}
                          />
                        )}

                        {/* Top-left Quick Actions (Visible on hover when interactive) */}
                        {isInteractive && (
                          <div className="absolute top-2 right-2 flex flex-col gap-1.5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                             <button
                              onClick={(e) => { e.stopPropagation(); rotatePage(page.id, 90); }}
                              className="w-9 h-9 bg-card/90 border border-border rounded-md flex items-center justify-center hover:text-primary hover:border-primary/50"
                              title="Rotate"
                              aria-label="Rotate Page"
                            >
                              <RotateCw className="w-4 h-4" />
                            </button>
                             <button
                              onClick={(e) => { e.stopPropagation(); deletePage(page.id); }}
                              className="w-9 h-9 bg-card/90 border border-border rounded-md flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/50 hover:bg-primary/10"
                              title="Delete"
                              aria-label="Delete Page"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}

                        {/* Selection checkbox */}
                        {isSelected && (
                           <div className="absolute top-2 left-2 w-6 h-6 bg-primary rounded-md flex items-center justify-center animate-scale-in">
                              <CheckSquare className="w-4 h-4 text-white" />
                           </div>
                        )}

                        {!isSelected && isInteractive && (
                          <div className="absolute inset-0 bg-primary/5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity pointer-events-none" />
                        )}
                      </div>

                      {/* Page label */}
                      <div className="py-2 flex items-center justify-center">
                         <span
                           className={cn(
                             "text-[15px] font-semibold px-2 py-0.5 rounded-full transition-colors inline-flex items-center gap-1",
                             isSelected
                               ? "bg-accent text-primary"
                               : "bg-muted text-muted-foreground",
                             isInteractive && !isSelected && "group-hover:bg-border group-hover:text-foreground"
                           )}
                         >
                           {index + 1}
                         </span>
                      </div>
                    </div>
                  );
                })}

                {/* Skeletons */}
                {toolState === "loading_thumbnails" &&
                  pages.length < (pdfInfo?.totalPages ?? 0) &&
                  Array.from({
                    length: Math.min((pdfInfo?.totalPages ?? 0) - pages.length, 6),
                  }).map((_, i) => (
                    <div key={`skel-${i}`} className="flex flex-col gap-2 rounded-lg">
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
                onClick={handleApplyChanges}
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
                  <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
                ) : (
                  <>Save new PDF</>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
