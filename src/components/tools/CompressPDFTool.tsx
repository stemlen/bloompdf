"use client";

import { useState } from "react";
import { PackageMinus } from "lucide-react";
import { compressPDF, type CompressionLevel } from "@/lib/compressPdf";
import { baseName, bytesToBlob, MIME } from "@/lib/fileUtils";
import { formatFileSize } from "@/lib/utils";
import {
  FileRow, Notice, Panel, PdfThumbs, PrimaryButton, ProgressCard, ResultCard, Section,
  Segmented, Stage, UploadZone, Workspace, inputClass, useJob, PanelIntro,
} from "./kit";

const LEVELS: { value: CompressionLevel; label: string; hint: string }[] = [
  { value: "low", label: "Light", hint: "Best quality" },
  { value: "medium", label: "Balanced", hint: "Recommended" },
  { value: "high", label: "Strong", hint: "Smallest, still sharp" },
  { value: "target", label: "Target size", hint: "Hit a size limit" },
];

export function CompressPDFTool() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState(0);
  const [level, setLevel] = useState<CompressionLevel>("medium");
  const [target, setTarget] = useState("500");
  const [unit, setUnit] = useState<"KB" | "MB">("KB");
  const [summary, setSummary] = useState<{ before: number; after: number; pct: number; mode: string; warn?: string } | null>(null);
  const job = useJob();

  const reset = () => {
    setFile(null);
    setSummary(null);
    job.reset();
  };

  const start = () => {
    if (!file) return;
    let targetKb: number | undefined;
    if (level === "target") {
      const v = parseFloat(target);
      if (!(v > 0)) return job.setError("Enter a target size greater than zero.");
      targetKb = unit === "MB" ? v * 1024 : v;
    }
    job.run(async (report) => {
      const r = await compressPDF(file, level, report, targetKb);
      setSummary({ before: r.originalSize, after: r.compressedSize, pct: r.reduction, mode: r.modeUsed, warn: r.warningMessage });
      return [{ name: `${baseName(file.name)}_compressed.pdf`, blob: bytesToBlob(r.bytes, MIME.pdf) }];
    });
  };

  return (
    <Workspace
      main={
        <Stage>
          {!file ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".pdf"]} onFiles={(f) => setFile(f[0])} onError={job.setError} title="Drop a PDF to shrink it" />
              {job.error && <div className="mt-4"><Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice></div>}
            </div>
          ) : (
            <PdfThumbs source={file} onCount={setPages} max={24} />
          )}
        </Stage>
      }
      panel={
        <Panel
          title="Compress PDF"
          subtitle="Shrink images and clean up structure — in your browser"
          footer={
            file && job.status !== "done" ? (
              <PrimaryButton onClick={start} loading={job.status === "working"} icon={<PackageMinus className="w-5 h-5" />}>
                {job.status === "working" ? "Compressing…" : "Compress PDF"}
              </PrimaryButton>
            ) : undefined
          }
        >
          {!file && <PanelIntro hint="Upload a PDF to see compression options." />}
          {file && (
            <>
              <FileRow name={file.name} size={file.size} meta={pages ? `${pages} pages` : undefined} onRemove={job.status === "working" ? undefined : reset} />
              {job.status === "done" && summary ? (
                <ResultCard
                  title={summary.pct > 0 ? `${summary.pct}% smaller` : "Already optimized"}
                  description={summary.mode}
                  outputs={job.outputs}
                  onReset={reset}
                  resetLabel="Compress another PDF"
                  stats={[
                    { label: "Before", value: formatFileSize(summary.before) },
                    { label: "After", value: formatFileSize(summary.after), accent: true },
                  ]}
                >
                  {summary.warn && <Notice tone="warn">{summary.warn}</Notice>}
                </ResultCard>
              ) : (
                <>
                  <Section label="Compression level">
                    <Segmented value={level} onChange={setLevel} options={LEVELS} cols={2} />
                  </Section>
                  {level === "target" && (
                    <Section label="Target size" hint="We'll try image compression first and only flatten pages if that isn't enough.">
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={1}
                          value={target}
                          onChange={(e) => setTarget(e.target.value)}
                          className={inputClass}
                          aria-label="Target size"
                        />
                        <Segmented value={unit} onChange={setUnit} options={[{ value: "KB", label: "KB" }, { value: "MB", label: "MB" }]} cols={2} />
                      </div>
                    </Section>
                  )}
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
