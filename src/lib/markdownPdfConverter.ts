/**
 * markdownPdfConverter.ts
 * 100% Client-side Markdown to PDF conversion using pdf-lib, Mermaid SVG rendering,
 * and high-DPI canvas rendering. Runs entirely in the browser with zero server dependencies.
 */

import { renderHtmlToPdf } from "./htmlRender";
import {
  renderMarkdownToHtml,
  getThemeStyles,
  type MarkdownTheme,
  type PageFormat,
  type PageOrientation,
  type PageMargin,
} from "./markdownStyles";
import { renderMermaidInElement } from "./mermaidRenderer";

// ─── Types & Options ────────────────────────────────────────────────────────

export interface MarkdownPdfOptions {
  theme?: MarkdownTheme;
  pageSize?: PageFormat;
  orientation?: PageOrientation;
  margins?: PageMargin;
  fontSize?: "small" | "medium" | "large";
  showPageNumbers?: boolean;
  headerTitle?: string;
  onProgress?: (progress: number, stage: string) => void;
}

const MARGIN_PT: Record<PageMargin, number> = {
  none: 0,
  small: 28.35,   // ~10 mm
  medium: 56.7,   // ~20 mm
  large: 85.05,   // ~30 mm
};

// ─── Helper: Wait for images to load inside DOM element ──────────────────────

async function waitForImages(element: HTMLElement): Promise<void> {
  const images = Array.from(element.querySelectorAll("img"));
  if (images.length === 0) return;

  const promises = images.map((img) => {
    if (img.complete) return Promise.resolve();
    return new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve(); // continue even if an image fails
    });
  });

  await Promise.all(promises);
}

// ─── Main Conversion Function ───────────────────────────────────────────────

export async function convertMarkdownToPdfBlob(
  markdown: string,
  options: MarkdownPdfOptions = {}
): Promise<Blob> {
  const {
    theme = "github",
    pageSize = "A4",
    orientation = "portrait",
    margins = "medium",
    fontSize = "medium",
    showPageNumbers = true,
    headerTitle = "",
    onProgress,
  } = options;

  onProgress?.(8, "Parsing markdown...");
  const htmlContent = renderMarkdownToHtml(markdown);
  const themeCss = getThemeStyles(theme, fontSize);
  const bgColor = theme === "obsidian" ? "#0a0b0e" : theme === "crimson" ? "#fcfbf9" : "#ffffff";

  // Diagrams are rendered to SVG in the live page first, then the finished
  // HTML is paginated by the shared renderer (line-safe page breaks + text layer).
  const container = document.createElement("div");
  container.className = "markdown-container";
  Object.assign(container.style, { position: "fixed", left: "-99999px", top: "0", width: "800px" });
  container.innerHTML = `<div class="markdown-body">${htmlContent}</div>`;
  document.body.appendChild(container);
  let body = htmlContent;
  try {
    onProgress?.(15, "Rendering diagrams...");
    await renderMermaidInElement(container, theme);
    await waitForImages(container);
    body = (container.querySelector(".markdown-body") as HTMLElement | null)?.innerHTML ?? htmlContent;
  } catch (e) {
    console.warn("Diagram rendering skipped:", e);
  } finally {
    container.remove();
  }

  const bytes = await renderHtmlToPdf(`<div class="markdown-container"><div class="markdown-body">${body}</div></div>`, {
    css: `${themeCss}
      .markdown-container, .markdown-body { width: 100% !important; max-width: none !important; padding: 0 !important; margin: 0 !important; box-shadow: none !important; border: 0 !important; background: ${bgColor} !important; }
      pre, table, blockquote, img, .mermaid-diagram-container, .code-block-wrapper { break-inside: avoid; }`,
    pageSize,
    orientation,
    marginPt: MARGIN_PT[margins] ?? MARGIN_PT.medium,
    pageNumbers: showPageNumbers,
    background: bgColor,
    header: headerTitle || undefined,
    title: headerTitle || "Markdown document",
    onProgress: (pct, stage) => onProgress?.(20 + pct * 0.78, stage ?? ""),
  });
  onProgress?.(100, "Done!");
  return new Blob([bytes.slice().buffer], { type: "application/pdf" });
}

// ─── Browser Native Print / Save Vector PDF ─────────────────────────────────

export async function printMarkdownDocument(
  markdown: string,
  options: MarkdownPdfOptions = {}
): Promise<void> {
  const {
    theme = "github",
    pageSize = "A4",
    orientation = "portrait",
    margins = "medium",
    fontSize = "medium",
    headerTitle = "Markdown Document",
  } = options;

  const htmlContent = renderMarkdownToHtml(markdown);
  const themeCss = getThemeStyles(theme, fontSize);
  const marginInch = margins === "none" ? "0.3in" : margins === "small" ? "0.5in" : margins === "large" ? "1.5in" : "1.0in";

  // Pre-render Mermaid diagrams in a temporary offscreen element
  const tempDiv = document.createElement("div");
  tempDiv.className = "markdown-container";
  tempDiv.style.position = "fixed";
  tempDiv.style.left = "-9999px";
  tempDiv.style.top = "0";
  tempDiv.innerHTML = `<div class="markdown-body">${htmlContent}</div>`;
  document.body.appendChild(tempDiv);
  
  try {
    await renderMermaidInElement(tempDiv, theme);
    await waitForImages(tempDiv);
  } catch (e) {
    console.warn("Diagram pre-render warning:", e);
  }

  const finalBodyHtml = (tempDiv.querySelector(".markdown-body") as HTMLElement)?.innerHTML || htmlContent;
  if (tempDiv.parentNode) {
    tempDiv.parentNode.removeChild(tempDiv);
  }

  const printHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(headerTitle)}</title>
  <style>
    @page {
      size: ${pageSize} ${orientation};
      margin: ${marginInch};
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff !important;
      color: #111111 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    ${themeCss}
    .markdown-body {
      background: transparent !important;
      width: 100% !important;
      padding: 0 !important;
      margin: 0 !important;
    }
    .mermaid-svg-wrapper svg {
      max-width: 100% !important;
      height: auto !important;
    }
    .code-block-wrapper,
    .mermaid-diagram-container,
    table,
    blockquote,
    img {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
    }
    h1, h2, h3, h4, h5, h6 {
      page-break-after: avoid !important;
      break-after: avoid !important;
    }
  </style>
</head>
<body class="markdown-container">
  <div class="markdown-body">
    ${finalBodyHtml}
  </div>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.zIndex = "-1000";

  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;

  doc.open();
  doc.write(printHtml);
  doc.close();

  iframe.contentWindow?.focus();
  setTimeout(() => {
    try {
      iframe.contentWindow?.print();
    } catch (err) {
      console.error("Print error:", err);
    }
    setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 1500);
  }, 400);
}

// ─── Helper: Trigger File Download ──────────────────────────────────────────

export function downloadPdfBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
