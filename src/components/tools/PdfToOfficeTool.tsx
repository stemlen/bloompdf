"use client";

import { useState } from "react";
import { FileOutput } from "lucide-react";
import { pdfToDocx, pdfToPptx, pdfToXlsx } from "@/lib/pdfConvert";
import { baseName } from "@/lib/fileUtils";
import {
  FileRow, Notice, Panel, PdfThumbs, PrimaryButton, ProgressCard, ResultCard, Section,
  Segmented, Stage, Toggle, UploadZone, Workspace, useJob, PanelIntro,
} from "./kit";

type Target = "word" | "excel" | "powerpoint";

const META: Record<Target, { title: string; subtitle: string; ext: string; label: string; note: string }> = {
  word: {
    title: "PDF to Word",
    subtitle: "Editable DOCX from your PDF",
    ext: "docx",
    label: "Word",
    note: "Text, headings and paragraphs are rebuilt as editable Word text. Scanned pages are kept as images — run OCR PDF first to make them editable.",
  },
  excel: {
    title: "PDF to Excel",
    subtitle: "Pull tables into a spreadsheet",
    ext: "xlsx",
    label: "Excel",
    note: "Rows and columns are detected from the text layout. Numbers, percentages and currency become real numbers you can calculate with.",
  },
  powerpoint: {
    title: "PDF to PowerPoint",
    subtitle: "One slide per page",
    ext: "pptx",
    label: "PowerPoint",
    note: "Each page becomes a pixel-perfect slide. Page text can be added to the speaker notes so it stays searchable and editable.",
  },
};

export function PdfToOfficeTool({ target }: { target: Target }) {
  const meta = META[target];
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState(0);
  const [images, setImages] = useState(false);
  const [single, setSingle] = useState(false);
  const [numbers, setNumbers] = useState(true);
  const [notes, setNotes] = useState(true);
  const [dpi, setDpi] = useState(150);
  const job = useJob();

  const reset = () => {
    setFile(null);
    setPages(0);
    job.reset();
  };

  const start = () => {
    if (!file) return;
    const out = `${baseName(file.name)}.${meta.ext}`;
    job.run(async (report) => {
      const blob =
        target === "word"
          ? await pdfToDocx(file, { includeImages: images, title: baseName(file.name) }, report)
          : target === "excel"
            ? await pdfToXlsx(file, { singleSheet: single, detectNumbers: numbers }, report)
            : await pdfToPptx(file, { dpi, notes, title: baseName(file.name) }, report);
      return [{ name: out, blob }];
    }, `We couldn't convert this PDF to ${meta.label}.`);
  };

  return (
    <Workspace
      main={
        <Stage>
          {!file ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".pdf"]} onFiles={(f) => setFile(f[0])} onError={job.setError} title={`Drop a PDF to convert to ${meta.label}`} />
              {job.error && <div className="mt-4"><Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice></div>}
            </div>
          ) : (
            <PdfThumbs source={file} onCount={setPages} max={30} />
          )}
        </Stage>
      }
      panel={
        <Panel
          title={meta.title}
          subtitle={meta.subtitle}
          footer={
            file && job.status !== "done" ? (
              <PrimaryButton onClick={start} loading={job.status === "working"} icon={<FileOutput className="w-5 h-5" />}>
                {job.status === "working" ? "Converting…" : `Convert to ${meta.label}`}
              </PrimaryButton>
            ) : undefined
          }
        >
          {!file && <PanelIntro hint="Upload a PDF to begin." />}
          {file && (
            <>
              <FileRow name={file.name} size={file.size} meta={pages ? `${pages} pages` : undefined} onRemove={job.status === "working" ? undefined : reset} />
              {job.status === "done" ? (
                <ResultCard outputs={job.outputs} onReset={reset} resetLabel="Convert another PDF" description={`Your ${meta.label} file is ready to open and edit.`} />
              ) : (
                <>
                  {target === "word" && (
                    <Toggle checked={images} onChange={setImages} label="Include a picture of each page" description="Keeps charts and drawings visible above the editable text." />
                  )}
                  {target === "excel" && (
                    <div className="space-y-3">
                      <Toggle checked={single} onChange={setSingle} label="Put everything on one sheet" description="Otherwise each page gets its own sheet." />
                      <Toggle checked={numbers} onChange={setNumbers} label="Convert numbers" description="Turns 1,234.50 or 12% into real numbers." />
                    </div>
                  )}
                  {target === "powerpoint" && (
                    <>
                      <Section label="Slide quality">
                        <Segmented value={dpi} onChange={setDpi} options={[{ value: 110, label: "Light" }, { value: 150, label: "Standard" }, { value: 220, label: "High" }]} />
                      </Section>
                      <Toggle checked={notes} onChange={setNotes} label="Copy page text to speaker notes" />
                    </>
                  )}
                  <Notice tone="info">{meta.note}</Notice>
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
