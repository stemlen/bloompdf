"use client";
import { Notice, StartButton } from "./kit";

import { useState, useCallback, useRef, useEffect } from "react";
import Script from "next/script";
import {
  X, Download, Loader2, CheckCircle2, AlertCircle, 
  Plus, Trash2, RotateCw, Image as ImageIcon, 
  GripVertical
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { PDFDocument } from "pdf-lib";
import { cn, formatFileSize } from "@/lib/utils";
import { downloadFile } from "@/lib/splitPdf";
import {
  Point,
  ScanFilter,
  loadImageElement,
  detectDocumentEdges,
  processDocumentScan
} from "@/lib/scanner";

// ─── Types ───────────────────────────────────────────────────────────────────

interface ScannedPage {
  id: string;
  file: File;
  originalImage: HTMLImageElement;
  naturalWidth: number;
  naturalHeight: number;
  corners: Point[];
  filter: ScanFilter;
  rotation: number; // 0, 90, 180, 270
  processedDataUrl: string | null;
}

type ToolState = "idle" | "loading" | "ready" | "processing" | "done" | "error";

// ─── Sortable Item Component ──────────────────────────────────────────────────

interface SortableItemProps {
  id: string;
  page: ScannedPage;
  isActive: boolean;
  onClick: () => void;
  onDelete: () => void;
}

function SortableItem({ id, page, isActive, onClick, onDelete }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative flex items-center p-2 rounded-lg border-2 transition-colors bg-card",
        isActive ? "border-primary" : "border-transparent hover:border-primary/30",
        isDragging && "opacity-50 z-10  border-primary"
      )}
      onClick={onClick}
    >
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing p-1.5 text-muted-foreground hover:text-foreground transition-colors"
      >
        <GripVertical className="w-4 h-4" />
      </div>
      
      <div className="w-14 h-16 bg-muted rounded border border-border overflow-hidden flex-shrink-0 flex items-center justify-center ml-1">
        {page.processedDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={page.processedDataUrl} alt="Thumbnail" className="w-full h-full object-cover" />
        ) : (
          <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
        )}
      </div>

      <div className="ml-3 flex-1 min-w-0">
        <p className="text-[15px] font-semibold text-foreground truncate">{page.file.name}</p>
        
      </div>

      <button aria-label="Delete page"
        onClick={(e) => { e.stopPropagation(); onDelete(); }}
        className="ml-1 flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        title="Delete page"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function ScanToPDFTool() {
  const [cvLoaded, setCvLoaded] = useState(false);
  const [toolState, setToolState] = useState<ToolState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [pages, setPages] = useState<ScannedPage[]>([]);
  const [activePageId, setActivePageId] = useState<string | null>(null);

  // SVG interaction state
  const [draggingCornerIndex, setDraggingCornerIndex] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  // Dnd-kit sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Active page derived state
  const activePage = pages.find((p) => p.id === activePageId);

  // ── OpenCV initialization ──────────────────────────────────────────────────

  const [cvError, setCvError] = useState(false);
  const pendingFiles = useRef<File[] | null>(null);

  // opencv.js may expose `cv` as a ready module, a module still initialising,
  // or (newer builds) a Promise/thenable resolving to the module.
  const handleOpenCVLoad = () => {
    const win = window as any;
    const ready = (mod: any) => {
      win.cv = mod;
      setCvLoaded(true);
    };
    const resolve = (cv: any) => {
      if (!cv) return false;
      if (typeof cv.then === "function") {
        cv.then((m: any) => {
          // The resolved module is itself thenable; strip it to avoid loops.
          try { delete m.then; } catch { /* ignore */ }
          ready(m);
        });
        return true;
      }
      if (cv.Mat || cv.getBuildInformation) {
        ready(cv);
        return true;
      }
      cv.onRuntimeInitialized = () => ready(cv);
      return true;
    };
    if (resolve(win.cv)) return;
    let tries = 0;
    const check = setInterval(() => {
      if (resolve(win.cv) || ++tries > 300) {
        clearInterval(check);
        if (tries > 300) setCvError(true);
      }
    }, 100);
  };

  useEffect(() => {
    if (cvLoaded && pendingFiles.current) {
      const f = pendingFiles.current;
      pendingFiles.current = null;
      handleFiles(f);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cvLoaded]);

  // ── Image Processing ───────────────────────────────────────────────────────

  // Generate the processed output whenever corners, filter, or rotation change
  const updateProcessedImage = useCallback(async (pageId: string) => {
    const win = window as any;
    if (!win.cv) return;

    setPages((prev) => {
      const idx = prev.findIndex((p) => p.id === pageId);
      if (idx === -1) return prev;
      const page = prev[idx];

      try {
        const dataUrl = processDocumentScan(win.cv, page.originalImage, page.corners, page.filter, page.rotation);
        const next = [...prev];
        next[idx] = { ...page, processedDataUrl: dataUrl };
        return next;
      } catch (err) {
        console.error("Processing failed for page", pageId, err);
        return prev;
      }
    });
  }, []);

  // Add files to the session
  const handleFiles = async (files: FileList | File[]) => {
    if (!cvLoaded) {
      // Queue the images and process them as soon as the engine is ready.
      pendingFiles.current = Array.from(files);
      setErrorMessage(null);
      setToolState("loading");
      return;
    }

    setToolState("loading");
    setErrorMessage(null);

    const newPages: ScannedPage[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith("image/")) continue;

      try {
        const imgElement = await loadImageElement(file);
        const win = window as any;
        const corners = detectDocumentEdges(win.cv, imgElement);

        const id = Math.random().toString(36).substring(2, 9);
        
        newPages.push({
          id,
          file,
          originalImage: imgElement,
          naturalWidth: imgElement.naturalWidth,
          naturalHeight: imgElement.naturalHeight,
          corners,
          filter: "enhanced", // default
          rotation: 0,
          processedDataUrl: null, // will generate below
        });
      } catch (err) {
        console.error("Failed to load image", file.name, err);
      }
    }

    if (newPages.length > 0) {
      setPages((prev) => {
        const combined = [...prev, ...newPages];
        if (!activePageId) setActivePageId(newPages[0].id);
        return combined;
      });
      setToolState("ready");

      // Kick off processing for new images
      for (const p of newPages) {
        updateProcessedImage(p.id);
      }
    } else {
      if (pages.length === 0) setToolState("idle");
      else setToolState("ready");
    }
  };

  // ── Drag & Drop Handlers ───────────────────────────────────────────────────

  const handleDropzoneDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  };
  const handleDragOver = (e: React.DragEvent) => e.preventDefault();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) handleFiles(e.target.files);
    e.target.value = "";
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setPages((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  // ── Corner Manipulation ────────────────────────────────────────────────────

  const handleSvgPointerDown = (index: number) => {
    setDraggingCornerIndex(index);
  };

  const handleSvgPointerMove = (e: React.PointerEvent) => {
    if (draggingCornerIndex === null || !activePage || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    
    // Mouse position relative to the container
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // The image might be scaled to fit via object-contain. We need to calculate the actual displayed rect.
    const nw = activePage.naturalWidth;
    const nh = activePage.naturalHeight;
    const scale = Math.min(rect.width / nw, rect.height / nh);
    const displayedW = nw * scale;
    const displayedH = nh * scale;
    
    // Offsets if it's centered
    const offsetX = (rect.width - displayedW) / 2;
    const offsetY = (rect.height - displayedH) / 2;

    // Map mouse position to natural coordinates
    let nx = (mx - offsetX) / scale;
    let ny = (my - offsetY) / scale;

    // Clamp
    nx = Math.max(0, Math.min(nw, nx));
    ny = Math.max(0, Math.min(nh, ny));

    setPages((prev) => {
      const idx = prev.findIndex((p) => p.id === activePageId);
      if (idx === -1) return prev;
      
      const newCorners = [...prev[idx].corners];
      newCorners[draggingCornerIndex] = { x: nx, y: ny };
      
      const next = [...prev];
      next[idx] = { ...next[idx], corners: newCorners };
      return next;
    });
  };

  const handleSvgPointerUp = () => {
    if (draggingCornerIndex !== null && activePageId) {
      setDraggingCornerIndex(null);
      updateProcessedImage(activePageId);
    }
  };

  // ── Page Actions ───────────────────────────────────────────────────────────

  const changeFilter = (f: ScanFilter) => {
    if (!activePageId) return;
    setPages((prev) => prev.map((p) => p.id === activePageId ? { ...p, filter: f } : p));
    updateProcessedImage(activePageId);
  };

  const rotateActive = () => {
    if (!activePageId) return;
    setPages((prev) => prev.map((p) => p.id === activePageId ? { ...p, rotation: (p.rotation + 90) % 360 } : p));
    updateProcessedImage(activePageId);
  };

  const deletePage = (id: string) => {
    setPages((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (activePageId === id) {
        setActivePageId(next.length > 0 ? next[0].id : null);
      }
      if (next.length === 0) setToolState("idle");
      return next;
    });
  };

  // ── PDF Generation ─────────────────────────────────────────────────────────

  const handleGeneratePDF = async () => {
    if (pages.length === 0) return;
    setToolState("processing");
    setErrorMessage(null);

    try {
      const pdfDoc = await PDFDocument.create();

      for (const page of pages) {
        if (!page.processedDataUrl) continue;

        const res = await fetch(page.processedDataUrl);
        const imgBytes = await res.arrayBuffer();

        const image = await pdfDoc.embedJpg(imgBytes);
        const dims = image.scale(1);

        const pdfPage = pdfDoc.addPage([dims.width, dims.height]);
        pdfPage.drawImage(image, {
          x: 0,
          y: 0,
          width: dims.width,
          height: dims.height,
        });
      }

      const pdfBytes = await pdfDoc.save();
      downloadFile(pdfBytes, "Scanned_Document.pdf");
      setToolState("done");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to generate PDF");
      setToolState(pages.length ? "ready" : "error");
    }
  };

  /** Lets the corners be nudged with the arrow keys. */
  const handleCornerKey = (e: React.KeyboardEvent, i: number) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d || !activePage) return;
    e.preventDefault();
    const { id, naturalWidth: nw, naturalHeight: nh } = activePage;
    const step = Math.max(nw, nh) * (e.shiftKey ? 0.03 : 0.005);
    setPages((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, corners: p.corners.map((c, k) => (k === i ? { x: Math.max(0, Math.min(nw, c.x + d[0] * step)), y: Math.max(0, Math.min(nh, c.y + d[1] * step)) } : c)) as typeof p.corners }
          : p
      )
    );
  };

  const open = toolState === "ready" || toolState === "processing" || toolState === "done";

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="ws" data-empty={!open}>
      <Script
        src="https://docs.opencv.org/4.8.0/opencv.js"
        strategy="afterInteractive"
        onLoad={handleOpenCVLoad}
        onError={() => setCvError(true)}
      />


      <div className="ws-canvas custom-scrollbar flex flex-col p-4 sm:p-6" onDragOver={handleDragOver} onDrop={handleDropzoneDrop}>
        {cvError && (
          <div className="mb-4">
            <Notice tone="error">The scanning engine couldn&apos;t be downloaded. Check your connection, or turn off your ad blocker for this page, then reload.</Notice>
          </div>
        )}

        {toolState === "loading" && (
          <div className="m-auto text-center" role="status">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <p className="mt-3 text-[18px] font-semibold">{cvLoaded ? "Finding the edges of the paper…" : "Getting the scanner ready…"}</p>
            <p className="text-[16px] text-muted-foreground">Your photos stay on your device.</p>
          </div>
        )}

        {toolState === "error" && (
          <div className="m-auto max-w-md text-center">
            <Notice tone="error">{errorMessage ?? "Something went wrong while reading that photo."}</Notice>
            <button type="button" onClick={() => { setErrorMessage(null); setToolState("idle"); }} className="btn-secondary mt-4">
              Try again
            </button>
          </div>
        )}

        {toolState === "idle" && (
          <div className="m-auto w-full max-w-2xl">
            <StartButton
              className="m-0"
              onClick={() => inputRef.current?.click()}
              title="Choose photos of your paper"
              button="Choose photos"
              accept={[".jpg", ".png", ".webp"]}
              note={cvLoaded ? "We'll find the edges and straighten each page." : "The scanner is still loading. You can choose photos now."}
            />
          </div>
        )}
        <input ref={inputRef} type="file" multiple accept="image/*" onChange={handleInputChange} className="hidden" />

        {open && (
          <div className="flex min-h-[420px] flex-1 flex-col">
            <p className="mb-3 text-[16px]">Drag the four corners to the edges of the paper.</p>
            <div className="relative flex-1 touch-none" ref={containerRef} onPointerMove={handleSvgPointerMove} onPointerUp={handleSvgPointerUp} onPointerLeave={handleSvgPointerUp}>
              {activePage && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={activePage.originalImage.src} alt="Original" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
                  {/* Same box and fit as the photo, in the photo's own pixels, so the corners always line up. */}
                  <svg viewBox={`0 0 ${activePage.naturalWidth} ${activePage.naturalHeight}`} className="absolute inset-0 h-full w-full overflow-visible" aria-label="Edges of the paper" role="group">
                    <polygon points={activePage.corners.map((c) => `${c.x},${c.y}`).join(" ")} fill="rgba(190, 30, 75, 0.16)" stroke="#BE1E4B" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                    {activePage.corners.map((c, i) => (
                      <circle
                        key={i}
                        cx={c.x}
                        cy={c.y}
                        r={Math.max(activePage.naturalWidth, activePage.naturalHeight) * 0.02}
                        fill="#FFFFFF"
                        stroke="#BE1E4B"
                        strokeWidth="3.5"
                        vectorEffect="non-scaling-stroke"
                        className="cursor-move"
                        tabIndex={0}
                        role="button"
                        aria-label={`${["Top left", "Top right", "Bottom right", "Bottom left"][i]} corner. Use the arrow keys to move it.`}
                        onKeyDown={(e) => handleCornerKey(e, i)}
                        onKeyUp={() => updateProcessedImage(activePage.id)}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          e.currentTarget.setPointerCapture(e.pointerId);
                          handleSvgPointerDown(i);
                        }}
                      />
                    ))}
                  </svg>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="ws-panel">
        <div className="custom-scrollbar space-y-7 p-5 sm:p-6 md:flex-1 md:overflow-y-auto">
          <section>
            <h3 className="mb-2.5 text-[16px] font-semibold">{pages.length === 1 ? "1 page" : `${pages.length} pages`}</h3>
            <div className="space-y-2">
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={pages.map(p => p.id)} strategy={verticalListSortingStrategy}>
                  {pages.map((page) => (
                    <SortableItem
                      key={page.id}
                      id={page.id}
                      page={page}
                      isActive={page.id === activePageId}
                      onClick={() => setActivePageId(page.id)}
                      onDelete={() => deletePage(page.id)}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            </div>
            <button type="button" onClick={() => inputRef.current?.click()} className="btn-secondary mt-3 w-full">
              <Plus className="h-5 w-5" /> Add more photos
            </button>
          </section>
          <section>
            <h3 className="mb-2.5 text-[16px] font-semibold">How should it look?</h3>
             <div className="grid grid-cols-2 gap-2">
               {(
                 [
                   { id: "original", label: "Original" },
                   { id: "enhanced", label: "Clean up" },
                   { id: "color",    label: "Colour" },
                   { id: "grayscale",label: "Grey" },
                   { id: "bw",       label: "Black & white" },
                 ] as const
               ).map((f) => (
                 <button
                   key={f.id}
                   onClick={() => changeFilter(f.id)}
                   className={cn(
                     "min-h-[44px] rounded-lg border px-2 text-[15px] font-semibold transition-colors",
                     activePage?.filter === f.id
                       ? "bg-primary text-white border-primary"
                       : "bg-muted/40 text-muted-foreground border-border hover:border-muted-foreground/50"
                   )}
                 >
                   {f.label}
                 </button>
               ))}
             </div>
          </section>
          <button type="button" onClick={rotateActive} className="btn-secondary w-full">
            <RotateCw className="h-5 w-5" /> Turn this page
          </button>
          {errorMessage && toolState === "ready" && <Notice tone="error">{errorMessage}</Notice>}
        </div>
      </div>

      <div className="ws-bar">
        {toolState === "done" ? (
          <>
            <p className="flex items-center gap-2 text-[16px] font-semibold text-success" role="status">
              <CheckCircle2 className="h-5 w-5" /> Saved to your downloads
            </p>
            <button type="button" onClick={() => { setToolState("idle"); setPages([]); setActivePageId(null); }} className="btn-secondary">
              Scan more
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handleGeneratePDF}
            disabled={pages.length === 0 || toolState === "processing" || pages.some((p) => !p.processedDataUrl)}
            className="btn-primary ml-auto w-full sm:w-auto sm:px-8"
          >
            {toolState === "processing" ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}
            {toolState === "processing" ? "Saving…" : "Save as PDF"}
          </button>
        )}
      </div>
    </div>
  );
}
