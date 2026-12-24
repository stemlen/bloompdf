"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Combine, Loader2, Plus, X } from "lucide-react";
import { getPDFPageCount, mergePDFs, MAX_FILE_COUNT } from "@/lib/mergePdf";
import { bytesToBlob, extOf, MAX_FILE_BYTES, MIME } from "@/lib/fileUtils";
import { openPdf } from "@/lib/pdfjs";
import { cn, formatFileSize } from "@/lib/utils";
import { Notice, Panel, PrimaryButton, ProgressCard, ResultCard, Stage, UploadZone, Workspace, useJob } from "./kit";

interface Item {
  id: string;
  file: File;
  /** undefined while reading, null when the file can't be used */
  pages: number | null | undefined;
  cover?: string;
}

async function renderCover(file: File): Promise<string> {
  const pdf = await openPdf(file);
  try {
    const page = await pdf.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 360 / base.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvasContext: canvas.getContext("2d")!, viewport, canvas } as never).promise;
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    pdf.loadingTask.destroy();
  }
}

const iconButton = "flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30";

export function MergePDFTool() {
  const [items, setItems] = useState<Item[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const addRef = useRef<HTMLInputElement>(null);
  const dragFrom = useRef<number | null>(null);
  const alive = useRef(true);
  const job = useJob();

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const patch = (id: string, change: Partial<Item>) => alive.current && setItems((all) => all.map((i) => (i.id === id ? { ...i, ...change } : i)));

  const add = async (files: File[]) => {
    setProblem(null);
    job.reset();
    const good = files.filter((f) => extOf(f.name) === "pdf" && f.size > 0 && f.size <= MAX_FILE_BYTES);
    if (good.length < files.length) setProblem("Some files were left out. Only PDFs up to 100 MB can be joined.");
    const room = MAX_FILE_COUNT - items.length;
    if (good.length > room) setProblem(`You can join up to ${MAX_FILE_COUNT} files at once, so the rest were left out.`);
    const fresh: Item[] = good.slice(0, room).map((file) => ({ id: crypto.randomUUID(), file, pages: undefined }));
    setItems((all) => [...all, ...fresh]);

    for (const item of fresh) {
      try {
        patch(item.id, { pages: await getPDFPageCount(item.file) });
        renderCover(item.file).then((cover) => patch(item.id, { cover }), () => {});
      } catch {
        patch(item.id, { pages: null });
      }
    }
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    job.reset();
    setItems((all) => {
      const next = [...all];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  };

  const remove = (id: string) => {
    job.reset();
    setItems((all) => all.filter((i) => i.id !== id));
  };

  const reset = () => {
    setItems([]);
    setProblem(null);
    job.reset();
  };

  const bad = items.filter((i) => i.pages === null);
  const reading = items.some((i) => i.pages === undefined);
  const totalPages = items.reduce((n, i) => n + (i.pages ?? 0), 0);
  const totalSize = items.reduce((n, i) => n + i.file.size, 0);
  const busy = job.status === "working";

  const start = () =>
    job.run(async (report) => {
      const bytes = await mergePDFs(items.map((i) => i.file), (pct) => report(pct, "Joining your files"));
      return [{ name: "merged.pdf", blob: bytesToBlob(bytes, MIME.pdf) }];
    });

  return (
    <Workspace
      empty={items.length === 0}
      main={
        <Stage>
          {items.length === 0 ? (
            <div className="m-auto w-full max-w-2xl">
              <UploadZone accept={[".pdf"]} multiple onFiles={add} onError={setProblem} title="Choose the PDFs to join" hint="Pick two or more. You can put them in order next." />
              {problem && (
                <div className="mt-4">
                  <Notice tone="error">{problem}</Notice>
                </div>
              )}
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (dragFrom.current === null) setOver(true);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setOver(false);
                if (e.dataTransfer.files.length) add(Array.from(e.dataTransfer.files));
              }}
              className={cn("min-h-full rounded-xl", over && "outline-dashed outline-2 outline-primary")}
            >
              <ol className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-4 sm:gap-5">
                {items.map((item, i) => (
                  <li
                    key={item.id}
                    draggable={!busy}
                    onDragStart={() => (dragFrom.current = i)}
                    onDragEnd={() => (dragFrom.current = null)}
                    onDragEnter={() => {
                      const from = dragFrom.current;
                      if (from === null || from === i) return;
                      dragFrom.current = i;
                      move(from, i);
                    }}
                    className={cn("flex cursor-grab flex-col rounded-lg border bg-card active:cursor-grabbing", item.pages === null ? "border-destructive" : "border-border")}
                  >
                    <div className="relative flex h-[190px] items-center justify-center rounded-t-lg border-b border-border bg-muted p-3">
                      {item.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.cover} alt="" draggable={false} className="max-h-full max-w-full bg-white shadow-page" />
                      ) : item.pages === null ? (
                        <span className="px-2 text-center text-[15px] font-semibold text-destructive">Can&apos;t open this file</span>
                      ) : (
                        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                      )}
                      <span className="absolute left-2 top-2 flex h-8 min-w-[32px] items-center justify-center rounded-md bg-foreground px-2 text-[16px] font-bold text-background">{i + 1}</span>
                    </div>
                    <div className="flex-1 px-3 pt-2.5">
                      <p className="truncate text-[16px] font-semibold" title={item.file.name}>
                        {item.file.name}
                      </p>
                      <p className="text-[15px] text-muted-foreground">{item.pages === undefined ? "Reading…" : item.pages === null ? "It may be locked or damaged" : `${item.pages} ${item.pages === 1 ? "page" : "pages"}`}</p>
                    </div>
                    <div className="flex items-center justify-between p-1.5">
                      <button type="button" className={iconButton} disabled={i === 0 || busy} onClick={() => move(i, i - 1)} aria-label={`Move ${item.file.name} earlier`}>
                        <ArrowLeft className="h-5 w-5" />
                      </button>
                      <button type="button" className={iconButton} disabled={busy} onClick={() => remove(item.id)} aria-label={`Remove ${item.file.name}`}>
                        <X className="h-5 w-5" />
                      </button>
                      <button type="button" className={iconButton} disabled={i === items.length - 1 || busy} onClick={() => move(i, i + 1)} aria-label={`Move ${item.file.name} later`}>
                        <ArrowRight className="h-5 w-5" />
                      </button>
                    </div>
                  </li>
                ))}
                {items.length < MAX_FILE_COUNT && !busy && (
                  <li>
                    <button type="button" onClick={() => addRef.current?.click()} className="flex h-full min-h-[190px] w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-input text-[16px] font-semibold hover:border-primary hover:bg-accent">
                      <Plus className="h-6 w-6" aria-hidden /> Add more
                    </button>
                    <input
                      ref={addRef}
                      type="file"
                      accept=".pdf"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        add(Array.from(e.target.files ?? []));
                        e.target.value = "";
                      }}
                    />
                  </li>
                )}
              </ol>
            </div>
          )}
        </Stage>
      }
      panel={
        <Panel
          title="Merge PDF"
          footer={
            job.status !== "done" ? (
              <PrimaryButton onClick={start} disabled={items.length < 2 || reading || bad.length > 0} loading={busy} icon={<Combine className="h-5 w-5" />}>
                {busy ? "Joining…" : "Merge PDFs"}
              </PrimaryButton>
            ) : undefined
          }
        >
          {job.status === "done" ? (
            <ResultCard title="Your PDFs are joined" description={`${items.length} files, ${totalPages} pages in all.`} outputs={job.outputs} onReset={reset} resetLabel="Join other files" />
          ) : (
            <>
              <div>
                <h3 className="text-[18px] font-bold">
                  {items.length} {items.length === 1 ? "file" : "files"}
                </h3>
                <p className="text-[16px] text-muted-foreground">
                  {totalPages} pages · {formatFileSize(totalSize)}
                </p>
              </div>
              <p className="text-[16px]">
                {items.length < 2 ? "Add at least one more PDF to join them." : "They'll be joined in the order shown. Drag a file to move it, or use its arrows."}
              </p>
              {items.length > 1 && (
                <button
                  type="button"
                  className="link"
                  disabled={busy}
                  onClick={() => {
                    job.reset();
                    setItems((all) => [...all].sort((a, b) => a.file.name.localeCompare(b.file.name, undefined, { numeric: true })));
                  }}
                >
                  Sort by name
                </button>
              )}
              {bad.length > 0 && <Notice tone="error">Remove the file that can&apos;t be opened, or unlock or repair it first.</Notice>}
              {problem && <Notice tone="warn" onDismiss={() => setProblem(null)}>{problem}</Notice>}
              {busy && <ProgressCard pct={job.progress} stage={job.stage} />}
              {job.error && <Notice tone="error">{job.error}</Notice>}
            </>
          )}
        </Panel>
      }
    />
  );
}
