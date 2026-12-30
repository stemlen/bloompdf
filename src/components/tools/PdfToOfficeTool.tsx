"use client";

import { useState } from "react";
import { FileOutput } from "lucide-react";
import { pdfToWord } from "@/lib/editorEngine";
import { pdfToPptx, pdfToXlsx } from "@/lib/pdfConvert";
import { baseName } from "@/lib/fileUtils";
import {
  FileRow, Notice, Panel, PdfThumbs, PrimaryButton, ProgressCard, RemovedPages, ResultCard, Section,
  Segmented, Stage, Toggle, UploadZone, Workspace, useJob, usePageRemoval,
} from "./kit";

type Target = "word" | "excel" | "powerpoint";

const META: Record<Target, { title: string; subtitle: string; ext: string; label: string; note: string }> = {
  word: {
    title: "PDF to Word",
    subtitle: "Editable DOCX from your PDF",
    ext: "docx",
    label: "Word",
    note: "Text, tables, pictures, fonts and colours are kept, and you can edit them in Word. Scanned pages need OCR PDF first, or they stay pictures.",
  },
  excel: {
    title: "PDF to Excel",
    subtitle: "Pull tables into a spreadsheet",
    ext: "xlsx",
    label: "Excel",
    note: "Each table gets its own sheet, with one entry per cell. If there are no tables, all the text is put in rows.",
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
  const pages = usePageRemoval(file);
  const [onlyTables, setOnlyTables] = useState(true);
  const [warning, setWarning] = useState<string | null>(null);
  const [single, setSingle] = useState(false);
  const [numbers, setNumbers] = useState(true);
  const [notes, setNotes] = useState(true);
  const [dpi, setDpi] = useState(150);
  const job = useJob();

  const reset = () => {
    setFile(null);
    pages.reset();
    job.reset();
  };

  const start = () => {
    if (!file) return;
    const out = `${baseName(file.name)}.${meta.ext}`;
    setWarning(null);
    job.run(async (report) => {
      if (target === "word") {
        const r = await pdfToWord(file, baseName(file.name), report, pages.kept);
        if (r.pagesWithoutText) {
          const all = r.pagesWithoutText === r.pages;
          setWarning(`${all ? "This PDF is" : r.pagesWithoutText === 1 ? "One page is" : `${r.pagesWithoutText} pages are`} only a picture, so there are no words to edit${all ? "" : " there"}. Run OCR PDF on it first, then convert that file.`);
        }
        return [{ name: out, blob: r.blob }];
      }
      const source = await pages.keptFile();
      if (target === "excel") {
        const r = await pdfToXlsx(source, { singleSheet: single, detectNumbers: numbers, onlyTables }, report);
        if (onlyTables && !r.tables) setWarning("We didn't find a clear table, so all the text is in rows. Check the columns before you use them.");
        return [{ name: out, blob: r.blob }];
      }
      return [{ name: out, blob: await pdfToPptx(source, { dpi, notes, title: baseName(file.name) }, report) }];
    }, `We couldn't convert this PDF to ${meta.label}.`);
  };

  return (
    <Workspace
      empty={!file}
      main={
        <Stage>
          {!file ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".pdf"]} onFiles={(f) => setFile(f[0])} onError={job.setError} title={`Drop a PDF to convert to ${meta.label}`} />
              {job.error && <div className="mt-4"><Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice></div>}
            </div>
          ) : (
            <PdfThumbs source={file} onCount={pages.setTotal} removed={pages.removed} onRemove={job.status === "idle" || job.status === "error" ? pages.remove : undefined} max={30} />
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
          {file && (
            <>
              <FileRow name={file.name} size={file.size} meta={pages.count ? `${pages.count} page${pages.count > 1 ? "s" : ""}` : undefined} onRemove={job.status === "working" ? undefined : reset} />
              <RemovedPages pages={pages} disabled={job.status === "working" || job.status === "done"} />
              {job.status === "done" ? (
                <ResultCard outputs={job.outputs} onReset={reset} resetLabel="Convert another PDF" description={`Your ${meta.label} file is ready to open and edit.`}>
                  {warning && <Notice tone="warn">{warning}</Notice>}
                </ResultCard>
              ) : (
                <>
                  {target === "excel" && (
                    <div className="space-y-3">
                      <Toggle checked={onlyTables} onChange={setOnlyTables} label="Only the tables" description="Turn off to include all the other text as well." />
                      <Toggle checked={single} onChange={setSingle} label="Put everything on one sheet" description={onlyTables ? "Otherwise each table gets its own sheet." : "Otherwise each page gets its own sheet."} />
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
