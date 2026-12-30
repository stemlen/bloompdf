"use client";

import { useEffect, useRef, useState } from "react";
import { PackageMinus } from "lucide-react";
import { openCompressor, type CompressEstimate, type CompressGoal, type CompressResult } from "@/lib/editorEngine";
import { baseName, bytesToBlob, MIME } from "@/lib/fileUtils";
import { formatFileSize } from "@/lib/utils";
import {
  FileRow, Notice, Panel, PdfThumbs, PrimaryButton, ProgressCard, RemovedPages, ResultCard, Section,
  Segmented, Stage, UploadZone, Workspace, inputClass, useJob, usePageRemoval,
} from "./kit";

type Level = "high" | "balanced" | "small" | "target";

const LEVELS: { value: Level; label: string; hint: string }[] = [
  { value: "high", label: "Light", hint: "Best quality" },
  { value: "balanced", label: "Balanced", hint: "Recommended" },
  { value: "small", label: "Strong", hint: "Smallest pictures" },
  { value: "target", label: "Target size", hint: "Best quality that fits" },
];

/** 1000 bytes to the KB, the stricter way, so the file passes any website's limit. */
const UNITS = { KB: 1000, MB: 1_000_000 } as const;

function qualityText(r: CompressResult, asPictures: boolean): string {
  if (asPictures) return "Every page is now a picture, so its text can't be selected or searched.";
  if (r.level === null) return "Nothing was lost. Every page looks exactly the same.";
  if (r.level >= 70) return "Pictures look the same in normal use. The text is untouched.";
  if (r.level >= 45) return "Pictures look good on screen. Very fine detail is softer. The text is untouched.";
  if (r.level >= 20) return "Pictures are clear, but softer when you zoom in. The text is untouched.";
  return "Pictures are visibly softer. This is the best quality that fits. The text is untouched.";
}

export function CompressPDFTool() {
  const [file, setFile] = useState<File | null>(null);
  const pages = usePageRemoval(file);
  const { keptFile } = pages;
  const [level, setLevel] = useState<Level>("balanced");
  const [target, setTarget] = useState("500");
  const [unit, setUnit] = useState<keyof typeof UNITS>("KB");
  const [estimate, setEstimate] = useState<CompressEstimate | null>(null);
  const [summary, setSummary] = useState<{ after: number; text: string; warn?: string; offerPictures: boolean } | null>(null);
  const opened = useRef<ReturnType<typeof openCompressor> | null>(null);
  const job = useJob();

  // Open the file at once, to show how small each level would make it.
  useEffect(() => {
    if (!file) return;
    let current = true;
    const opening = keptFile().then(openCompressor);
    opened.current = opening;
    opening
      .then(({ compressor }) => compressor.estimate())
      .then((e) => current && setEstimate(e))
      .catch((e) => current && console.warn("[BloomPDF] No size estimate:", e));
    return () => {
      current = false;
      opened.current = null;
      setEstimate(null);
      opening.then(({ compressor }) => compressor.close()).catch(() => {});
    };
  }, [file, keptFile]);

  const reset = () => {
    setFile(null);
    setSummary(null);
    pages.reset();
    job.reset();
  };

  const start = (asPictures = false) => {
    if (!file) return;
    const limit = level === "target" ? Math.floor(parseFloat(target) * UNITS[unit]) : null;
    if (limit !== null && !(limit > 0)) return job.setError("Enter a target size greater than zero.");
    job.run(async (report) => {
      report(3, "Opening the PDF");
      const source = await keptFile();
      const { compressor, levels } = await (opened.current ?? openCompressor(source));
      const goal: CompressGoal = limit !== null ? { maxBytes: limit } : { level: levels[level as keyof typeof levels] };
      const r = await compressor.compress(goal, asPictures, (f) => report(5 + f * 93, limit === null ? "Making the pictures smaller" : "Finding the best quality for this size"));

      // Never hand back a bigger file than the one that came in.
      const keep = r.bytes.length >= source.size;
      const after = keep ? source.size : r.bytes.length;
      const fits = limit === null || after <= limit;
      const size = `${target} ${unit}`;
      setSummary({
        after,
        text: keep ? "This PDF is already as small as it can be at this quality." : qualityText(r, asPictures),
        warn: fits ? undefined : asPictures ? `Even with every page as a picture, ${size} can't be reached. This is the smallest version.` : `${size} can't be reached while the text stays real text. This is the smallest version.`,
        offerPictures: !fits && !asPictures,
      });
      return [{ name: `${baseName(file.name)}_compressed.pdf`, blob: keep ? source : bytesToBlob(r.bytes, MIME.pdf) }];
    });
  };

  const options = LEVELS.map((l) =>
    l.value === "target" || !estimate || !file ? l : { ...l, hint: `${l.hint}, about ${formatFileSize(Math.min(estimate.presets[l.value], file.size))}` }
  );
  const saved = file && summary ? Math.min(99, Math.round((1 - summary.after / file.size) * 100)) : 0;

  return (
    <Workspace
      empty={!file}
      main={
        <Stage>
          {!file ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".pdf"]} onFiles={(f) => setFile(f[0])} onError={job.setError} title="Drop a PDF to shrink it" />
              {job.error && <div className="mt-4"><Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice></div>}
            </div>
          ) : (
            <PdfThumbs source={file} onCount={pages.setTotal} removed={pages.removed} onRemove={job.status === "idle" || job.status === "error" ? pages.remove : undefined} max={24} />
          )}
        </Stage>
      }
      panel={
        <Panel
          title="Compress PDF"
          footer={
            file && job.status !== "done" ? (
              <PrimaryButton onClick={() => start()} loading={job.status === "working"} icon={<PackageMinus className="w-5 h-5" />}>
                {job.status === "working" ? "Compressing…" : "Compress PDF"}
              </PrimaryButton>
            ) : undefined
          }
        >
          {file && (
            <>
              <FileRow name={file.name} size={file.size} meta={pages.count ? `${pages.count} page${pages.count > 1 ? "s" : ""}` : undefined} onRemove={job.status === "working" ? undefined : reset} />
              <RemovedPages pages={pages} disabled={job.status === "working" || job.status === "done"} />
              {job.status === "done" && summary ? (
                <ResultCard
                  title={saved > 0 ? `${saved}% smaller` : "Already as small as it gets"}
                  description={summary.text}
                  outputs={job.outputs}
                  onReset={reset}
                  resetLabel="Compress another PDF"
                  stats={[
                    { label: "Before", value: formatFileSize(file.size) },
                    { label: "After", value: formatFileSize(summary.after), accent: true },
                  ]}
                >
                  {summary.warn && <Notice tone="warn">{summary.warn}</Notice>}
                  {summary.offerPictures && (
                    <button type="button" onClick={() => start(true)} className="block min-h-11 text-left text-[15px] font-semibold text-primary underline underline-offset-4">
                      Turn pages into pictures to go smaller. The text can then no longer be selected.
                    </button>
                  )}
                  <button type="button" onClick={job.reset} className="block min-h-11 text-[15px] font-semibold text-primary underline underline-offset-4">
                    Try another size
                  </button>
                </ResultCard>
              ) : (
                <>
                  <Section label="Compression level">
                    <Segmented value={level} onChange={setLevel} options={options} cols={2} />
                  </Section>
                  {level === "target" && (
                    <Section
                      label="Target size"
                      hint={estimate ? `This file can go down to about ${formatFileSize(Math.min(estimate.smallest, file.size))} and keep its text.` : "Your pictures get the best quality that fits."}
                    >
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={1}
                          value={target}
                          onChange={(e) => setTarget(e.target.value)}
                          className={inputClass}
                          aria-label="Target size"
                        />
                        <div className="w-36 shrink-0">
                          <Segmented value={unit} onChange={setUnit} options={[{ value: "KB", label: "KB" }, { value: "MB", label: "MB" }]} cols={2} />
                        </div>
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
