"use client";

import { useState } from "react";
import { Sheet } from "lucide-react";
import { listSheets, loadWorkbook, workbookToHtml, XLSX_CSS, type SheetInfo } from "@/lib/officeToHtml";
import { renderHtmlToPdf, type PageSizeName } from "@/lib/htmlRender";
import { baseName, bytesToBlob, friendlyError, MIME } from "@/lib/fileUtils";
import { cn } from "@/lib/utils";
import {
  FileRow, Notice, Panel, PdfThumbs, PrimaryButton, ProgressCard, ReadyCard, ResultCard, Section,
  Segmented, Stage, Toggle, UploadZone, Workspace, useJob, PanelIntro,
} from "./kit";

export function ExcelToPdfTool() {
  const [file, setFile] = useState<File | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [wb, setWb] = useState<any>(null);
  const [sheets, setSheets] = useState<SheetInfo[]>([]);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [orientation, setOrientation] = useState<"auto" | "portrait" | "landscape">("auto");
  const [pageSize, setPageSize] = useState<PageSizeName>("A4");
  const [fit, setFit] = useState(true);
  const [grid, setGrid] = useState(true);
  const [titles, setTitles] = useState(true);
  const [truncated, setTruncated] = useState(false);
  const job = useJob();

  const pick = async (f: File) => {
    job.reset();
    setFile(f);
    setLoading(true);
    try {
      const book = await loadWorkbook(f);
      const list = listSheets(book);
      if (list.length === 0) throw new Error("This workbook has no visible sheets.");
      setWb(book);
      setSheets(list);
      setChosen(new Set(list.filter((s) => s.rows > 0).map((s) => s.name).concat(list.every((s) => s.rows === 0) ? [list[0].name] : [])));
    } catch (e) {
      setFile(null);
      job.setError(friendlyError(e));
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setWb(null);
    setSheets([]);
    setTruncated(false);
    job.reset();
  };

  const start = () => {
    if (!file || !wb || chosen.size === 0) return;
    job.run(async (report) => {
      report(5, "Building tables");
      const { html, truncated: cut } = workbookToHtml(wb, { sheets: sheets.filter((s) => chosen.has(s.name)).map((s) => s.name), gridlines: grid, showSheetTitle: titles });
      setTruncated(cut);
      const bytes = await renderHtmlToPdf(html, {
        css: XLSX_CSS,
        pageSize,
        orientation,
        fitWidth: fit,
        marginPt: 28,
        pageNumbers: true,
        title: baseName(file.name),
        onProgress: (p, s) => report(8 + p * 0.9, s),
      });
      return [{ name: `${baseName(file.name)}.pdf`, blob: bytesToBlob(bytes, MIME.pdf) }];
    }, "We couldn't convert this workbook.");
  };

  const output = job.outputs[0]?.blob ?? null;

  return (
    <Workspace
      main={
        <Stage>
          {!file ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".xlsx", ".xls"]} onFiles={(f) => pick(f[0])} onError={job.setError} title="Drop an Excel workbook" />
              {job.error && <div className="mt-4"><Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice></div>}
            </div>
          ) : output ? (
            <PdfThumbs source={output} />
          ) : (
            <ReadyCard from="XLSX" title={file.name} working={job.status === "working" || loading} note={loading ? "Reading workbook…" : `${sheets.length} sheet${sheets.length === 1 ? "" : "s"} found. Pick the ones to include.`} />
          )}
        </Stage>
      }
      panel={
        <Panel
          title="Excel to PDF"
          subtitle="Spreadsheets → clean, printable PDF"
          footer={
            file && job.status !== "done" ? (
              <PrimaryButton onClick={start} disabled={loading || chosen.size === 0} loading={job.status === "working"} icon={<Sheet className="w-5 h-5" />}>
                {job.status === "working" ? "Converting…" : "Convert to PDF"}
              </PrimaryButton>
            ) : undefined
          }
        >
          {!file && <PanelIntro hint="Upload a .xlsx file to begin." />}
          {file && (
            <>
              <FileRow name={file.name} size={file.size} onRemove={job.status === "working" ? undefined : reset} />
              {job.status === "done" ? (
                <ResultCard outputs={job.outputs} onReset={reset} resetLabel="Convert another workbook">
                  {truncated && <Notice tone="warn">Very long sheets were cut at 3,000 rows to keep your browser responsive.</Notice>}
                </ResultCard>
              ) : (
                <>
                  {sheets.length > 0 && (
                    <Section label={`Sheets (${chosen.size}/${sheets.length})`}>
                      <div className="space-y-1.5">
                        {sheets.map((s) => {
                          const on = chosen.has(s.name);
                          return (
                            <label key={s.name} className={cn("flex items-center gap-3 px-3 py-2 rounded-lg border cursor-pointer transition", on ? "border-primary/50 bg-primary/5" : "border-border hover:bg-muted/50")}>
                              <input
                                type="checkbox"
                                checked={on}
                                onChange={() => {
                                  const n = new Set(chosen);
                                  if (on) n.delete(s.name);
                                  else n.add(s.name);
                                  setChosen(n);
                                }}
                                className="accent-[var(--primary)]"
                              />
                              <span className="flex-1 text-[13px] font-medium text-foreground truncate">{s.name}</span>
                              <span className="text-[11px] text-muted-foreground">{s.rows ? `${s.rows}×${s.cols}` : "empty"}</span>
                            </label>
                          );
                        })}
                      </div>
                    </Section>
                  )}
                  <Section label="Orientation">
                    <Segmented value={orientation} onChange={setOrientation} options={[
                      { value: "auto", label: "Auto" },
                      { value: "portrait", label: "Portrait" },
                      { value: "landscape", label: "Landscape" },
                    ]} />
                  </Section>
                  <Section label="Page size">
                    <Segmented value={pageSize} onChange={setPageSize} options={[
                      { value: "A4", label: "A4" },
                      { value: "Letter", label: "Letter" },
                      { value: "Legal", label: "Legal" },
                    ]} />
                  </Section>
                  <div className="space-y-3">
                    <Toggle checked={fit} onChange={setFit} label="Fit columns to page width" description="Keeps wide sheets on one page across." />
                    <Toggle checked={grid} onChange={setGrid} label="Show gridlines" />
                    <Toggle checked={titles} onChange={setTitles} label="Print sheet names" />
                  </div>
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
