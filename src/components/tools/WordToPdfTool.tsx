"use client";

import { useState } from "react";
import { FileText } from "lucide-react";
import { docxToHtml } from "@/lib/officeToHtml";
import { renderHtmlToPdf, type PageSizeName } from "@/lib/htmlRender";
import { baseName, bytesToBlob, MIME } from "@/lib/fileUtils";
import {
  FileRow, Notice, Panel, PdfThumbs, PrimaryButton, ProgressCard, ReadyCard, ResultCard, Section,
  Segmented, Stage, Toggle, UploadZone, Workspace, useJob, PanelIntro,
} from "./kit";

type SizeChoice = "document" | PageSizeName;

export function WordToPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [size, setSize] = useState<SizeChoice>("document");
  const [margin, setMargin] = useState<"document" | "narrow" | "normal">("document");
  const [pageNumbers, setPageNumbers] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const job = useJob();

  const reset = () => {
    setFile(null);
    setWarnings([]);
    job.reset();
  };

  const start = () => {
    if (!file) return;
    job.run(async (report) => {
      report(5, "Reading document");
      const doc = await docxToHtml(file);
      setWarnings(doc.warnings.length ? [`Some Word formatting was simplified (${doc.warnings.length} item${doc.warnings.length > 1 ? "s" : ""}).`] : []);
      // "document" keeps the page size stored in the .docx.
      const isLetter = Math.abs(doc.pageWidthPt - 612) < 4 && Math.abs(doc.pageHeightPt - 792) < 4;
      const isLegal = Math.abs(doc.pageWidthPt - 612) < 4 && Math.abs(doc.pageHeightPt - 1008) < 4;
      const landscape = doc.pageWidthPt > doc.pageHeightPt;
      const pageSize: PageSizeName = size === "document" ? (isLetter ? "Letter" : isLegal ? "Legal" : "A4") : size;
      const marginPt = margin === "document" ? doc.marginPt : margin === "narrow" ? 36 : 72;
      const bytes = await renderHtmlToPdf(doc.html, {
        css: doc.css,
        pageSize,
        orientation: landscape ? "landscape" : "portrait",
        marginPt,
        pageNumbers,
        title: baseName(file.name),
        onProgress: (p, s) => report(10 + p * 0.88, s),
      });
      return [{ name: `${baseName(file.name)}.pdf`, blob: bytesToBlob(bytes, MIME.pdf) }];
    }, "We couldn't convert this document.");
  };

  const output = job.outputs[0]?.blob ?? null;

  return (
    <Workspace
      main={
        <Stage>
          {!file ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".docx", ".doc"]} onFiles={(f) => setFile(f[0])} onError={job.setError} title="Drop a Word document" />
              {job.error && <div className="mt-4"><Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice></div>}
            </div>
          ) : output ? (
            <PdfThumbs source={output} />
          ) : (
            <ReadyCard from="DOCX" title={file.name} working={job.status === "working"} note="Text, headings, lists, tables and images are kept. Converted right here in your browser." />
          )}
        </Stage>
      }
      panel={
        <Panel
          title="Word to PDF"
          subtitle="DOCX → PDF, privately in your browser"
          footer={
            file && job.status !== "done" ? (
              <PrimaryButton onClick={start} loading={job.status === "working"} icon={<FileText className="w-5 h-5" />}>
                {job.status === "working" ? "Converting…" : "Convert to PDF"}
              </PrimaryButton>
            ) : undefined
          }
        >
          {!file && <PanelIntro hint="Upload a .docx file to begin." />}
          {file && (
            <>
              <FileRow name={file.name} size={file.size} onRemove={job.status === "working" ? undefined : reset} />
              {job.status === "done" ? (
                <ResultCard outputs={job.outputs} onReset={reset} resetLabel="Convert another document" description="Text stays searchable and selectable.">
                  {warnings.map((w) => <Notice key={w} tone="warn">{w}</Notice>)}
                </ResultCard>
              ) : (
                <>
                  <Section label="Page size">
                    <Segmented value={size} onChange={setSize} cols={2} options={[
                      { value: "document", label: "From document" },
                      { value: "A4", label: "A4" },
                      { value: "Letter", label: "Letter" },
                      { value: "Legal", label: "Legal" },
                    ]} />
                  </Section>
                  <Section label="Margins">
                    <Segmented value={margin} onChange={setMargin} options={[
                      { value: "document", label: "Document" },
                      { value: "narrow", label: "Narrow" },
                      { value: "normal", label: "Normal" },
                    ]} />
                  </Section>
                  <Toggle checked={pageNumbers} onChange={setPageNumbers} label="Add page numbers" />
                  <Notice tone="info">Works best with .docx. Exotic fonts are swapped for close matches, and text boxes or WordArt may shift slightly.</Notice>
                  {job.status === "working" && <ProgressCard pct={job.progress} stage={job.stage} />}
                  {job.error && <Notice tone="error">{job.error}</Notice>}
                </>
              )}
            </>
          )}
        </Panel>
      }
    />
  );
}
