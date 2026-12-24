"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Loader2, LockKeyhole } from "lucide-react";
import { getToolBySlug, tools, type Tool } from "@/lib/tools";
import { extOf, MAX_FILE_BYTES } from "@/lib/fileUtils";
import { setHandoff } from "@/lib/handoff";
import { ToolIcon } from "@/components/icons/ToolIcons";
import { cn, formatFileSize } from "@/lib/utils";

const ACCEPT = [...new Set(tools.flatMap((t) => t.acceptedTypes))].join(",");

/** For a single PDF, the order people most often want things in. */
const PDF_ORDER = ["compress-pdf", "pdf-forms", "pdf-to-word", "split-pdf", "organize-pdf", "remove-pages", "rotate-pdf", "protect-pdf"];

interface Picked {
  files: File[];
  matches: Tool[];
  locked: boolean;
}

function findTools(files: File[]): Tool[] {
  const local = tools.filter((t) => t.slug !== "edit-pdf");
  const fits = local.filter((t) => files.every((f) => t.acceptedTypes.includes(`.${extOf(f.name)}`)));
  const usable = files.length > 1 ? fits.filter((t) => t.acceptMultiple) : fits.filter((t) => t.slug !== "unlock-pdf");
  const rank = (t: Tool) => (PDF_ORDER.includes(t.slug) ? PDF_ORDER.indexOf(t.slug) : 99);
  return usable.sort((a, b) => rank(a) - rank(b));
}

export function FileStart() {
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [showAll, setShowAll] = useState(false);

  const take = async (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (files.length === 0) return;
    setError(null);
    setShowAll(false);

    const big = files.find((f) => f.size > MAX_FILE_BYTES);
    if (big) return setError(`“${big.name}” is ${formatFileSize(big.size)}. The largest file BloomPDF can open is 100 MB.`);
    const empty = files.find((f) => f.size === 0);
    if (empty) return setError(`“${empty.name}” is empty, so there's nothing to open.`);

    const matches = findTools(files);
    if (matches.length === 0) {
      const mixed = new Set(files.map((f) => extOf(f.name))).size > 1;
      return setError(
        mixed || files.length > 1
          ? "Those files can't be used together. Choose several PDFs, several pictures, or one file at a time."
          : `BloomPDF can't open “${files[0].name}”. It works with PDF, Word, Excel, PowerPoint, picture, HTML, Markdown and text files.`
      );
    }

    let locked = false;
    if (files.length === 1 && extOf(files[0].name) === "pdf") {
      setChecking(true);
      try {
        const { isPDFEncrypted } = await import("@/lib/unlockPdf");
        locked = await isPDFEncrypted(files[0]);
      } catch {
        /* treat as unlocked; the tool itself will explain any problem */
      }
      setChecking(false);
    }
    setPicked({ files, matches, locked });
  };

  const open = (tool: Tool) => {
    if (!picked) return;
    setHandoff(picked.files);
    router.push(`/tools/${tool.slug}`);
  };

  const reset = () => {
    setPicked(null);
    setError(null);
  };

  const input = (
    <input
      id={inputId}
      ref={inputRef}
      type="file"
      multiple
      accept={ACCEPT}
      className="sr-only"
      data-testid="start-input"
      onChange={(e) => {
        take(e.target.files);
        e.target.value = "";
      }}
    />
  );

  if (picked) {
    const [first] = picked.files;
    const total = picked.files.reduce((n, f) => n + f.size, 0);
    const title = picked.files.length === 1 ? first.name : `${picked.files.length} files`;
    const shown = showAll ? picked.matches : picked.matches.slice(0, 8);
    const unlock = getToolBySlug("unlock-pdf")!;
    return (
      <div className="rounded-2xl border border-border bg-card p-5 animate-fade-up sm:p-7" data-testid="start-result">
        <div className="flex items-center gap-3 border-b border-border pb-5">
          <FileText className="h-6 w-6 flex-shrink-0 text-primary" aria-hidden />
          <p className="min-w-0 flex-1 truncate font-semibold" title={title}>
            {title} <span className="font-normal text-muted-foreground">· {formatFileSize(total)}</span>
          </p>
          <button type="button" onClick={reset} className="link flex-shrink-0">
            Change
          </button>
        </div>

        {picked.locked ? (
          <div className="pt-6">
            <h2 className="h3 flex items-center gap-2">
              <LockKeyhole className="h-5 w-5" aria-hidden /> This PDF is locked
            </h2>
            <p className="mt-1.5 text-muted-foreground">Unlock it first and every tool will work on it. If it asks for a password when you open it, you&apos;ll need that password.</p>
            <button type="button" onClick={() => open(unlock)} className="btn-primary mt-5">
              Unlock this PDF
            </button>
          </div>
        ) : (
          <>
            <h2 className="h3 pt-5">What would you like to do with {picked.files.length === 1 ? "it" : "them"}?</h2>
            <ul className="-mx-2 mt-2 grid sm:grid-cols-2">
              {shown.map((tool) => (
                <li key={tool.slug}>
                  <button type="button" onClick={() => open(tool)} className="flex h-full w-full items-center gap-3.5 rounded-lg p-2.5 text-left hover:bg-muted">
                    <ToolIcon slug={tool.slug} size={36} className="flex-shrink-0" />
                    <span>
                      <span className="block font-semibold leading-snug">{tool.name}</span>
                      <span className="block text-[15px] leading-snug text-muted-foreground">{tool.description}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {picked.matches.length > shown.length && (
              <button type="button" onClick={() => setShowAll(true)} className="link mt-4">
                Show {picked.matches.length - shown.length} more
              </button>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div>
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files);
        }}
        className={cn(
          "flex min-h-[300px] flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-accent px-6 py-12 text-center transition-colors sm:min-h-[380px]",
          "focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-ring",
          over ? "border-primary bg-primary/15" : "border-primary/45 hover:border-primary"
        )}
      >
        {input}
        <span className="btn-primary pointer-events-none h-14 px-8 text-[19px]">
          {checking && <Loader2 className="h-5 w-5 animate-spin" />}
          {over ? "Drop it here" : "Choose a file"}
        </span>
        <span className="mt-4 text-[18px] font-medium [@media(pointer:coarse)]:hidden">or drag one here</span>
        <span className="mt-6 max-w-[38ch] text-[16px] text-muted-foreground">PDF, Word, Excel, PowerPoint, pictures, web pages or text. We&apos;ll show you what you can do with it.</span>
      </label>
      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-[16px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
