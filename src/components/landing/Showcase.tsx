"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** Real screenshots of the tools, made by scripts/make-screens.mjs. */
const VIEWS = [
  { id: "compress", slug: "compress-pdf", label: "Make a file smaller", text: "This 3.2 MB report came out at 130 KB. You see the size before and after, and can aim for an exact limit such as 500 KB." },
  { id: "forms", slug: "pdf-forms", label: "Fill in and sign a form", text: "Click a box on the page and type. Draw or type your signature, then click where it should go." },
  { id: "organize", slug: "organize-pdf", label: "Put pages in order", text: "Drag pages where you want them. Turn, delete or add pages while you're there." },
  { id: "word", slug: "word-to-pdf", label: "Convert a Word document", text: "Headings, tables and pictures are kept, and people can still search and copy the text." },
];

export function Showcase() {
  const [active, setActive] = useState(0);
  return (
    <section className="border-t border-border bg-muted py-16 sm:py-24" aria-labelledby="showcase-title">
      <div className="wrap">
        <h2 id="showcase-title" className="h2 max-w-[22ch]">
          Choose a file, make your changes, save it
        </h2>
        <p className="lede mt-3 max-w-[56ch]">Every tool is laid out the same way, so once you&apos;ve used one you know them all.</p>

        <div className="mt-10 grid gap-8 lg:grid-cols-[320px_1fr] lg:gap-12">
          <div className="border-t border-border">
            {VIEWS.map((v, i) => (
              <div key={v.id} className="border-b border-border">
                <button
                  type="button"
                  aria-expanded={i === active}
                  onClick={() => setActive(i)}
                  className={cn("w-full py-4 text-left text-[18px] font-semibold", i === active ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
                >
                  {v.label}
                </button>
                {i === active && (
                  <div className="pb-5 animate-fade-in">
                    <p className="text-[17px] text-muted-foreground">{v.text}</p>
                    <Link href={`/tools/${v.slug}`} className="link mt-3 inline-block">
                      Open this tool
                    </Link>
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="self-start overflow-hidden rounded-xl border border-border bg-card shadow-page">
            {VIEWS.map((v, i) =>
              (["light", "dark"] as const).map((theme) => (
                <Image
                  key={v.id + theme}
                  src={`/screens/${v.id}-${theme}.webp`}
                  alt={i === active ? `BloomPDF's “${v.label}” tool with a sample document open` : ""}
                  width={1600}
                  height={1000}
                  loading="lazy"
                  className={cn("h-auto w-full", i !== active ? "hidden" : theme === "light" ? "dark:hidden" : "hidden dark:block")}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
