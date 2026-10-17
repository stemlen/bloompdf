"use client";

import { useMemo, useState } from "react";
import { Code2, Globe } from "lucide-react";
import { renderHtmlToPdf, sanitizeHtml, type PageSizeName } from "@/lib/htmlRender";
import { baseName, bytesToBlob, MIME } from "@/lib/fileUtils";
import { cn } from "@/lib/utils";
import {
  FileRow, Notice, Panel, PdfThumbs, PrimaryButton, ProgressCard, ResultCard, Section,
  Segmented, Stage, Toggle, UploadZone, Workspace, useJob,
} from "./kit";

const SAMPLE = `<h1>Hello from BloomPDF 🌸</h1>
<p>Paste any <strong>HTML</strong> here — styles in <code>&lt;style&gt;</code> tags are kept.</p>
<ul><li>Tables</li><li>Images (as data URLs)</li><li>Lists &amp; headings</li></ul>`;

export function HtmlToPdfTool() {
  const [mode, setMode] = useState<"file" | "paste">("file");
  const [file, setFile] = useState<File | null>(null);
  const [html, setHtml] = useState("");
  const [pageSize, setPageSize] = useState<PageSizeName>("A4");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">("portrait");
  const [margin, setMargin] = useState<"none" | "small" | "normal">("small");
  const [pageNumbers, setPageNumbers] = useState(false);
  const job = useJob();

  const source = mode === "file" ? (file ? html : "") : html;
  const safe = useMemo(() => (source ? sanitizeHtml(source) : null), [source]);
  const previewDoc = safe ? `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;margin:16px;color:#111;background:#fff}${safe.css}</style></head><body>${safe.body}</body></html>` : "";

  const pickFile = async (f: File) => {
    job.reset();
    setFile(f);
    setHtml(await f.text());
  };

  const reset = () => {
    setFile(null);
    setHtml("");
    job.reset();
  };

  const start = () => {
    if (!safe || !safe.body.trim()) return job.setError("There's no HTML content to convert.");
    const name = file ? baseName(file.name) : "webpage";
    job.run(async (report) => {
      const bytes = await renderHtmlToPdf(safe.body, {
        css: safe.css,
        pageSize,
        orientation,
        marginPt: margin === "none" ? 0 : margin === "small" ? 28 : 56,
        pageNumbers,
        title: name,
        onProgress: report,
      });
      return [{ name: `${name}.pdf`, blob: bytesToBlob(bytes, MIME.pdf) }];
    }, "We couldn't convert this HTML.");
  };

  const output = job.outputs[0]?.blob ?? null;
  const ready = !!safe && safe.body.trim().length > 0;

  return (
    <Workspace
      main={
        <Stage className="gap-4">
          {output ? (
            <PdfThumbs source={output} />
          ) : mode === "file" && !file ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".html", ".htm"]} onFiles={(f) => pickFile(f[0])} onError={job.setError} title="Drop an HTML file" />
              {job.error && <div className="mt-4"><Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice></div>}
            </div>
          ) : (
            <div className={cn("grid gap-4 flex-1 min-h-[420px]", mode === "paste" ? "lg:grid-cols-2" : "")}>
              {mode === "paste" && (
                <textarea
                  value={html}
                  onChange={(e) => setHtml(e.target.value)}
                  placeholder={SAMPLE}
                  spellCheck={false}
                  aria-label="HTML source"
                  data-testid="html-input"
                  className="w-full h-full min-h-[300px] rounded-2xl border border-border bg-card p-4 font-mono text-[12.5px] leading-relaxed text-foreground focus:outline-none focus:border-primary resize-none"
                />
              )}
              <div className="rounded-2xl border border-border bg-white overflow-hidden shadow-sm min-h-[300px] flex flex-col">
                <div className="px-3 py-2 border-b border-border text-[11px] font-semibold text-neutral-500 flex items-center gap-1.5 bg-muted">
                  <Globe className="w-3.5 h-3.5" /> Live preview (scripts disabled)
                </div>
                {previewDoc ? (
                  <iframe title="HTML preview" sandbox="" srcDoc={previewDoc} className="flex-1 w-full bg-white" />
                ) : (
                  <p className="m-auto text-[13px] text-neutral-400 p-6">Your preview shows up here.</p>
                )}
              </div>
            </div>
          )}
        </Stage>
      }
      panel={
        <Panel
          title="HTML to PDF"
          subtitle="Web pages & snippets → PDF"
          footer={
            ready && job.status !== "done" ? (
              <PrimaryButton onClick={start} loading={job.status === "working"} icon={<Code2 className="w-5 h-5" />}>
                {job.status === "working" ? "Converting…" : "Convert to PDF"}
              </PrimaryButton>
            ) : undefined
          }
        >
          {job.status === "done" ? (
            <ResultCard outputs={job.outputs} onReset={reset} resetLabel="Convert more HTML" description="Text stays searchable." />
          ) : (
            <>
              <Section label="Source">
                <Segmented
                  value={mode}
                  onChange={(m) => {
                    setMode(m);
                    if (m === "paste" && !html) setHtml(SAMPLE);
                    if (m === "file") reset();
                  }}
                  cols={2}
                  options={[
                    { value: "file", label: "Upload file" },
                    { value: "paste", label: "Paste code" },
                  ]}
                />
              </Section>
              {file && mode === "file" && <FileRow name={file.name} size={file.size} onRemove={reset} />}
              <Section label="Page">
                <Segmented value={pageSize} onChange={setPageSize} options={[{ value: "A4", label: "A4" }, { value: "Letter", label: "Letter" }, { value: "Legal", label: "Legal" }]} />
                <Segmented value={orientation} onChange={setOrientation} cols={2} options={[{ value: "portrait", label: "Portrait" }, { value: "landscape", label: "Landscape" }]} />
              </Section>
              <Section label="Margins">
                <Segmented value={margin} onChange={setMargin} options={[{ value: "none", label: "None" }, { value: "small", label: "Small" }, { value: "normal", label: "Normal" }]} />
              </Section>
              <Toggle checked={pageNumbers} onChange={setPageNumbers} label="Add page numbers" />
              <Notice tone="info">
                Converting a live URL needs a server, and BloomPDF never sends your data to one. Save the page as HTML (⌘/Ctrl + S) and drop it here instead. Remote images and fonts may not load.
              </Notice>
              {job.status === "working" && <ProgressCard pct={job.progress} stage={job.stage} />}
              {job.error && <Notice tone="error">{job.error}</Notice>}
            </>
          )}
        </Panel>
      }
    />
  );
}
