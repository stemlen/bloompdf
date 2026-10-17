"use client";

import { useState } from "react";
import { Presentation } from "lucide-react";
import { notesPage, pptxToSlides } from "@/lib/pptxToHtml";
import { renderFixedPagesToPdf, type FixedPage } from "@/lib/htmlRender";
import { baseName, bytesToBlob, MIME } from "@/lib/fileUtils";
import {
  FileRow, Notice, Panel, PdfThumbs, PrimaryButton, ProgressCard, ReadyCard, ResultCard, Section,
  Segmented, Stage, Toggle, UploadZone, Workspace, useJob, PanelIntro,
} from "./kit";

export function PptxToPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState<"standard" | "high">("high");
  const [notes, setNotes] = useState(false);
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
      const deck = await pptxToSlides(file, (p, s) => report(p, s));
      setWarnings(deck.warnings);
      const pages: FixedPage[] = [];
      deck.slides.forEach((s, i) => {
        pages.push(s);
        if (notes && deck.notes[i]) pages.push(notesPage(i, deck.notes[i], deck.widthPx, deck.heightPx));
      });
      const bytes = await renderFixedPagesToPdf(pages, {
        scale: quality === "high" ? 2 : 1.4,
        title: baseName(file.name),
        onProgress: (p, s) => report(45 + p * 0.53, s),
      });
      return [{ name: `${baseName(file.name)}.pdf`, blob: bytesToBlob(bytes, MIME.pdf) }];
    }, "We couldn't convert this presentation.");
  };

  const output = job.outputs[0]?.blob ?? null;

  return (
    <Workspace
      main={
        <Stage>
          {!file ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".pptx", ".ppt"]} onFiles={(f) => setFile(f[0])} onError={job.setError} title="Drop a PowerPoint deck" />
              {job.error && <div className="mt-4"><Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice></div>}
            </div>
          ) : output ? (
            <PdfThumbs source={output} className="grid-cols-[repeat(auto-fill,minmax(200px,1fr))]" />
          ) : (
            <ReadyCard from="PPTX" title={file.name} working={job.status === "working"} note="Every slide becomes a PDF page — text, shapes, pictures, tables and theme colours included." />
          )}
        </Stage>
      }
      panel={
        <Panel
          title="PowerPoint to PDF"
          subtitle="PPTX → PDF, one page per slide"
          footer={
            file && job.status !== "done" ? (
              <PrimaryButton onClick={start} loading={job.status === "working"} icon={<Presentation className="w-5 h-5" />}>
                {job.status === "working" ? "Converting…" : "Convert to PDF"}
              </PrimaryButton>
            ) : undefined
          }
        >
          {!file && <PanelIntro hint="Upload a .pptx file to begin." />}
          {file && (
            <>
              <FileRow name={file.name} size={file.size} onRemove={job.status === "working" ? undefined : reset} />
              {job.status === "done" ? (
                <ResultCard outputs={job.outputs} onReset={reset} resetLabel="Convert another deck" description="Slide text stays searchable.">
                  {warnings.map((w) => <Notice key={w} tone="warn">{w}</Notice>)}
                </ResultCard>
              ) : (
                <>
                  <Section label="Image quality">
                    <Segmented value={quality} onChange={setQuality} cols={2} options={[
                      { value: "standard", label: "Standard", hint: "Smaller file" },
                      { value: "high", label: "High", hint: "Crisp for print" },
                    ]} />
                  </Section>
                  <Toggle checked={notes} onChange={setNotes} label="Include speaker notes" description="Adds a notes page after each slide that has notes." />
                  <Notice tone="info">Animations, video, charts and SmartArt can&apos;t be drawn in the browser and are left out. Fonts you don&apos;t have installed are replaced with close matches.</Notice>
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
