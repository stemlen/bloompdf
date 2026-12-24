"use client";

import { useMemo, useState } from "react";
import { FileText, Upload } from "lucide-react";
import { decodeText, textToPdf, type TextAlign, type TextFont } from "@/lib/textToPdf";
import type { PageSizeName } from "@/lib/htmlRender";
import { baseName, bytesToBlob, MIME, MAX_FILE_BYTES } from "@/lib/fileUtils";
import { cn } from "@/lib/utils";
import {
  Notice, Panel, PdfThumbs, PrimaryButton, ProgressCard, RangeField, ResultCard, Section,
  Segmented, Stage, Toggle, Workspace, useJob,
} from "./kit";

export function TextToPdfTool() {
  const [text, setText] = useState("");
  const [name, setName] = useState("document");
  const [font, setFont] = useState<TextFont>("sans");
  const [size, setSize] = useState(12);
  const [lineHeight, setLineHeight] = useState(1.5);
  const [align, setAlign] = useState<TextAlign>("left");
  const [pageSize, setPageSize] = useState<PageSizeName>("A4");
  const [orientation, setOrientation] = useState<"portrait" | "landscape">("portrait");
  const [margin, setMargin] = useState<"small" | "normal" | "large">("normal");
  const [pageNumbers, setPageNumbers] = useState(true);
  const job = useJob();

  const stats = useMemo(() => ({ chars: text.length, words: text.trim() ? text.trim().split(/\s+/).length : 0 }), [text]);

  const load = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_FILE_BYTES) return job.setError("That file is too large.");
    setText(decodeText(new Uint8Array(await f.arrayBuffer())));
    setName(baseName(f.name));
    job.reset();
  };

  const start = () => {
    if (!text.trim()) return job.setError("Type or upload some text first.");
    job.run(async (report) => {
      const bytes = await textToPdf(text, {
        font,
        fontSize: size,
        lineHeight,
        align,
        pageSize,
        orientation,
        marginPt: margin === "small" ? 36 : margin === "normal" ? 60 : 90,
        pageNumbers,
        title: name,
        onProgress: report,
      });
      return [{ name: `${name || "document"}.pdf`, blob: bytesToBlob(bytes, MIME.pdf) }];
    });
  };

  const output = job.outputs[0]?.blob ?? null;
  const family = font === "serif" ? "Georgia, 'Times New Roman', serif" : font === "mono" ? "Menlo, Consolas, monospace" : "Helvetica, Arial, sans-serif";

  return (
    <Workspace
      main={
        <Stage className="gap-3">
          {output ? (
            <PdfThumbs source={output} />
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 h-9 px-3.5 rounded-full border border-border bg-card text-[15px] font-semibold text-foreground cursor-pointer hover:border-primary/60 transition">
                  <Upload className="w-4 h-4 text-primary" /> Open .txt file
                  <input type="file" accept=".txt,.text,.md,.csv,.log" className="sr-only" data-testid="file-input" onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                <span className="text-[14px] text-muted-foreground tabular-nums">{stats.words.toLocaleString()} words · {stats.chars.toLocaleString()} characters</span>
              </div>
              <div className="flex-1 flex justify-center">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Start typing, paste text, or open a .txt file…"
                  aria-label="Text to convert"
                  data-testid="text-input"
                  className={cn(
                    "w-full max-w-[720px] min-h-[460px] h-full rounded-lg border border-input bg-white text-neutral-900 p-10  resize-none focus:outline-none focus:ring-2 focus:ring-primary/20"
                  )}
                  style={{ fontFamily: family, fontSize: `${size}pt`, lineHeight, textAlign: align }}
                />
              </div>
            </>
          )}
        </Stage>
      }
      panel={
        <Panel
          title="Text to PDF"
          subtitle="Real, selectable text — not a picture"
          footer={
            job.status !== "done" ? (
              <PrimaryButton onClick={start} disabled={!text.trim()} loading={job.status === "working"} icon={<FileText className="w-5 h-5" />}>
                {job.status === "working" ? "Creating PDF…" : "Create PDF"}
              </PrimaryButton>
            ) : undefined
          }
        >
          {job.status === "done" ? (
            <ResultCard outputs={job.outputs} onReset={() => job.reset()} resetLabel="Keep editing" />
          ) : (
            <>
              <Section label="Font">
                <Segmented value={font} onChange={setFont} options={[{ value: "sans", label: "Sans" }, { value: "serif", label: "Serif" }, { value: "mono", label: "Mono" }]} />
              </Section>
              <RangeField label="Font size" value={size} onChange={setSize} min={8} max={28} format={(v) => `${v} pt`} />
              <RangeField label="Line spacing" value={lineHeight} onChange={setLineHeight} min={1} max={2.5} step={0.05} format={(v) => v.toFixed(2)} />
              <Section label="Alignment">
                <Segmented value={align} onChange={setAlign} cols={4} options={[{ value: "left", label: "Left" }, { value: "center", label: "Center" }, { value: "right", label: "Right" }, { value: "justify", label: "Justify" }]} />
              </Section>
              <Section label="Page">
                <Segmented value={pageSize} onChange={setPageSize} options={[{ value: "A4", label: "A4" }, { value: "Letter", label: "Letter" }, { value: "Legal", label: "Legal" }]} />
                <Segmented value={orientation} onChange={setOrientation} cols={2} options={[{ value: "portrait", label: "Portrait" }, { value: "landscape", label: "Landscape" }]} />
                <Segmented value={margin} onChange={setMargin} options={[{ value: "small", label: "Narrow" }, { value: "normal", label: "Normal" }, { value: "large", label: "Wide" }]} />
              </Section>
              <Toggle checked={pageNumbers} onChange={setPageNumbers} label="Page numbers" />
              {job.status === "working" && <ProgressCard pct={job.progress} stage={job.stage} />}
              {job.error && <Notice tone="error" onDismiss={() => job.setError(null)}>{job.error}</Notice>}
            </>
          )}
        </Panel>
      }
    />
  );
}
