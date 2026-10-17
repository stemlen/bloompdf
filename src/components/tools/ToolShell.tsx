"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ChevronRight, Star, Info,
  Combine, Scissors, Trash2, FileOutput, LayoutGrid, ScanLine,
  PackageMinus, Wrench, ScanText, Image as ImageIcon, FileText, Table, Globe,
  ImageDown, FileEdit, Monitor, Sheet, Archive, PenLine, RotateCw,
  Hash, Droplets, Crop, ClipboardList,
} from "lucide-react";
import type { Tool } from "@/lib/tools";
import { getCategoryById, getCategoryBgStyle } from "@/lib/categories";
import { useFavorites } from "@/lib/hooks/useFavorites";
import { useRecent } from "@/lib/hooks/useRecent";
import { MergePDFTool } from "./MergePDFTool";
import { CompressPDFTool } from "./CompressPDFTool";
import { ImageToPDFTool } from "./ImageToPDFTool";
import { SplitPDFTool } from "./SplitPDFTool";
import { RemovePagesTool } from "./RemovePagesTool";
import { RotatePDFTool } from "./RotatePDFTool";
import { ExtractPagesTool } from "./ExtractPagesTool";
import { OrganizePDFTool } from "./OrganizePDFTool";
import { AddPageNumbersTool } from "./AddPageNumbersTool";
import { AddWatermarkTool } from "./AddWatermarkTool";
import { CropPdfTool } from "./CropPdfTool";
import { ScanToPDFTool } from "./ScanToPDFTool";
import { HtmlToPdfTool } from "./HtmlToPdfTool";
import { PptxToPdfTool } from "./PptxToPdfTool";
import { WordToPdfTool } from "./WordToPdfTool";
import { ExcelToPdfTool } from "./ExcelToPdfTool";
import { OCRPDFTool } from "./OCRPDFTool";
import { RepairPDFTool } from "./RepairPDFTool";
import { FormsTool } from "./FormsTool";
import { MarkdownToPdfTool } from "./MarkdownToPdfTool";
import { TextToPdfTool } from "./TextToPdfTool";
import { ProtectPdfTool } from "./ProtectPdfTool";
import { UnlockPdfTool } from "./UnlockPdfTool";
import { PdfToImageTool } from "./PdfToImageTool";
import { PdfToOfficeTool } from "./PdfToOfficeTool";
import { PdfToPdfaTool } from "./PdfToPdfaTool";
import { ToolIcon } from "@/components/icons/ToolIcons";
import { cn } from "@/lib/utils";
import { Shield } from "@/components/art/Doodles";
import { ToolContext } from "./ToolContext";

/** Tools built on the shared kit, which lay out naturally on small screens. */
const FLOW_TOOLS = new Set([
  "compress-pdf", "protect-pdf", "unlock-pdf", "word-to-pdf", "powerpoint-to-pdf", "excel-to-pdf",
  "html-to-pdf", "text-to-pdf", "pdf-to-jpg", "pdf-to-word", "pdf-to-excel", "pdf-to-powerpoint", "pdf-to-pdfa", "pdf-forms",
]);

const iconMap: Record<string, LucideIcon> = {
  Combine, Scissors, Trash2, FileOutput, LayoutGrid, ScanLine,
  PackageMinus, Wrench, ScanText, Image: ImageIcon, FileText, Table, Globe,
  ImageDown, FileEdit, Monitor, Sheet, Archive, PenLine, RotateCw,
  Hash, Droplets, Crop, ClipboardList,
  PresentationIcon: Monitor,
};

interface ToolShellProps {
  tool: Tool;
}

export function ToolShell({ tool }: ToolShellProps) {
  const category = getCategoryById(tool.categoryId);
  const { isFavorite, toggle, mounted: favMounted } = useFavorites();
  const { addRecent } = useRecent();


  // Track this tool as recently used
  useEffect(() => {
    addRecent(tool.slug);
  }, [tool.slug, addRecent]);


  const Icon = iconMap[tool.icon] ?? FileText;
  const fav = isFavorite(tool.slug);

  const renderTool = () => {
    if (tool.slug === "merge-pdf") return <MergePDFTool />;
    if (tool.slug === "compress-pdf") return <CompressPDFTool />;
    if (tool.slug === "jpg-to-pdf") return <ImageToPDFTool />;
    if (tool.slug === "split-pdf") return <SplitPDFTool />;
    if (tool.slug === "remove-pages") return <RemovePagesTool />;
    if (tool.slug === "rotate-pdf") return <RotatePDFTool />;
    if (tool.slug === "extract-pages") return <ExtractPagesTool />;
    if (tool.slug === "organize-pdf") return <OrganizePDFTool />;
    if (tool.slug === "add-page-numbers") return <AddPageNumbersTool />;
    if (tool.slug === "add-watermark") return <AddWatermarkTool />;
    if (tool.slug === "crop-pdf") return <CropPdfTool />;
    if (tool.slug === "scan-to-pdf") return <ScanToPDFTool />;
    if (tool.slug === "html-to-pdf") return <HtmlToPdfTool />;
    if (tool.slug === "powerpoint-to-pdf") return <PptxToPdfTool />;
    if (tool.slug === "word-to-pdf") return <WordToPdfTool />;
    if (tool.slug === "excel-to-pdf") return <ExcelToPdfTool />;
    if (tool.slug === "ocr-pdf") return <OCRPDFTool />;
    if (tool.slug === "repair-pdf") return <RepairPDFTool />;
    if (tool.slug === "pdf-forms") return <FormsTool />;
    if (tool.slug === "markdown-to-pdf") return <MarkdownToPdfTool />;
    if (tool.slug === "text-to-pdf") return <TextToPdfTool />;
    if (tool.slug === "protect-pdf") return <ProtectPdfTool />;
    if (tool.slug === "unlock-pdf") return <UnlockPdfTool />;
    if (tool.slug === "pdf-to-jpg") return <PdfToImageTool />;
    if (tool.slug === "pdf-to-word") return <PdfToOfficeTool target="word" />;
    if (tool.slug === "pdf-to-excel") return <PdfToOfficeTool target="excel" />;
    if (tool.slug === "pdf-to-powerpoint") return <PdfToOfficeTool target="powerpoint" />;
    if (tool.slug === "pdf-to-pdfa") return <PdfToPdfaTool />;

    return (
      <div className="h-full flex items-center justify-center p-10 text-center text-[14px] text-muted-foreground">
        This tool is coming soon.
      </div>
    );
  };

  return (
    <div className="flex flex-col md:h-[calc(100vh-96px)] md:min-h-[640px] bg-card border border-border rounded-xl sm:rounded-[22px] md:overflow-hidden shadow-[0_20px_60px_-30px_rgba(0,0,0,0.25)]">
      <div className="relative min-h-[64px] border-b border-border flex items-center px-4 sm:px-6 py-2.5 gap-3 flex-shrink-0 bg-gradient-to-r from-muted/50 via-card to-card">
        <ToolIcon slug={tool.slug} size={40} />
        <div className="min-w-0 flex-1">
          <nav className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground font-bold uppercase tracking-wider" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-foreground transition-colors">Tools</Link>
            <ChevronRight className="w-2.5 h-2.5" />
            <Link href={`/#${tool.categoryId}`} className="hover:text-foreground transition-colors truncate">{category?.label}</Link>
          </nav>
          <h1 className="text-[16px] sm:text-[17px] font-extrabold text-foreground leading-tight tracking-tight truncate">{tool.name}</h1>
        </div>
        <span className="hidden md:inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[11.5px] font-semibold">
          <Shield size={14} /> Runs on your device
        </span>
        {favMounted && (
          <button
            onClick={() => toggle(tool.slug)}
            className={cn(
              "flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-semibold transition-all border",
              fav ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30" : "bg-card text-muted-foreground border-border hover:text-foreground"
            )}
            aria-label={fav ? "Remove from favorites" : "Add to favorites"}
            aria-pressed={fav}
          >
            <Star className={cn("w-3.5 h-3.5", fav && "fill-current")} />
            <span className="hidden sm:inline">{fav ? "Favorited" : "Favorite"}</span>
          </button>
        )}
      </div>
      <div className="flex-1 min-h-[70vh] md:min-h-0 md:overflow-hidden relative flex flex-col">
        <ToolContext.Provider value={tool}>
          {FLOW_TOOLS.has(tool.slug) ? (
            renderTool()
          ) : (
            // Older workspaces are built for a fixed-height frame, so give them one on phones too.
            <div className="h-[calc(100dvh-140px)] min-h-[620px] md:h-full md:min-h-0 flex flex-col">{renderTool()}</div>
          )}
        </ToolContext.Provider>
      </div>
    </div>
  );
}
