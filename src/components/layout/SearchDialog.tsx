"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { getToolBySlug, getToolUrl, searchTools, type Tool } from "@/lib/tools";
import { ToolIcon } from "@/components/icons/ToolIcons";
import { cn } from "@/lib/utils";

const COMMON = ["merge-pdf", "compress-pdf", "pdf-forms", "pdf-to-word", "jpg-to-pdf", "split-pdf"];

/** Full-window search. Opens from the header button or with Ctrl/⌘ + K. */
export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const typed = query.trim().length > 0;
  const results: Tool[] = typed ? searchTools(query).slice(0, 8) : COMMON.map((s) => getToolBySlug(s)!);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      setQuery("");
      setActive(0);
      d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open]);

  const go = (tool: Tool) => {
    onClose();
    const url = getToolUrl(tool.slug);
    if (url.startsWith("http")) window.location.assign(url);
    else router.push(url);
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label="Search tools"
      className="m-0 mx-auto mt-[8vh] w-[min(640px,calc(100vw-2rem))] max-h-[80vh] rounded-2xl bg-popover p-0 text-foreground shadow-pop backdrop:bg-black/50 open:animate-fade-in"
    >
      {open && <div className="flex max-h-[80vh] flex-col">
        <div className="flex items-center gap-3 border-b border-border px-5">
          <Search className="h-5 w-5 flex-shrink-0 text-muted-foreground" aria-hidden />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter" && results[active]) {
                e.preventDefault();
                go(results[active]);
              }
            }}
            placeholder="What do you need to do?"
            aria-label="What do you need to do?"
            role="combobox"
            aria-expanded
            aria-controls="tool-search-results"
            aria-activedescendant={results[active] ? `search-${results[active].slug}` : undefined}
            className="h-16 min-w-0 flex-1 bg-transparent text-[18px] placeholder:text-muted-foreground focus:outline-none"
          />
          <button type="button" onClick={onClose} aria-label="Close search" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-2">
          <p className="px-3 pb-1 pt-2 text-[14px] text-muted-foreground" aria-live="polite">
            {!typed ? "Used most often" : results.length ? "Tools that can help" : ""}
          </p>
          {typed && results.length === 0 && (
            <p className="px-3 pb-6 pt-1 text-[16px]">
              Nothing matches “{query}”. Try a simpler word, such as <em>smaller</em>, <em>sign</em> or <em>photo</em>.
            </p>
          )}
          <ul id="tool-search-results" role="listbox">
            {results.map((tool, i) => (
              <li
                key={tool.slug}
                id={`search-${tool.slug}`}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => go(tool)}
                className={cn("flex cursor-pointer items-center gap-4 rounded-lg px-3 py-2.5", i === active && "bg-muted")}
              >
                <ToolIcon slug={tool.slug} size={40} />
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug">{tool.name}</span>
                  <span className="block text-[15px] leading-snug text-muted-foreground">{tool.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>}
    </dialog>
  );
}
