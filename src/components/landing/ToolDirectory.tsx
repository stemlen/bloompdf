"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { categories } from "@/lib/categories";
import { getToolBySlug, getToolsByCategory, getToolUrl, searchTools, tools, type Tool } from "@/lib/tools";
import { useFavorites } from "@/lib/hooks/useFavorites";
import { useRecent } from "@/lib/hooks/useRecent";
import { ToolIcon } from "@/components/icons/ToolIcons";

export function ToolRow({ tool }: { tool: Tool }) {
  return (
    <Link href={getToolUrl(tool.slug)} className="-mx-3 flex items-start gap-4 rounded-xl p-3 hover:bg-muted">
      <ToolIcon slug={tool.slug} size={44} className="flex-shrink-0" />
      <span className="min-w-0 pt-0.5">
        <span className="block text-[17px] font-semibold leading-snug">{tool.name}</span>
        <span className="block text-[16px] leading-snug text-muted-foreground">{tool.description}</span>
      </span>
    </Link>
  );
}

function Group({ id, title, items }: { id: string; title: string; items: Tool[] }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="border-t border-border py-9 first:border-t-0 first:pt-0">
      <h3 id={`${id}-title`} className="h3 mb-3">
        {title}
      </h3>
      <ul className="grid gap-x-10 gap-y-1 sm:grid-cols-2">
        {items.map((t) => (
          <li key={t.slug}>
            <ToolRow tool={t} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Every tool on one page, grouped by what people want to get done. */
export function ToolDirectory() {
  const [query, setQuery] = useState("");
  const { favorites, mounted } = useFavorites();
  const { recentSlugs, mounted: recentReady } = useRecent();
  const typed = query.trim().length > 0;
  const results = typed ? searchTools(query) : [];

  const yours = mounted && recentReady ? ([...new Set([...favorites, ...recentSlugs])].map(getToolBySlug).filter(Boolean) as Tool[]).slice(0, 6) : [];

  return (
    <section id="tools" className="border-t border-border py-16 sm:py-24">
      <div className="wrap grid gap-10 lg:grid-cols-[280px_1fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="h2">All {tools.length} tools</h2>
          <div className="relative mt-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Try “make smaller”"
              aria-label="Filter the tools"
              className="h-12 w-full rounded-lg border border-input pl-11 pr-11 text-[17px] placeholder:text-muted-foreground"
            />
            {typed && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear" className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
          {!typed && (
            <nav aria-label="Tool groups" className="mt-6 hidden lg:block">
              <ul>
                {categories.map((c) => (
                  <li key={c.id}>
                    <a href={`#${c.id}`} className="block py-1.5 text-[17px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                      {c.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>

        <div aria-live="polite">
          {typed ? (
            results.length > 0 ? (
              <Group id="results" title={results.length === 1 ? "1 tool can help" : `${results.length} tools can help`} items={results} />
            ) : (
              <p className="text-[18px]">
                Nothing matches “{query}”. Try a simpler word, or{" "}
                <button type="button" onClick={() => setQuery("")} className="link">
                  see all the tools
                </button>
                .
              </p>
            )
          ) : (
            <>
              {yours.length > 0 && <Group id="yours" title="Your tools" items={yours} />}
              {categories.map((c) => (
                <Group key={c.id} id={c.id} title={c.label} items={getToolsByCategory(c.id)} />
              ))}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
