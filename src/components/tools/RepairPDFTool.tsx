"use client";
import { StartButton } from "./kit";

import { useState, useCallback, useRef, useEffect } from "react";
import {
  X,
  Upload,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  FileText,
  Wrench,
  Shield,
  Activity,
  FileSearch,
  Zap,
  
  AlertTriangle,
  Info,
  ChevronDown,
  ChevronUp,
  FileDown,
} from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";
import {
  analyseAndRepairPDF,
  analysePDF,
  downloadPDFBytes,
  downloadReportText,
  DEFAULT_REPAIR_OPTIONS,
  type RepairOptions,
  type RepairMode,
  type HealthAnalysis,
  type RepairResult,
  type RepairProgressEvent,
  type PDFIssue,
} from "@/lib/repairPdf";

// ─── Types ────────────────────────────────────────────────────────────────────

type ToolState =
  | "idle"
  | "analysing"
  | "ready"
  | "repairing"
  | "done"
  | "error";

// ─── Sub-components ───────────────────────────────────────────────────────────

function HealthScoreRing({ score }: { score: number }) {
  const radius = 60;
  const stroke = 10;
  const normalised = radius - stroke / 2;
  const circumference = 2 * Math.PI * normalised;
  const progress = circumference - (score / 100) * circumference;

  const color =
    score >= 90 ? "var(--success)"
    : score >= 50 ? "var(--foreground)"
    : "var(--destructive)";

  const label =
    score >= 90 ? "Excellent"
    : score >= 70 ? "Good"
    : score >= 50 ? "Fair"
    : "Poor";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-36 h-36 flex items-center justify-center">
        <svg className="w-36 h-36 -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r={normalised} fill="none" stroke="var(--border)" strokeWidth={stroke} />
          <circle
            cx="60" cy="60" r={normalised}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={progress}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 0.8s ease-out" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[32px] font-semibold tabular-nums leading-none" style={{ color }}>
            {score}
          </span>
          <span className="text-[16px] text-muted-foreground font-semibold leading-none mt-1">/100</span>
        </div>
      </div>
      <span className="text-[18px] font-semibold" style={{ color }}>{label}</span>
    </div>
  );
}

function IssueBadge({ issue }: { issue: PDFIssue }) {
  const styles = {
    critical: "bg-accent text-primary border-primary/30",
    warning:  "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-[#FDE68A]",
    info:     "bg-accent text-primary border-primary/30",
  };
  const icons = {
    critical: <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />,
    warning:  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />,
    info:     <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />,
  };
  return (
    <div className={cn("flex items-start gap-3 p-4 rounded-lg border", styles[issue.severity])}>
      {icons[issue.severity]}
      <div className="min-w-0">
        <p className="font-semibold text-[16px] leading-snug">{issue.title}</p>
        <p className="text-[15px] opacity-90 mt-1 leading-relaxed">{issue.description}</p>
      </div>
      {issue.fixable && (
        <span className="ml-auto flex-shrink-0 text-[14px] font-semibold bg-current/10 px-2 py-1 rounded-md self-start">
          Fixable
        </span>
      )}
    </div>
  );
}

function OptionToggle({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "flex items-start gap-3 p-3 rounded-lg border text-left transition-all w-full",
        checked ? "border-primary/40 bg-accent" : "border-border bg-card hover:border-primary/30",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      <div className={cn(
        "w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all",
        checked ? "bg-primary border-primary" : "border-border bg-card"
      )}>
        {checked && (
          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 12 12">
            <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <span className={cn("text-[15px] font-semibold leading-snug block", checked ? "text-primary" : "text-foreground")}>{label}</span>
        {description && (
          <span className="text-[14px] text-muted-foreground mt-1 leading-relaxed block">{description}</span>
        )}
      </div>
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function RepairPDFTool() {
  // ── State ──────────────────────────────────────────────────────────────────
  const [toolState, setToolState] = useState<ToolState>("idle");
  const [isDragOver, setIsDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Analysis
  const [analysis, setAnalysis] = useState<HealthAnalysis | null>(null);

  // Repair result
  const [result, setResult] = useState<RepairResult | null>(null);

  // Progress
  const [progressEvent, setProgressEvent] = useState<RepairProgressEvent | null>(null);

  // Options
  const [options, setOptions] = useState<RepairOptions>({ ...DEFAULT_REPAIR_OPTIONS });

  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef(false);

  useEffect(() => () => { abortRef.current = true; }, []);

  const setOption = <K extends keyof RepairOptions>(key: K) =>
    (value: RepairOptions[K]) => setOptions((prev) => ({ ...prev, [key]: value }));

  // ── File handling ──────────────────────────────────────────────────────────

  const handleFiles = useCallback(async (raw: FileList | File[]) => {
    const f = raw[0];
    if (!f) return;

    if (!f.name.toLowerCase().endsWith(".pdf") && f.type !== "application/pdf") {
      setErrorMessage("Please upload a PDF file.");
      setToolState("error");
      return;
    }
    if (f.size > 100 * 1024 * 1024) {
      setErrorMessage("File is larger than the 100 MB limit.");
      setToolState("error");
      return;
    }

    setFile(f);
    setAnalysis(null);
    setResult(null);
    setErrorMessage(null);
    setToolState("analysing");
    setProgressEvent(null);
    abortRef.current = false;

    try {
      const res = await analysePDF(f, (ev) => {
        if (!abortRef.current) setProgressEvent(ev);
      });
      if (!abortRef.current) {
        setAnalysis(res);
        setToolState("ready");
      }
    } catch (e) {
      if (!abortRef.current) {
        setErrorMessage(e instanceof Error ? e.message : "Analysis failed.");
        setToolState("error");
      }
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(true); };
  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsDragOver(false);
  };
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) handleFiles(e.target.files);
    e.target.value = "";
  };

  // ── Reset ──────────────────────────────────────────────────────────────────

  const handleReset = () => {
    abortRef.current = true;
    setFile(null);
    setAnalysis(null);
    setResult(null);
    setErrorMessage(null);
    setProgressEvent(null);
    setToolState("idle");
  };
  
  const handleDismissError = () => {
    setErrorMessage(null);
    setToolState(analysis ? "ready" : "idle");
  };

  // ── Repair ─────────────────────────────────────────────────────────────────

  const handleRepair = async () => {
    if (!file || toolState === "repairing") return;

    setToolState("repairing");
    setResult(null);
    setErrorMessage(null);
    setProgressEvent(null);
    abortRef.current = false;

    try {
      const res = await analyseAndRepairPDF(file, options, (ev) => {
        if (!abortRef.current) setProgressEvent(ev);
      });
      if (!abortRef.current) {
        setResult(res);
        setAnalysis(res.analysis);
        setToolState("done");
      }
    } catch (e) {
      if (!abortRef.current) {
        setErrorMessage(e instanceof Error ? e.message : "Repair failed unexpectedly.");
        setToolState("error");
      }
    }
  };

  // ── Downloads ──────────────────────────────────────────────────────────────

  const handleDownloadPDF = () => {
    if (!result || !file) return;
    const name = file.name.replace(/\.pdf$/i, "_repaired.pdf");
    downloadPDFBytes(result.pdfBytes, name);
  };

  const handleDownloadReport = () => {
    if (!result || !file) return;
    const name = file.name.replace(/\.pdf$/i, "_repair_report.txt");
    downloadReportText(result.reportText, name);
  };

  // ── Derived ────────────────────────────────────────────────────────────────

  const isProcessing = toolState === "analysing" || toolState === "repairing";
  const canRepair = toolState === "ready" && !!analysis;

  const phaseLabel: Record<string, string> = {
    analysing:  "Analysing",
    repairing:  "Repairing",
    optimising: "Optimising",
    finalising: "Finalising",
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="ws" data-empty={!file}>
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" onChange={handleInputChange} className="hidden" aria-hidden />

      {/* ── Left Panel: Sidebar ────────────────────────────────────────────── */}
      <div className="ws-panel">

        <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col">
          {file && (
            <div className="p-5 flex flex-col gap-6">
              {/* File Info */}
              <div className="flex items-center justify-between p-3 bg-muted border border-border rounded-lg ">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileText className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-foreground truncate">{file.name}</p>
                    <p className="text-[14px] text-muted-foreground flex items-center gap-1.5">
                      {formatFileSize(file.size)} 
                      {analysis?.pageCount != null && (
                        <>
                          <span className="text-muted-foreground/50">•</span> 
                          {analysis.pageCount} pages
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <button aria-label="Remove file"
                  onClick={handleReset}
                  disabled={isProcessing}
                  className="w-9 h-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors disabled:opacity-50 flex-shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Settings (Only show when ready or repairing or done) */}
              {toolState !== "analysing" && (
                <div className="space-y-6">
                   {/* How thorough? */}
                   <div className="space-y-3">
                      <h3 className="text-[15px] font-semibold text-foreground flex items-center gap-2">
                        <Zap className="w-4 h-4 text-muted-foreground" /> How thorough?
                      </h3>
                      <div className="space-y-2">
                         {([
                           {
                             value: "quick" as RepairMode,
                             label: "Quick repair",
                             desc: "Rebuilds the file and keeps the text. Try this first.",
                             badge: "Recommended",
                           },
                           {
                             value: "deep" as RepairMode,
                             label: "Thorough repair",
                             desc: "Saves each page as a picture. Use it if the quick repair doesn't work.",
                             badge: null,
                           },
                         ]).map((opt) => (
                           <button
                             key={opt.value}
                             type="button"
                             disabled={isProcessing || toolState === "done"}
                             onClick={() => setOption("mode")(opt.value)}
                             className={cn(
                               "w-full flex items-start gap-3 p-3.5 rounded-lg border text-left transition-all",
                               options.mode === opt.value
                                 ? "border-primary bg-accent "
                                 : "border-border bg-card hover:border-primary/40",
                               (isProcessing || toolState === "done") && "opacity-60 cursor-not-allowed"
                             )}
                           >
                             <div className={cn(
                               "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors",
                               options.mode === opt.value ? "bg-primary" : "bg-muted"
                             )}>
                               <Wrench className={cn("w-4 h-4", options.mode === opt.value ? "text-white" : "text-muted-foreground")} />
                             </div>
                             <div className="flex-1 min-w-0">
                               <div className="flex items-center gap-2">
                                 <span className={cn("text-[15px] font-semibold", options.mode === opt.value ? "text-primary" : "text-foreground")}>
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

                   {/* Repair Options */}
                   <details>
                      <summary className="cursor-pointer text-[16px] font-semibold text-muted-foreground hover:text-foreground">Technical options</summary>
                      <div className="mt-3 space-y-2">
                         <OptionToggle label="Fix corrupted structure"
                           description="Rebuild document catalog and hierarchy"
                           checked={options.fixStructure} onChange={setOption("fixStructure")} disabled={isProcessing || toolState === "done"} />
                         <OptionToggle label="Rebuild XRef table"
                           description="Regenerate cross-reference entries"
                           checked={options.rebuildXref} onChange={setOption("rebuildXref")} disabled={isProcessing || toolState === "done"} />
                         <OptionToggle label="Recover readable pages"
                           description="Copy recoverable pages into new document"
                           checked={options.recoverPages} onChange={setOption("recoverPages")} disabled={isProcessing || toolState === "done"} />
                         <OptionToggle label="Optimise repaired file"
                           description="Use streams to reduce output size"
                           checked={options.optimizeOutput} onChange={setOption("optimizeOutput")} disabled={isProcessing || toolState === "done"} />
                      </div>
                   </details>

                   {/* Recovery Settings */}
                   <div className="space-y-3">
                      <h3 className="text-[15px] font-semibold text-foreground flex items-center gap-2">
                         <Shield className="w-4 h-4 text-muted-foreground" /> Recovery
                      </h3>
                      <div className="space-y-2">
                         <OptionToggle label="Preserve original quality"
                           description="Higher resolution rendering"
                           checked={options.preserveQuality} onChange={setOption("preserveQuality")} disabled={isProcessing || toolState === "done"} />
                         <OptionToggle label="Maximum page recovery"
                           description="Try harder to recover, lower quality"
                           checked={options.maximizePageRecovery} onChange={setOption("maximizePageRecovery")} disabled={isProcessing || toolState === "done"} />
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
              <p className="text-[17px] font-semibold text-foreground">Drop damaged PDF here</p>
            </div>
          </div>
        )}

        {/* Canvas Area */}
        <div tabIndex={0} role="region" aria-label="What we found" className="ws-canvas custom-scrollbar p-6 md:p-10 flex flex-col">
           
           {!file ? (
              <div className="flex-1 flex flex-col items-center justify-center">
                 <StartButton onClick={() => inputRef.current?.click()} title="Choose the PDF that won't open" note="We'll check what's wrong with it first." />
              </div>
           ) : toolState === "analysing" && !analysis ? (
              <div className="flex-1 flex flex-col items-center justify-center animate-fade-in">
                 <div className="w-20 h-20 bg-card rounded-2xl flex items-center justify-center border border-border mb-6 relative">
                    <FileSearch className="w-8 h-8 text-primary" />
                    <div className="absolute -inset-2 border-4 border-primary/20 rounded-full " />
                 </div>
                 <h2 className="text-[24px] font-semibold text-foreground mb-2">Checking your PDF…</h2>
                 <p className="text-muted-foreground text-[17px] mb-8">{progressEvent?.step ?? "Reading file structure"}</p>
                 <div className="w-full max-w-sm h-2 bg-border rounded-full overflow-hidden ">
                   <div
                     className="h-full bg-gradient-to-r from-primary to-primary rounded-full transition-all duration-300 ease-out"
                     style={{ width: `${progressEvent?.pct ?? 5}%` }}
                   />
                 </div>
              </div>
           ) : analysis && (
              <div className="w-full max-w-3xl mx-auto space-y-8 pb-8 animate-slide-up">
                 {/* Top Level Health Summary */}
                 <div className="bg-card rounded-2xl border border-border p-8 flex flex-col md:flex-row items-center gap-8 lg:gap-12">
                    <HealthScoreRing score={analysis.healthScore} />
                    
                    <div className="flex-1 space-y-4 text-center md:text-left">
                       <div>
                          <h2 className="text-[24px] font-semibold text-foreground mb-1">What we found</h2>
                          <p className="text-[16px] text-muted-foreground">We found {analysis.issues.length} {analysis.issues.length === 1 ? "issue" : "issues"} in your document.</p>
                       </div>
                       
                       <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
                          <div className="px-4 py-2 rounded-lg bg-muted border border-border">
                             <p className="text-[14px] font-semibold text-muted-foreground mb-0.5">Our advice</p>
                             <p className="text-[16px] font-semibold text-foreground">{analysis.repairabilityStatus}</p>
                          </div>
                          <div className={cn(
                             "px-4 py-2 rounded-lg border",
                             analysis.recoveryProbability === "High" ? "bg-success-soft border-success/30" 
                             : analysis.recoveryProbability === "Medium" ? "bg-amber-500/10 border-amber-600/30"
                             : "bg-accent border-primary/30"
                          )}>
                             <p className={cn(
                               "text-[14px] font-semibold mb-0.5",
                               analysis.recoveryProbability === "High" ? "text-success" 
                               : analysis.recoveryProbability === "Medium" ? "text-amber-700 dark:text-amber-400"
                               : "text-primary"
                             )}>Chance of rescuing it</p>
                             <p className={cn(
                               "text-[16px] font-semibold",
                               analysis.recoveryProbability === "High" ? "text-success" 
                               : analysis.recoveryProbability === "Medium" ? "text-amber-700 dark:text-amber-400"
                               : "text-primary"
                             )}>{analysis.recoveryProbability}</p>
                          </div>
                       </div>
                    </div>
                 </div>

                 {/* Structural Flags Grid */}
                 <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                   {[
                     { label: "File start",    ok: analysis.hasValidHeader },
                     { label: "File ending",    ok: analysis.hasValidEOF },
                     { label: "Page index",    ok: analysis.hasXref },
                     { label: "File summary",  ok: analysis.hasTrailer },
                     { label: "Metadata",      ok: analysis.metadataIntact },
                     { label: "Encryption",    ok: !analysis.hasEncryption, neutralFalse: true },
                   ].map(({ label, ok, neutralFalse }) => (
                     <div key={label} className="bg-card rounded-lg border border-border p-4 flex items-center gap-3">
                       <div className={cn(
                         "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ",
                         ok ? "bg-success-soft text-success" : neutralFalse ? "bg-amber-500/10 text-amber-700 dark:text-amber-400" : "bg-accent text-primary"
                       )}>
                         {ok
                           ? <CheckCircle2 className="w-5 h-5" />
                           : neutralFalse
                             ? <AlertTriangle className="w-5 h-5" />
                             : <X className="w-5 h-5" />}
                       </div>
                       <span className="text-[15px] font-semibold text-foreground">{label}</span>
                     </div>
                   ))}
                 </div>

                 {/* Issues List */}
                 {analysis.issues.length > 0 ? (
                   <div className="space-y-4">
                     <h3 className="text-[18px] font-semibold text-foreground flex items-center gap-2">
                       <AlertTriangle className="w-5 h-5 text-primary" />
                       Details
                     </h3>
                     <div className="grid gap-3">
                       {analysis.issues.map((issue) => (
                         <IssueBadge key={issue.id} issue={issue} />
                       ))}
                     </div>
                   </div>
                 ) : (
                   <div className="flex flex-col items-center justify-center p-8 bg-card rounded-2xl border border-border text-center">
                     <div className="w-12 h-12 bg-success-soft rounded-full flex items-center justify-center mb-3">
                        <CheckCircle2 className="w-6 h-6 text-success" />
                     </div>
                     <p className="text-[18px] font-semibold text-foreground">No major structural issues detected</p>
                     <p className="text-[16px] text-muted-foreground mt-1">The file appears healthy, but running a repair can still clean and normalize its structure.</p>
                   </div>
                 )}

                 {/* Results Overaly */}
                 {toolState === "done" && result && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 animate-fade-in">
                       <div className="w-full max-w-md bg-card rounded-2xl overflow-hidden animate-slide-up flex flex-col">
                          <div className="p-8 flex flex-col items-center text-center border-b border-border bg-gradient-to-b from-emerald-500/10 to-card">
                             <div className="w-20 h-20 bg-card rounded-full flex items-center justify-center mb-4 border border-success/20">
                                <CheckCircle2 className="w-10 h-10 text-success" />
                             </div>
                             <h2 className="text-[24px] font-semibold text-foreground mb-2">Your PDF is repaired</h2>
                             <p className="text-[17px] text-muted-foreground">
                               Recovered <strong className="text-foreground">{result.pagesRecovered}</strong> of {result.totalPagesAttempted} pages
                             </p>
                          </div>
                          
                          <div className="p-6 overflow-y-auto max-h-[300px] custom-scrollbar bg-muted">
                             <h4 className="text-[15px] font-semibold text-muted-foreground mb-3">What we did</h4>
                             <div className="space-y-3">
                               {result.repairActions.map((action, i) => (
                                 <div key={i} className="flex items-start gap-2.5">
                                   <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                                   <p className="text-[15px] font-medium text-foreground">{action}</p>
                                 </div>
                               ))}
                               {result.warnings.map((w, i) => (
                                 <div key={i} className="flex items-start gap-2.5">
                                   <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                                   <p className="text-[15px] font-medium text-muted-foreground">{w}</p>
                                 </div>
                               ))}
                             </div>
                          </div>

                          <div className="p-6 bg-card flex flex-col gap-3">
                             <button
                               onClick={handleDownloadPDF}
                               className="w-full h-12 bg-primary hover:bg-primary-hover text-white rounded-lg font-semibold text-[17px] flex items-center justify-center gap-2 transition-colors "
                             >
                               <Download className="w-5 h-5" />
                               Download PDF
                             </button>
                             <div className="flex gap-3">
                               <button
                                 onClick={handleDownloadReport}
                                 className="flex-1 h-11 bg-card border border-border hover:bg-muted text-foreground rounded-lg font-semibold text-[15px] flex items-center justify-center gap-2 transition-colors"
                               >
                                 <FileDown className="w-4 h-4" />
                                 Report
                               </button>
                               <button
                                 onClick={handleReset}
                                 className="flex-1 h-11 bg-card border border-border hover:bg-muted text-foreground rounded-lg font-semibold text-[15px] flex items-center justify-center gap-2 transition-colors"
                               >
                                 <RefreshCw className="w-4 h-4" />
                                 Close
                               </button>
                             </div>
                          </div>
                       </div>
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

          {/* Left Controls (Progress Bar if repairing) */}
          <div className="flex-1 max-w-md hidden md:block">
             {toolState === "repairing" && progressEvent && (
                <div className="space-y-1.5 w-full pr-8 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <span className="text-[15px] font-semibold text-muted-foreground">
                      {phaseLabel[progressEvent.phase] ?? "Processing"}...
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-300 ease-out"
                      style={{ width: `${progressEvent.pct}%` }}
                    />
                  </div>
                </div>
             )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3 w-full md:w-auto">
             <button
               onClick={handleRepair}
               disabled={!canRepair || isProcessing}
               className={cn(
                 "flex-1 md:flex-none h-11 px-8 rounded-lg font-semibold text-[16px] flex items-center justify-center gap-2 transition-all w-full md:w-auto",
                 isProcessing
                   ? "bg-primary/80 text-white cursor-wait"
                   : !canRepair
                   ? "bg-muted text-muted-foreground cursor-not-allowed border border-border"
                   : "bg-primary hover:bg-primary-hover text-white  "
               )}
             >
               {toolState === "repairing" ? (
                 <>
                   <Loader2 className="w-4 h-4 animate-spin" />
                   Repairing…
                 </>
               ) : (
                 <>
                   <Wrench className="w-4 h-4" />
                   Repair PDF
                 </>
               )}
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}
