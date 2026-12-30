"use client";

import { useState } from "react";
import { ImageDown } from "lucide-react";
import { pdfToImages } from "@/lib/pdfConvert";
import { parsePageRange } from "@/lib/fileUtils";
import {
  FileRow, Notice, Panel, PdfThumbs, PrimaryButton, ProgressCard, RemovedPages, RangeField, ResultCard, Section,
  Segmented, Stage, Toggle, UploadZone, Workspace, inputClass, useJob, usePageRemoval,
} from "./kit";

export function PdfToImageTool() {
  const [file, setFile] = useState<File | null>(null);
  const pages = usePageRemoval(file);
  const [format, setFormat] = useState<"jpg" | "png">("jpg");
  const [dpi, setDpi] = useState(150);
  const [quality, setQuality] = useState(85);
  const [scope, setScope] = useState<"all" | "custom">("all");
  const [range, setRange] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [zip, setZip] = useState(true);
  const job = useJob();

  const reset = () => {
    setFile(null);
    pages.reset();
    setSelected(new Set());
    setRange("");
    job.reset();
  };

  const toggle = (p: number) => {
    const n = new Set(selected);
    if (n.has(p)) n.delete(p);
    else n.add(p);
    setSelected(n);
    setScope("custom");
    setRange([...n].sort((a, b) => a - b).join(", "));
  };

  /** Page numbers move when a page goes, so the chosen ones move with them. */
  const choose = (list: number[]) => {
    setSelected(new Set(list));
    setRange(list.join(", "));
    if (!list.length) setScope("all");
  };
  const chosen = () => {
    try {
      return range.trim() ? parsePageRange(range, pages.count) : [];
    } catch {
      return [...selected].sort((a, b) => a - b);
    }
  };
  const removePage = (page: number, place: number) => {
    if (scope === "custom") choose(chosen().filter((p) => p !== place).map((p) => (p > place ? p - 1 : p)));
    pages.remove(page);
  };
  const undoRemove = () => {
    const back = pages.removed[pages.removed.length - 1];
    const place = back - pages.removed.filter((p) => p < back).length;
    if (scope === "custom") choose(chosen().map((p) => (p >= place ? p + 1 : p)));
    pages.undo();
  };

  const start = () => {
    if (!file) return;
    let list: number[];
    try {
      list = scope === "all" ? parsePageRange("", pages.count) : parsePageRange(range, pages.count);
    } catch (e) {
      return job.setError((e as Error).message);
    }
    job.run(async (report) => pdfToImages(await pages.keptFile(), file.name, { format, dpi, quality: quality / 100, pages: list, zip }, report));
  };

  return (
    <Workspace
      empty={!file}
      main={
        <Stage>
          {!file ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".pdf"]} onFiles={(f) => setFile(f[0])} onError={job.setError} title="Drop a PDF to turn into images" />
              {job.error && <div className="mt-4"><Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice></div>}
            </div>
          ) : (
            <PdfThumbs source={file} onCount={pages.setTotal} removed={pages.removed} onRemove={job.status === "idle" || job.status === "error" ? removePage : undefined} selected={scope === "custom" ? selected : undefined} onToggle={job.status === "idle" || job.status === "error" ? toggle : undefined} max={60} />
          )}
        </Stage>
      }
      panel={
        <Panel
          title="PDF to Image"
          subtitle="Export pages as JPG or PNG"
          footer={
            file && job.status !== "done" ? (
              <PrimaryButton onClick={start} disabled={!pages.count} loading={job.status === "working"} icon={<ImageDown className="w-5 h-5" />}>
                {job.status === "working" ? "Exporting…" : `Convert to ${format.toUpperCase()}`}
              </PrimaryButton>
            ) : undefined
          }
        >
          {file && (
            <>
              <FileRow name={file.name} size={file.size} meta={pages.count ? `${pages.count} page${pages.count > 1 ? "s" : ""}` : "Reading…"} onRemove={job.status === "working" ? undefined : reset} />
              <RemovedPages pages={pages} disabled={job.status === "working" || job.status === "done"} onUndo={undoRemove} />
              {job.status === "done" ? (
                <ResultCard
                  outputs={job.outputs}
                  onReset={reset}
                  resetLabel="Convert another PDF"
                  description={`${job.outputs.length > 1 && job.outputs[0].name.endsWith(".zip") ? job.outputs.length - 1 : job.outputs.length} image(s) created. Download them all or one by one.`}
                  primaryLabel={job.outputs[0]?.name.endsWith(".zip") ? "Download all (ZIP)" : undefined}
                />
              ) : (
                <>
                  <Section label="Format">
                    <Segmented value={format} onChange={setFormat} cols={2} options={[{ value: "jpg", label: "JPG", hint: "Small files" }, { value: "png", label: "PNG", hint: "Lossless, transparent" }]} />
                  </Section>
                  <Section label="Resolution">
                    <Segmented value={dpi} onChange={setDpi} cols={4} options={[{ value: 72, label: "72" }, { value: 150, label: "150" }, { value: 220, label: "220" }, { value: 300, label: "300" }]} />
                    <p className="text-[14px] text-muted-foreground">DPI — 150 is great for screens, 300 for print.</p>
                  </Section>
                  {format === "jpg" && <RangeField label="JPG quality" value={quality} onChange={setQuality} min={40} max={100} step={5} format={(v) => `${v}%`} />}
                  <Section label="Pages">
                    <Segmented value={scope} onChange={setScope} cols={2} options={[{ value: "all", label: "All pages" }, { value: "custom", label: "Choose pages" }]} />
                    {scope === "custom" && (
                      <input value={range} onChange={(e) => setRange(e.target.value)} placeholder="e.g. 1-3, 5, 8-" aria-label="Page range" className={inputClass} />
                    )}
                    {scope === "custom" && <p className="text-[14px] text-muted-foreground">Tip: click thumbnails to pick pages.</p>}
                  </Section>
                  <Toggle checked={zip} onChange={setZip} label="Bundle as ZIP" description="One download for all images." />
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
