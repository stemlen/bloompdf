"use client";

import { useState } from "react";
import { Archive } from "lucide-react";
import { pdfToPdfa, type PdfaReport } from "@/lib/pdfConvert";
import { baseName, bytesToBlob, MIME } from "@/lib/fileUtils";
import {
  FileRow, Notice, Panel, PdfThumbs, PrimaryButton, ProgressCard, RemovedPages, ResultCard, Section,
  Segmented, Stage, UploadZone, Workspace, useJob, usePageRemoval,
} from "./kit";

export function PdfToPdfaTool() {
  const [file, setFile] = useState<File | null>(null);
  const [part, setPart] = useState<1 | 2 | 3>(2);
  const [report, setReport] = useState<PdfaReport | null>(null);
  const pages = usePageRemoval(file);
  const job = useJob();

  const reset = () => {
    setFile(null);
    setReport(null);
    pages.reset();
    job.reset();
  };

  const start = () => {
    if (!file) return;
    job.run(async (progress) => {
      const r = await pdfToPdfa(await pages.keptFile(), { part }, progress);
      setReport(r.report);
      return [{ name: `${baseName(file.name)}_pdfa-${part}b.pdf`, blob: bytesToBlob(r.bytes, MIME.pdf) }];
    });
  };

  return (
    <Workspace
      empty={!file}
      main={
        <Stage>
          {!file ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".pdf"]} onFiles={(f) => setFile(f[0])} onError={job.setError} title="Drop a PDF to archive" />
              {job.error && <div className="mt-4"><Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice></div>}
            </div>
          ) : (
            <PdfThumbs source={file} onCount={pages.setTotal} removed={pages.removed} onRemove={job.status === "idle" || job.status === "error" ? pages.remove : undefined} max={20} />
          )}
        </Stage>
      }
      panel={
        <Panel
          title="PDF to PDF/A"
          subtitle="Prepare documents for long-term archiving"
          footer={
            file && job.status !== "done" ? (
              <PrimaryButton onClick={start} loading={job.status === "working"} icon={<Archive className="w-5 h-5" />}>
                {job.status === "working" ? "Converting…" : "Convert to PDF/A"}
              </PrimaryButton>
            ) : undefined
          }
        >
          {file && (
            <>
              <FileRow name={file.name} size={file.size} meta={pages.count ? `${pages.count} page${pages.count > 1 ? "s" : ""}` : undefined} onRemove={job.status === "working" ? undefined : reset} />
              <RemovedPages pages={pages} disabled={job.status === "working" || job.status === "done"} />
              {job.status === "done" ? (
                <ResultCard outputs={job.outputs} onReset={reset} resetLabel="Convert another PDF" title={`PDF/A-${part}b ready`} description="Added an sRGB colour profile, archival XMP metadata and a document ID, and removed scripts.">
                  {report && report.removed.length > 0 && <Notice tone="info">Removed: {report.removed.join(", ")}.</Notice>}
                  {report && report.fontsNotEmbedded.length > 0 && (
                    <Notice tone="warn">
                      {report.fontsNotEmbedded.length} font{report.fontsNotEmbedded.length > 1 ? "s aren't" : " isn't"} embedded ({report.fontsNotEmbedded.slice(0, 3).join(", ")}
                      {report.fontsNotEmbedded.length > 3 ? "…" : ""}). Strict validators may flag this.
                    </Notice>
                  )}
                </ResultCard>
              ) : (
                <>
                  <Section label="Conformance level">
                    <Segmented value={part} onChange={setPart} options={[
                      { value: 1, label: "PDF/A-1b", hint: "Oldest, strictest" },
                      { value: 2, label: "PDF/A-2b", hint: "Recommended" },
                      { value: 3, label: "PDF/A-3b", hint: "Allows attachments" },
                    ]} />
                  </Section>
                  <Notice tone="info">This prepares your file to PDF/A rules in the browser. It isn&apos;t a certified validation — check with veraPDF if your archive requires proof of compliance.</Notice>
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
