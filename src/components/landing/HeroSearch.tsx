"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { searchTools, getToolUrl } from "@/lib/tools";
import { ToolIcon } from "@/components/icons/ToolIcons";
import { cn } from "@/lib/utils";

/** Big "what do you want to do?" search that jumps straight into a tool. */
export function HeroSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const results = q.trim() ? searchTools(q).slice(0, 6) : [];

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const go = (slug: string) => {
    const url = getToolUrl(slug);
    if (url.startsWith("http")) window.open(url, "_blank", "noopener");
    else router.push(url);
  };

  return (
    <div ref={box} className="relative w-full max-w-xl">
      <div className="group flex items-center gap-3 h-14 pl-5 pr-2 rounded-2xl bg-card border border-border shadow-[0_10px_30px_-12px_rgba(184,58,87,0.25)] focus-within:border-primary/60 focus-within:ring-4 focus-within:ring-primary/10 transition">
        <Search className="w-5 h-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && results[active]) {
              go(results[active].slug);
            } else if (e.key === "Escape") setOpen(false);
          }}
          placeholder="Search tools — try “compress” or “sign”"
          aria-label="Search PDF tools"
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls="hero-search-results"
          className="flex-1 bg-transparent text-[15px] text-foreground placeholder:text-muted-foreground/80 focus:outline-none min-w-0"
        />
        <a
          href="#tools"
          className="hidden sm:inline-flex items-center h-10 px-4 rounded-xl bg-primary text-primary-foreground text-[13.5px] font-semibold hover:brightness-105 transition"
        >
          Browse tools
        </a>
      </div>
      {open && q.trim() && (
        <div
          id="hero-search-results"
          role="listbox"
          className="absolute z-30 left-0 right-0 mt-2 rounded-2xl border border-border bg-popover shadow-xl p-2 animate-fade-in"
        >
          {results.length === 0 ? (
            <p className="px-3 py-4 text-[13px] text-muted-foreground">No tool matches “{q}”. Try “merge”, “word” or “password”.</p>
          ) : (
            results.map((t, i) => (
              <button
                key={t.slug}
                type="button"
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(t.slug)}
                className={cn("w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition", i === active ? "bg-muted" : "")}
              >
                <ToolIcon slug={t.slug} size={34} />
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold text-foreground">{t.name}</span>
                  <span className="block text-[12px] text-muted-foreground truncate">{t.description}</span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
