"use client";

import { useEffect, useRef, type ComponentType } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ChevronRight, Loader2, Star } from "lucide-react";
import type { Tool } from "@/lib/tools";
import { getCategoryById } from "@/lib/categories";
import { useFavorites } from "@/lib/hooks/useFavorites";
import { useRecent } from "@/lib/hooks/useRecent";
import { deliverHandoff } from "@/lib/handoff";
import { ToolIcon } from "@/components/icons/ToolIcons";
import { ToolContext } from "./ToolContext";
import { cn } from "@/lib/utils";

const Loading = () => (
  <div className="flex min-h-[420px] flex-1 items-center justify-center gap-3 bg-muted text-muted-foreground" role="status">
    <Loader2 className="h-5 w-5 animate-spin" /> Getting the tool ready…
  </div>
);

/** Each tool is its own download, so a page only loads the code it needs. */
const load = (get: () => Promise<ComponentType>) => dynamic(() => get().then((c) => ({ default: c })), { ssr: false, loading: Loading });

const office = (target: "word" | "excel" | "powerpoint") =>
  load(async () => {
    const { PdfToOfficeTool } = await import("./PdfToOfficeTool");
    const Tool = () => <PdfToOfficeTool target={target} />;
    return Tool;
  });

const TOOLS: Record<string, ComponentType> = {
  "merge-pdf": load(async () => (await import("./MergePDFTool")).MergePDFTool),
  "split-pdf": load(async () => (await import("./SplitPDFTool")).SplitPDFTool),
  "remove-pages": load(async () => (await import("./RemovePagesTool")).RemovePagesTool),
  "extract-pages": load(async () => (await import("./ExtractPagesTool")).ExtractPagesTool),
  "organize-pdf": load(async () => (await import("./OrganizePDFTool")).OrganizePDFTool),
  "scan-to-pdf": load(async () => (await import("./ScanToPDFTool")).ScanToPDFTool),
  "compress-pdf": load(async () => (await import("./CompressPDFTool")).CompressPDFTool),
  "repair-pdf": load(async () => (await import("./RepairPDFTool")).RepairPDFTool),
  "ocr-pdf": load(async () => (await import("./OCRPDFTool")).OCRPDFTool),
  "jpg-to-pdf": load(async () => (await import("./ImageToPDFTool")).ImageToPDFTool),
  "word-to-pdf": load(async () => (await import("./WordToPdfTool")).WordToPdfTool),
  "powerpoint-to-pdf": load(async () => (await import("./PptxToPdfTool")).PptxToPdfTool),
  "excel-to-pdf": load(async () => (await import("./ExcelToPdfTool")).ExcelToPdfTool),
  "html-to-pdf": load(async () => (await import("./HtmlToPdfTool")).HtmlToPdfTool),
  "markdown-to-pdf": load(async () => (await import("./MarkdownToPdfTool")).MarkdownToPdfTool),
  "text-to-pdf": load(async () => (await import("./TextToPdfTool")).TextToPdfTool),
  "pdf-to-jpg": load(async () => (await import("./PdfToImageTool")).PdfToImageTool),
  "pdf-to-word": office("word"),
  "pdf-to-excel": office("excel"),
  "pdf-to-powerpoint": office("powerpoint"),
  "pdf-to-pdfa": load(async () => (await import("./PdfToPdfaTool")).PdfToPdfaTool),
  "rotate-pdf": load(async () => (await import("./RotatePDFTool")).RotatePDFTool),
  "add-page-numbers": load(async () => (await import("./AddPageNumbersTool")).AddPageNumbersTool),
  "add-watermark": load(async () => (await import("./AddWatermarkTool")).AddWatermarkTool),
  "crop-pdf": load(async () => (await import("./CropPdfTool")).CropPdfTool),
  "pdf-forms": load(async () => (await import("./FormsTool")).FormsTool),
  "protect-pdf": load(async () => (await import("./ProtectPdfTool")).ProtectPdfTool),
  "unlock-pdf": load(async () => (await import("./UnlockPdfTool")).UnlockPdfTool),
};

export function ToolShell({ tool }: { tool: Tool }) {
  const category = getCategoryById(tool.categoryId);
  const { isFavorite, toggle, mounted } = useFavorites();
  const { addRecent } = useRecent();
  const frame = useRef<HTMLDivElement>(null);
  const saved = isFavorite(tool.slug);
  const Component = TOOLS[tool.slug];

  useEffect(() => {
    addRecent(tool.slug);
  }, [tool.slug, addRecent]);

  // Files chosen on the home page (or carried over from another tool).
  useEffect(() => (frame.current ? deliverHandoff(frame.current) : undefined), [tool.slug]);

  return (
    <>
      <div className="flex items-start gap-4 pb-5 pt-6 sm:pt-8">
        <ToolIcon slug={tool.slug} size={52} className="mt-1 hidden flex-shrink-0 sm:block" />
        <div className="min-w-0 flex-1">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[15px] text-muted-foreground">
            <Link href="/#tools" className="hover:text-foreground hover:underline underline-offset-4">
              All tools
            </Link>
            <ChevronRight className="h-4 w-4" aria-hidden />
            <Link href={`/#${tool.categoryId}`} className="truncate hover:text-foreground hover:underline underline-offset-4">
              {category?.label}
            </Link>
          </nav>
          <h1 className="text-[1.75rem] font-bold leading-tight tracking-[-0.015em] sm:text-[2rem]">{tool.name}</h1>
          <p className="text-[17px] text-muted-foreground">{tool.description}</p>
        </div>
        {mounted && (
          <button
            type="button"
            onClick={() => toggle(tool.slug)}
            aria-pressed={saved}
            aria-label={saved ? "Remove from your tools" : "Save to your tools"}
            title={saved ? "Remove from your tools" : "Save to your tools"}
            className="flex h-11 flex-shrink-0 items-center gap-2 rounded-lg px-3 text-[16px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Star className={cn("h-5 w-5", saved && "fill-primary text-primary")} />
            <span className="hidden sm:inline">{saved ? "Saved" : "Save"}</span>
          </button>
        )}
      </div>

      <div ref={frame} data-testid="tool-frame" className="flex flex-col rounded-2xl border border-border md:h-[calc(100vh-230px)] md:min-h-[600px] md:overflow-hidden">
        <ToolContext.Provider value={tool}>{Component ? <Component /> : null}</ToolContext.Provider>
      </div>
    </>
  );
}
