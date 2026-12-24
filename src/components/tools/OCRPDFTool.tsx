"use client";
import { StartButton } from "./kit";

import {
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
} from "react";
import {
  X,
  Upload,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  FileText,
  ScanText,
  Languages,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  FileDown,
  Zap,
  Shield,
  BarChart3,
  Wand2,
  Search,
  ZoomIn,
  ZoomOut,
  Maximize2,
} from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";
import { validatePDFFile } from "@/lib/splitPdf";
import { loadPdfForRendering, renderPageToDataURL } from "@/lib/pdfRender";
import {
  runOCR,
  downloadTextFile,
  downloadPDFBytes,
  terminateOCRWorker,
  OCR_LANGUAGES,
  type OCRLanguage,
  type OCROutputMode,
  type OCREnhancementOptions,
  type OCRProgressEvent,
  type OCRResult,
  type OCRPageResult,
} from "@/lib/ocrPdf";

// ─── Types ────────────────────────────────────────────────────────────────────

type ToolState =
  | "idle"
  | "loading_thumbnails"
  | "ready"
  | "processing"
  | "done"
  | "error";

type PageSelectionMode = "all" | "custom";

interface PageThumb {
  index: number; // 0-based
  dataUrl: string;
}

interface PDFInfo {
  file: File;
  name: string;
  size: number;
  totalPages: number;
}

// ─── Confidence badge ─────────────────────────────────────────────────────────

function ConfidenceBadge({ value }: { value: number }) {
  const color =
    value >= 80 ? "text-success bg-success-soft border-success/20"
    : value >= 60 ? "text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-600/20"
    : "text-primary bg-accent border-primary/20";

  const label =
    value >= 80 ? "High" : value >= 60 ? "Medium" : "Low";

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[15px] font-semibold px-3 py-1 rounded-full border", color)}>
      <BarChart3 className="w-3.5 h-3.5" />
      {label} confidence · {value}%
    </span>
  );
}

// ─── Language selector ────────────────────────────────────────────────────────

function LanguageSelector({
  value,
  onChange,
  disabled,
}: {
  value: OCRLanguage;
  onChange: (v: OCRLanguage) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = OCR_LANGUAGES.find((l) => l.value === value)!;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "w-full h-11 flex items-center gap-2.5 px-3.5 bg-card border rounded-lg text-[15px] font-semibold text-foreground transition-all",
          disabled
            ? "opacity-50 cursor-not-allowed border-border"
            : "border-border hover:border-primary/50 hover:bg-muted/40 cursor-pointer"
        )}
      >
        <span className="text-[18px]">{selected.flag}</span>
        <span className="flex-1 text-left">{selected.label}</span>
        <ChevronDown className={cn("w-4 h-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1.5 bg-card border border-border rounded-lg shadow-pop overflow-hidden animate-scale-in max-h-64 overflow-y-auto custom-scrollbar">
          {OCR_LANGUAGES.map((lang) => (
            <button
              key={lang.value}
              type="button"
              onClick={() => { onChange(lang.value); setOpen(false); }}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 text-[15px] text-left transition-colors",
                lang.value === value
                  ? "bg-accent text-primary font-semibold"
                  : "text-foreground hover:bg-muted font-medium"
              )}
            >
              <span className="text-[18px]">{lang.flag}</span>
              {lang.label}
              {lang.value === value && <CheckCircle2 className="w-4 h-4 ml-auto text-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Enhancement toggle ───────────────────────────────────────────────────────

function EnhancementToggle({
  label,
  description,
  checked,
  onChange,
  disabled,
  icon: Icon,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  icon: React.ElementType;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "flex items-start gap-3 p-3.5 rounded-lg border text-left transition-all w-full",
        checked
          ? "border-primary bg-accent "
          : "border-border bg-card hover:border-primary/40",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      <div className={cn(
        "w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all",
        checked ? "bg-primary border-primary" : "border-border bg-card"
      )}>
        {checked && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 12 12">
          <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <Icon className={cn("w-4 h-4", checked ? "text-primary" : "text-muted-foreground")} />
          <span className={cn("text-[15px] font-semibold", checked ? "text-primary" : "text-foreground")}>{label}</span>
        </div>
        <p className="text-[14px] text-muted-foreground mt-1 leading-relaxed">{description}</p>
      </div>
    </button>
  );
}

// ─── Searchable PDF Viewer & Highlight Overlay ────────────────────────────────

interface SearchHit {
  id: string;
  globalIndex: number;
  pageIndex: number;
  wordIndex: number;
  text: string;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

function PageOverlay({
  page,
  pageIndex,
  hits,
  activeMatchIndex,
}: {
  page: OCRPageResult;
  pageIndex: number;
  hits: SearchHit[];
  activeMatchIndex: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeHitRef = useRef<HTMLDivElement>(null);
  const [dim, setDim] = useState<{ width: number; height: number }>({ width: 0, height: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setDim({ width: rect.width, height: rect.height });
    };

    updateSize();
    const ro = new ResizeObserver(() => updateSize());
    ro.observe(el);

    return () => ro.disconnect();
  }, []);

  const pageHits = useMemo(() => hits.filter((h) => h.pageIndex === pageIndex), [hits, pageIndex]);

  useEffect(() => {
    const activeHit = hits[activeMatchIndex];
    if (activeHit && activeHit.pageIndex === pageIndex && activeHitRef.current) {
      activeHitRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeMatchIndex, hits, pageIndex]);

  const scaleX = dim.width > 0 && page.width > 0 ? dim.width / page.width : 1;
  const scaleY = dim.height > 0 && page.height > 0 ? dim.height / page.height : 1;

  return (
    <div ref={containerRef} className="relative w-full rounded-lg overflow-hidden bg-white border border-border">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={page.imageDataUrl}
        alt={`Page ${page.pageNumber}`}
        draggable={false}
        className="w-full h-auto block select-none"
      />

      {dim.width > 0 &&
        dim.height > 0 &&
        pageHits.map((hit) => {
          const isActive = hit.globalIndex === activeMatchIndex;
          const left = hit.bbox.x0 * scaleX;
          const top = hit.bbox.y0 * scaleY;
          const width = (hit.bbox.x1 - hit.bbox.x0) * scaleX;
          const height = (hit.bbox.y1 - hit.bbox.y0) * scaleY;

          return (
            <div
              key={hit.id}
              ref={isActive ? activeHitRef : undefined}
              className={cn(
                "absolute pointer-events-none rounded-[2px] transition-all duration-200",
                isActive
                  ? "bg-primary/85 border-2 border-primary ring-4 ring-primary/30 z-20  animate-pulse"
                  : "bg-yellow-300/60 border border-yellow-500/60 z-10"
              )}
              style={{
                left: `${left}px`,
                top: `${top}px`,
                width: `${Math.max(3, width)}px`,
                height: `${Math.max(3, height)}px`,
              }}
            />
          );
        })}
    </div>
  );
}

function SearchablePDFViewer({ ocrResult }: { ocrResult: OCRResult }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [zoom, setZoom] = useState(100);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const searchHits = useMemo<SearchHit[]>(() => {
    if (!ocrResult || !searchQuery.trim()) return [];
    const q = searchQuery.trim().toLowerCase();
    const qWords = q.split(/\s+/).filter(Boolean);
    const hits: SearchHit[] = [];
    let globalIndex = 0;

    ocrResult.pages.forEach((page, pageIndex) => {
      const words = page.words || [];
      if (qWords.length === 1) {
        const singleQ = qWords[0];
        words.forEach((word, wordIndex) => {
          const wordTextLower = word.text.toLowerCase();
          if (!wordTextLower.includes(singleQ)) return;

          let bbox = { ...word.bbox };
          if (wordTextLower !== singleQ && wordTextLower.length > 0) {
            const startIdx = wordTextLower.indexOf(singleQ);
            const endIdx = startIdx + singleQ.length;
            const wordW = word.bbox.x1 - word.bbox.x0;
            const subX0 = word.bbox.x0 + wordW * (startIdx / wordTextLower.length);
            const subX1 = word.bbox.x0 + wordW * (endIdx / wordTextLower.length);
            bbox = { x0: subX0, y0: word.bbox.y0, x1: subX1, y1: word.bbox.y1 };
          }

          hits.push({
            id: `hit-${pageIndex}-${wordIndex}-${globalIndex}`,
            globalIndex: globalIndex++,
            pageIndex,
            wordIndex,
            text: word.text,
            bbox,
          });
        });
      } else {
        for (let i = 0; i <= words.length - qWords.length; i++) {
          let match = true;
          for (let j = 0; j < qWords.length; j++) {
            if (!words[i + j].text.toLowerCase().includes(qWords[j])) {
              match = false;
              break;
            }
          }
          if (match) {
            for (let j = 0; j < qWords.length; j++) {
              const word = words[i + j];
              hits.push({
                id: `hit-${pageIndex}-${i + j}-${globalIndex}`,
                globalIndex: globalIndex++,
                pageIndex,
                wordIndex: i + j,
                text: word.text,
                bbox: { ...word.bbox },
              });
            }
          }
        }
      }
    });

    return hits;
  }, [ocrResult, searchQuery]);

  useEffect(() => {
    setActiveMatchIndex(0);
  }, [searchQuery]);

  const handleNext = () => {
    if (searchHits.length === 0) return;
    setActiveMatchIndex((prev) => (prev + 1) % searchHits.length);
  };

  const handlePrev = () => {
    if (searchHits.length === 0) return;
    setActiveMatchIndex((prev) => (prev - 1 + searchHits.length) % searchHits.length);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (e.shiftKey) handlePrev();
      else handleNext();
    }
  };

  return (
    <div className="bg-card rounded-2xl border border-border overflow-hidden flex flex-col w-full">
      {/* Search Toolbar */}
      <div className="p-4 border-b border-border bg-muted flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
        {/* Search Input Box */}
        <div className="flex items-center gap-2 flex-1 min-w-[240px] max-w-md">
          <div className="relative flex-1 flex items-center">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 pointer-events-none" />
            <input aria-label="Find a word"
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Find a word"
              className="w-full h-11 pl-9 pr-8 bg-card border border-input rounded-lg text-[15px] font-medium focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            {searchQuery && (
              <button aria-label="Remove file"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Match Counter & Prev/Next */}
          {searchQuery.trim().length > 0 && (
            <div className="flex items-center gap-1 bg-card border border-border rounded-lg px-2.5 py-1 flex-shrink-0">
              <span className={cn(
                "text-[15px] font-semibold px-1",
                searchHits.length > 0 ? "text-primary" : "text-muted-foreground"
              )}>
                {searchHits.length > 0 ? `${activeMatchIndex + 1} of ${searchHits.length}` : "0 matches"}
              </span>
              <div className="h-3 w-[1px] bg-border mx-0.5" />
              <button aria-label="Previous match (Shift+Enter)"
                onClick={handlePrev}
                disabled={searchHits.length === 0}
                title="Previous match (Shift+Enter)"
                className="p-1 rounded hover:bg-muted text-foreground disabled:opacity-30"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button aria-label="Next match (Enter)"
                onClick={handleNext}
                disabled={searchHits.length === 0}
                title="Next match (Enter)"
                className="p-1 rounded hover:bg-muted text-foreground disabled:opacity-30"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-card border border-border rounded-lg p-1 gap-1">
            <button aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(50, z - 25))}
              disabled={zoom <= 50}
              className="p-1.5 hover:bg-muted rounded-lg text-foreground disabled:opacity-40"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[15px] font-semibold w-12 text-center text-foreground">{zoom}%</span>
            <button aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(250, z + 25))}
              disabled={zoom >= 250}
              className="p-1.5 hover:bg-muted rounded-lg text-foreground disabled:opacity-40"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
          {zoom !== 100 && (
            <button
              onClick={() => setZoom(100)}
              className="h-9 px-3 bg-card border border-border rounded-lg text-[15px] font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1"
              title="Reset Zoom"
            >
              <Maximize2 className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Pages List */}
      <div className="p-6 bg-muted/40 overflow-y-auto max-h-[650px] custom-scrollbar flex flex-col items-center gap-8">
        {ocrResult.pages.map((page, idx) => (
          <div key={page.pageNumber} className="flex flex-col items-center transition-all duration-300" style={{ width: `${zoom}%`, maxWidth: "100%" }}>
            <div className="w-full flex items-center justify-between mb-2 px-1">
              <span className="text-[15px] font-semibold text-muted-foreground">Page {page.pageNumber} of {ocrResult.pages.length}</span>
              {page.confidence > 0 && (
                <span className="text-[14px] font-semibold text-muted-foreground">{page.confidence}% confidence</span>
              )}
            </div>
            <PageOverlay
              page={page}
              pageIndex={idx}
              hits={searchHits}
              activeMatchIndex={activeMatchIndex}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function OCRPDFTool() {
  // ── State ──────────────────────────────────────────────────────────────────
  const [pdfInfo, setPdfInfo] = useState<PDFInfo | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [toolState, setToolState] = useState<ToolState>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Thumbnails
  const [thumbnails, setThumbnails] = useState<PageThumb[]>([]);
  const [thumbProgress, setThumbProgress] = useState(0);
  const abortRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // OCR options
  const [language, setLanguage] = useState<OCRLanguage>("eng");
  const [pageMode, setPageMode] = useState<PageSelectionMode>("all");
  const [customFrom, setCustomFrom] = useState("1");
  const [customTo, setCustomTo] = useState("1");
  const [outputMode, setOutputMode] = useState<OCROutputMode>("searchable-pdf");
  const [enhancements, setEnhancements] = useState<OCREnhancementOptions>({
    autoEnhance: true,
    deskew: false,
    removeNoise: false,
    increaseContrast: false,
  });

  // Processing
  const [progressEvents, setProgressEvents] = useState<OCRProgressEvent[]>([]);
  const [currentProgress, setCurrentProgress] = useState(0);
  const [currentPhaseLabel, setCurrentPhaseLabel] = useState("");
  const [ocrResult, setOCRResult] = useState<OCRResult | null>(null);

  // Text preview
  const [previewPage, setPreviewPage] = useState(0); // 0-based index into result pages

  // Abort on unmount
  useEffect(() => () => { abortRef.current = true; terminateOCRWorker(); }, []);

  // ── Validation ─────────────────────────────────────────────────────────────

  const pageRangeError = useMemo<string | null>(() => {
    if (!pdfInfo || pageMode !== "custom") return null;
    const from = parseInt(customFrom, 10);
    const to = parseInt(customTo, 10);
    if (isNaN(from) || isNaN(to)) return "Please enter valid page numbers.";
    if (from < 1) return "From page must be at least 1.";
    if (to > pdfInfo.totalPages) return `To page cannot exceed ${pdfInfo.totalPages}.`;
    if (from > to) return "From page cannot be greater than To page.";
    return null;
  }, [pdfInfo, pageMode, customFrom, customTo]);

  const selectedPages = useMemo<number[]>(() => {
    if (!pdfInfo) return [];
    if (pageMode === "all") return Array.from({ length: pdfInfo.totalPages }, (_, i) => i + 1);
    const from = parseInt(customFrom, 10);
    const to = parseInt(customTo, 10);
    if (isNaN(from) || isNaN(to) || from > to) return [];
    const pages: number[] = [];
    for (let p = from; p <= to && p <= pdfInfo.totalPages; p++) pages.push(p);
    return pages;
  }, [pdfInfo, pageMode, customFrom, customTo]);

  const canProcess = toolState === "ready" && selectedPages.length > 0 && !pageRangeError;

  // ── File handling ──────────────────────────────────────────────────────────

  const handleFiles = async (raw: FileList | File[]) => {
    const file = raw[0];
    if (!file) return;
    const err = validatePDFFile(file);
    if (err) { setErrorMessage(err); setToolState("error"); return; }

    setPdfInfo(null);
    setThumbnails([]);
    setOCRResult(null);
    setProgressEvents([]);
    setErrorMessage(null);
    setToolState("loading_thumbnails");
    setThumbProgress(0);
    abortRef.current = false;

    try {
      const pdfDoc = await loadPdfForRendering(file);
      const total = pdfDoc.numPages;
      setPdfInfo({ file, name: file.name, size: file.size, totalPages: total });
      setCustomTo(String(total));

      for (let i = 1; i <= total; i++) {
        if (abortRef.current) break;
        try {
          const dataUrl = await renderPageToDataURL(pdfDoc, i, 0.35); // Lower res for thumbnails
          setThumbnails((p) => [...p, { index: i - 1, dataUrl }]);
        } catch {
          const canvas = document.createElement("canvas");
          canvas.width = 80; canvas.height = 110;
          const ctx = canvas.getContext("2d");
          if (ctx) { ctx.fillStyle = "#F3F3F2"; ctx.fillRect(0, 0, 80, 110); }
          setThumbnails((p) => [...p, { index: i - 1, dataUrl: canvas.toDataURL() }]);
        }
        setThumbProgress(Math.round((i / total) * 100));
        await new Promise<void>((r) => setTimeout(r, 8)); // Let UI breathe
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

  // ── Drag-and-drop ──────────────────────────────────────────────────────────

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragOver(false);
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(true); };
  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsDragOver(false);
  };
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) handleFiles(e.target.files);
    e.target.value = "";
  };

  // ── Reset ──────────────────────────────────────────────────────────────────

  const handleRemoveFile = () => {
    abortRef.current = true;
    setPdfInfo(null); setThumbnails([]); setOCRResult(null);
    setProgressEvents([]); setToolState("idle"); setErrorMessage(null);
  };
  const handleReset = handleRemoveFile;
  const handleDismissError = () => {
    setErrorMessage(null);
    setToolState(pdfInfo ? "ready" : "idle");
  };

  // ── OCR processing ─────────────────────────────────────────────────────────

  const handleRunOCR = async () => {
    if (!pdfInfo || !canProcess) return;
    setToolState("processing");
    setCurrentProgress(0);
    setProgressEvents([]);
    setOCRResult(null);
    setErrorMessage(null);

    try {
      const result = await runOCR(
        pdfInfo.file,
        selectedPages,
        language,
        outputMode,
        enhancements,
        (event) => {
          setProgressEvents((prev) => [...prev, event]);
          setCurrentProgress(event.pct);
          const phaseLabels: Record<string, string> = {
            rendering: `Rendering page ${event.page}...`,
            ocr: `Running OCR on page ${event.page}...`,
            building: "Building output document...",
          };
          setCurrentPhaseLabel(phaseLabels[event.phase] ?? "Processing...");
        }
      );
      setOCRResult(result);
      setToolState("done");
      setPreviewPage(0);
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : "An unexpected error occurred during OCR.");
      setToolState("error");
    }
  };

  // ── Download ───────────────────────────────────────────────────────────────

  const handleDownload = () => {
    if (!ocrResult || !pdfInfo) return;
    const baseName = pdfInfo.name.replace(/\.pdf$/i, "");
    if (ocrResult.outputMode === "searchable-pdf" && ocrResult.pdfBytes) {
      downloadPDFBytes(ocrResult.pdfBytes, `${baseName}_searchable.pdf`);
    } else if (ocrResult.outputMode === "extract-text" && ocrResult.textContent) {
      downloadTextFile(ocrResult.textContent, `${baseName}_text.txt`);
    }
  };

  // ── Enhancement toggle helper ──────────────────────────────────────────────

  const setEnhancement = (key: keyof OCREnhancementOptions) => (v: boolean) => {
    setEnhancements((prev) => ({ ...prev, [key]: v }));
  };

  const isProcessing = toolState === "processing";

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="ws" data-empty={!pdfInfo}>
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" onChange={handleInputChange} className="hidden" aria-hidden />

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
                  disabled={isProcessing}
                  className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors disabled:opacity-50 flex-shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Options Section */}
              <div className="space-y-6">
                 {/* OCR Language */}
                 <div className="space-y-3">
                    <h3 className="text-[15px] font-semibold text-foreground flex items-center gap-2">
                      <Languages className="w-4 h-4 text-muted-foreground" /> Language
                    </h3>
                    <LanguageSelector value={language} onChange={setLanguage} disabled={isProcessing || toolState === "done"} />
                 </div>

                 {/* Page Selection */}
                 <div className="space-y-3">
                    <h3 className="text-[15px] font-semibold text-foreground flex items-center justify-between gap-2">
                       <div className="flex items-center gap-2">
                         <FileText className="w-4 h-4 text-muted-foreground" /> Pages
                       </div>
                       {selectedPages.length > 0 && (
                         <span className="text-[13px] font-semibold text-primary bg-accent px-2 py-0.5 rounded-full">
                           {selectedPages.length} selected
                         </span>
                       )}
                    </h3>
                    
                    <div className="flex gap-2">
                      {(["all", "custom"] as const).map((m) => (
                        <button
                          key={m}
                          onClick={() => setPageMode(m)}
                          disabled={isProcessing || toolState === "done"}
                          className={cn(
                            "flex-1 h-10 rounded-lg border text-[15px] font-semibold transition-all",
                            pageMode === m
                              ? "bg-primary text-white border-primary "
                              : "bg-card text-muted-foreground border-border hover:border-primary/50",
                            (isProcessing || toolState === "done") && "opacity-50 cursor-not-allowed"
                          )}
                        >
                          {m === "all" ? "All Pages" : "Custom"}
                        </button>
                      ))}
                    </div>

                    {pageMode === "custom" && (
                      <div className="flex items-center gap-3 animate-fade-in pt-1">
                        <div className="flex-1">
                          <input aria-label="First page"
                            type="number"
                            min={1}
                            max={pdfInfo.totalPages}
                            value={customFrom}
                            onChange={(e) => setCustomFrom(e.target.value)}
                            disabled={isProcessing || toolState === "done"}
                            placeholder="From"
                            className={cn(
                              "w-full h-11 px-3 border rounded-lg text-[15px] text-center font-semibold focus:outline-none transition-all",
                              pageRangeError
                                ? "border-red-400 bg-red-500/10 text-red-600"
                                : "border-input focus:border-primary focus:ring-2 focus:ring-primary/20"
                            )}
                          />
                        </div>
                        <div className="text-muted-foreground font-semibold">→</div>
                        <div className="flex-1">
                          <input aria-label="Last page"
                            type="number"
                            min={1}
                            max={pdfInfo.totalPages}
                            value={customTo}
                            onChange={(e) => setCustomTo(e.target.value)}
                            disabled={isProcessing || toolState === "done"}
                            placeholder="To"
                            className={cn(
                              "w-full h-11 px-3 border rounded-lg text-[15px] text-center font-semibold focus:outline-none transition-all",
                              pageRangeError
                                ? "border-red-400 bg-red-500/10 text-red-600"
                                : "border-input focus:border-primary focus:ring-2 focus:ring-primary/20"
                            )}
                          />
                        </div>
                      </div>
                    )}
                    {pageRangeError && (
                      <p className="text-[14px] font-medium text-red-500 flex items-center gap-1.5 animate-fade-in">
                        <AlertCircle className="w-3.5 h-3.5" /> {pageRangeError}
                      </p>
                    )}
                 </div>

                 {/* Output Mode */}
                 <div className="space-y-3">
                    <h3 className="text-[15px] font-semibold text-foreground flex items-center gap-2">
                       <FileDown className="w-4 h-4 text-muted-foreground" /> Output
                    </h3>
                    <div className="space-y-2">
                       {([
                         {
                           value: "searchable-pdf" as const,
                           label: "Searchable PDF",
                           desc: "Looks the same, but you can search and copy the words.",
                           icon: ScanText,
                           badge: "Recommended",
                         },
                         {
                           value: "extract-text" as const,
                           label: "Text only",
                           desc: "Just the words, as a text file.",
                           icon: FileText,
                           badge: null,
                         },
                       ]).map((opt) => (
                         <button
                           key={opt.value}
                           type="button"
                           disabled={isProcessing || toolState === "done"}
                           onClick={() => setOutputMode(opt.value)}
                           className={cn(
                             "w-full flex items-start gap-3 p-3.5 rounded-lg border text-left transition-all",
                             outputMode === opt.value
                               ? "border-primary bg-accent "
                               : "border-border bg-card hover:border-primary/40",
                             (isProcessing || toolState === "done") && "opacity-60 cursor-not-allowed"
                           )}
                         >
                           <div className={cn(
                             "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors",
                             outputMode === opt.value ? "bg-primary" : "bg-muted"
                           )}>
                             <opt.icon className={cn("w-4 h-4", outputMode === opt.value ? "text-white" : "text-muted-foreground")} />
                           </div>
                           <div className="flex-1 min-w-0">
                             <div className="flex items-center gap-2">
                               <span className={cn("text-[15px] font-semibold", outputMode === opt.value ? "text-primary" : "text-foreground")}>
                                 {opt.label}
                               </span>
                               {opt.badge && (
                                 <span className="text-[13px] font-semibold bg-primary text-white px-2 py-0.5 rounded-full">{opt.badge}</span>
                               )}
                             </div>
                             <p className="text-[14px] text-muted-foreground mt-1 leading-relaxed">{opt.desc}</p>
                           </div>
                         </button>
                       ))}
                    </div>
                 </div>

                 {/* Improve a poor scan */}
                 <div className="space-y-3">
                    <h3 className="text-[15px] font-semibold text-foreground flex items-center justify-between gap-2">
                       <div className="flex items-center gap-2">
                         <Wand2 className="w-4 h-4 text-muted-foreground" /> Improve a poor scan
                       </div>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <EnhancementToggle
                        label="Automatic"
                        description="Improve contrast"
                        checked={enhancements.autoEnhance}
                        onChange={setEnhancement("autoEnhance")}
                        disabled={isProcessing || toolState === "done"}
                        icon={Sparkles}
                      />
                      <EnhancementToggle
                        label="High Contrast"
                        description="Stretch histogram"
                        checked={enhancements.increaseContrast}
                        onChange={setEnhancement("increaseContrast")}
                        disabled={isProcessing || toolState === "done"}
                        icon={Zap}
                      />
                      <EnhancementToggle
                        label="Remove specks"
                        description="Clean dirty scans"
                        checked={enhancements.removeNoise}
                        onChange={setEnhancement("removeNoise")}
                        disabled={isProcessing || toolState === "done"}
                        icon={Shield}
                      />
                      <EnhancementToggle
                        label="Straighten"
                        description="Straighten pages"
                        checked={enhancements.deskew}
                        onChange={setEnhancement("deskew")}
                        disabled={isProcessing || toolState === "done"}
                        icon={Wand2}
                      />
                    </div>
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
              <p className="text-[17px] font-semibold text-foreground">Drop scanned PDF here</p>
            </div>
          </div>
        )}

        {/* Canvas Area */}
        <div className="ws-canvas custom-scrollbar p-4 md:p-8 flex flex-col">
           
           {!pdfInfo ? (
              <div className="flex-1 flex flex-col items-center justify-center">
                 <StartButton onClick={() => inputRef.current?.click()} title="Choose a scanned PDF" />
              </div>
           ) : toolState === "done" && ocrResult ? (
              <div className="flex-1 flex flex-col w-full max-w-4xl mx-auto space-y-6 animate-slide-up pb-8">
                 {/* Success Header */}
                 <div className="bg-card rounded-2xl border border-border p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 justify-between">
                    <div className="flex items-center gap-5">
                       <div className="w-16 h-16 bg-success-soft rounded-2xl flex items-center justify-center border border-success/20 ">
                         <CheckCircle2 className="w-8 h-8 text-success" />
                       </div>
                       <div>
                         <h2 className="text-[24px] font-semibold text-foreground mb-1">Your text is ready</h2>
                         <p className="text-[16px] text-muted-foreground">
                           Processed <strong className="text-foreground">{ocrResult.pages.length}</strong> {ocrResult.pages.length === 1 ? "page" : "pages"} successfully.
                         </p>
                       </div>
                    </div>
                    <ConfidenceBadge value={ocrResult.averageConfidence} />
                 </div>
                 
                 {/* Results Preview: Searchable PDF Viewer or Text Extractor */}
                 {ocrResult.outputMode === "searchable-pdf" ? (
                    <SearchablePDFViewer ocrResult={ocrResult} />
                 ) : (
                    <div className="bg-card rounded-2xl border border-border overflow-hidden flex flex-col">
                       <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted">
                          <h3 className="text-[16px] font-semibold text-foreground flex items-center gap-2">
                             <FileText className="w-4 h-4 text-primary" /> The text we found
                          </h3>
                          <div className="flex items-center gap-2">
                             <span className="text-[15px] font-semibold text-muted-foreground">Page</span>
                             <select aria-label="Page to show" 
                               className="h-11 px-2 border border-input rounded-lg text-[15px] font-semibold focus:outline-none focus:border-primary"
                               value={previewPage}
                               onChange={(e) => setPreviewPage(Number(e.target.value))}
                             >
                               {ocrResult.pages.map((p, i) => (
                                 <option key={i} value={i}>Page {i + 1}</option>
                               ))}
                             </select>
                          </div>
                       </div>
                       <div className="p-6 bg-muted/40 min-h-[300px]">
                          <textarea aria-label="Text found on this page"
                            readOnly
                            value={ocrResult.pages[previewPage]?.text || "No text detected."}
                            className="w-full h-64 p-4 border border-input rounded-lg font-mono text-[15px] leading-relaxed resize-none bg-card focus:outline-none"
                          />
                       </div>
                    </div>
                 )}
              </div>
           ) : (
              // Document Canvas / Thumbnails
              <div className="flex-1 w-full bg-card rounded-2xl border border-border overflow-hidden flex flex-col">
                 <div className="px-6 py-4 border-b border-border bg-muted flex items-center justify-between sticky top-0 z-10">
                    <h3 className="text-[16px] font-semibold text-foreground">Your pages</h3>
                    <div className="flex gap-2">
                       <span className="text-[15px] font-semibold text-muted-foreground bg-card px-3 py-1 rounded-full border border-border">
                         {thumbnails.length} / {pdfInfo.totalPages} Loaded
                       </span>
                    </div>
                 </div>
                 
                 <div className="p-6 overflow-y-auto custom-scrollbar flex-1 bg-muted/40">
                    <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4 sm:gap-6">
                      {thumbnails.map((thumb) => {
                        const pageNum = thumb.index + 1;
                        const inRange =
                          pageMode === "all" ||
                          (pageMode === "custom" &&
                            pageNum >= (parseInt(customFrom, 10) || 1) &&
                            pageNum <= (parseInt(customTo, 10) || pdfInfo.totalPages));
                        
                        return (
                          <div
                            key={thumb.index}
                            className={cn(
                              "relative flex flex-col items-center group transition-all duration-300",
                              inRange ? "opacity-100 scale-100" : "opacity-40 scale-95 grayscale"
                            )}
                          >
                            <div className={cn(
                              "relative w-full aspect-[1/1.4] bg-card border-2 rounded-lg  overflow-hidden transition-all duration-300",
                              inRange ? "border-primary ring-4 ring-primary/10 " : "border-border"
                            )}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={thumb.dataUrl}
                                alt={`Page ${pageNum}`}
                                draggable={false}
                                className="w-full h-full object-cover"
                              />
                              {inRange && (
                                <div className="absolute top-2 right-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center text-white scale-0  transition-transform">
                                  <CheckCircle2 className="w-4 h-4" />
                                </div>
                              )}
                            </div>
                            <span className="mt-3 text-[15px] font-semibold text-muted-foreground">Page {pageNum}</span>
                          </div>
                        );
                      })}
                      
                      {toolState === "loading_thumbnails" && thumbnails.length < pdfInfo.totalPages &&
                        Array.from({ length: Math.min(pdfInfo.totalPages - thumbnails.length, 12) }).map((_, i) => (
                          <div key={`sk-${i}`} className="flex flex-col items-center">
                            <div className="w-full aspect-[1/1.4] bg-muted rounded-lg border-2 border-transparent animate-pulse" />
                            <div className="w-12 h-4 bg-muted rounded mt-3 animate-pulse" />
                          </div>
                        ))}
                    </div>
                 </div>

                 {/* OCR Processing Overlay */}
                 {toolState === "processing" && (
                    <div className="absolute inset-0 z-20 bg-card/80 flex flex-col items-center justify-center rounded-2xl border border-primary/20">
                       <div className="w-24 h-24 relative mb-6">
                          <div className="absolute inset-0 bg-primary/20 rounded-full " />
                          <div className="relative w-full h-full bg-card rounded-full flex items-center justify-center shadow-pop border border-primary/30">
                            <ScanText className="w-10 h-10 text-primary animate-pulse" />
                          </div>
                       </div>
                       <h2 className="text-[28px] font-semibold text-foreground mb-2">{currentProgress}%</h2>
                       <p className="text-[18px] font-semibold text-primary mb-1">{currentPhaseLabel}</p>
                       <p className="text-[16px] text-muted-foreground">Please do not close this window.</p>
                    </div>
                 )}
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

          {/* Left Controls */}
          <div className="flex-1 max-w-md hidden md:block">
             {toolState === "processing" && (
                <div className="space-y-1.5 w-full pr-8 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <span className="text-[15px] font-semibold text-primary">
                      {currentPhaseLabel}
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary to-primary rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${currentProgress}%` }}
                    />
                  </div>
                </div>
             )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            {toolState === "done" ? (
              <>
                 <button
                   onClick={handleReset}
                   className="h-11 px-5 bg-card border border-border hover:bg-muted text-foreground rounded-lg font-semibold text-[16px] transition-colors flex items-center gap-2 w-full md:w-auto justify-center"
                 >
                   <RefreshCw className="w-4 h-4" />
                   Start over
                 </button>
                 <button
                   onClick={handleDownload}
                   className="flex-1 md:flex-none h-11 px-8 bg-primary hover:bg-primary-hover text-white rounded-lg font-semibold text-[16px] flex items-center justify-center gap-2 transition-colors w-full md:w-auto"
                 >
                   <Download className="w-4 h-4" />
                   {ocrResult?.outputMode === "searchable-pdf" ? "Download PDF" : "Download Text"}
                 </button>
              </>
            ) : (
              <button
                onClick={handleRunOCR}
                disabled={!canProcess || isProcessing}
                className={cn(
                  "flex-1 md:flex-none h-11 px-8 rounded-lg font-semibold text-[16px] flex items-center justify-center gap-2 transition-all w-full md:w-auto",
                  isProcessing
                    ? "bg-primary/80 text-white cursor-wait"
                    : !canProcess
                    ? "bg-muted text-muted-foreground cursor-not-allowed border border-border"
                    : "bg-primary hover:bg-primary-hover text-white  "
                )}
              >
                {toolState === "loading_thumbnails" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading...
                  </>
                ) : toolState === "processing" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Reading…
                  </>
                ) : (
                  <>
                    <ScanText className="w-4 h-4" />
                    Read the text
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
