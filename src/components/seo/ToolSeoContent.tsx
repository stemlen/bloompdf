import Link from "next/link";
import { Plus } from "lucide-react";
import { getGuideForTool, getMoreGuidesForTool } from "@/lib/blogPosts";
import type { ToolSeoData } from "@/lib/seoData";
import { getToolsByCategory, tools, type Tool } from "@/lib/tools";
import { ToolRow } from "@/components/landing/ToolDirectory";

const COMPARE: [string, string, string, string][] = [
  ["Where your file is processed", "On your device", "On their servers", "On Adobe's servers"],
  ["Price", "Free", "Free with limits, or paid", "Subscription"],
  ["Account", "Not needed", "Optional", "Adobe ID"],
  ["Largest file", "100 MB", "Depends on plan", "Depends on plan"],
  ["Source code", "Open, on GitHub", "Closed", "Closed"],
];

export function ToolSeoContent({ tool, seoData }: { tool: Tool; seoData: ToolSeoData }) {
  const related = [...getToolsByCategory(tool.categoryId), ...tools].filter((t, i, all) => t.slug !== tool.slug && all.findIndex((x) => x.slug === t.slug) === i).slice(0, 4);

  const guide = getGuideForTool(tool.slug);
  const guides = getMoreGuidesForTool(tool.slug);

  return (
    <div className="mt-20">
      <section className="border-t border-border py-14 sm:py-16">
        <div className="wrap grid gap-8 lg:grid-cols-[4fr_8fr] lg:gap-16">
          <div>
            <h2 className="h2">How it works</h2>
            {guide && (
              <p className="mt-4 text-[17px]">
                <Link href={`/blog/${guide.slug}`} className="link">
                  {guide.title}
                </Link>
                <span className="block text-muted-foreground">Step-by-step guide with pictures</span>
              </p>
            )}
          </div>
          <ol className="grid gap-8 md:grid-cols-3">
            {seoData.howToSteps.map((step, i) => (
              <li key={step.name}>
                <p className="text-[1.75rem] font-bold leading-none text-primary">{i + 1}</p>
                <h3 className="mt-3 text-[18px] font-bold leading-snug">{step.name}</h3>
                <p className="mt-1.5 text-[16px] text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-border py-14 sm:py-16">
        <div className="wrap grid gap-8 lg:grid-cols-[4fr_8fr] lg:gap-16">
          <h2 className="h2">Questions</h2>
          <div className="border-t border-border">
            {seoData.faqs.map((faq) => (
              <details key={faq.question} className="group border-b border-border">
                <summary className="flex list-none items-center justify-between gap-6 py-4 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <Plus className="h-5 w-5 flex-shrink-0 text-muted-foreground transition-transform group-open:rotate-45" aria-hidden />
                </summary>
                <p className="max-w-[62ch] pb-5 text-[17px] text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border py-14 sm:py-16">
        <div className="wrap grid gap-8 lg:grid-cols-[4fr_8fr] lg:gap-16">
          <h2 className="h2">How BloomPDF compares</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-[16px]">
              <thead>
                <tr className="border-b-2 border-foreground">
                  <th className="py-3 pr-4 font-semibold">
                    <span className="sr-only">Feature</span>
                  </th>
                  <th className="py-3 pr-4 font-bold">BloomPDF</th>
                  <th className="py-3 pr-4 font-semibold text-muted-foreground">iLovePDF</th>
                  <th className="py-3 font-semibold text-muted-foreground">Adobe Acrobat online</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map(([label, us, a, b]) => (
                  <tr key={label} className="border-b border-border align-top">
                    <th scope="row" className="py-3 pr-4 font-normal text-muted-foreground">
                      {label}
                    </th>
                    <td className="py-3 pr-4 font-semibold">{us}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{a}</td>
                    <td className="py-3 text-muted-foreground">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="border-t border-border py-14 sm:py-16">
        <div className="wrap grid gap-8 lg:grid-cols-[4fr_8fr] lg:gap-16">
          <h2 className="h2">You might also need</h2>
          <ul className="grid gap-x-10 sm:grid-cols-2">
            {related.map((t) => (
              <li key={t.slug}>
                <ToolRow tool={t} />
              </li>
            ))}
          </ul>
          {guides.length > 0 && (
            <>
              <h2 className="h2">Helpful guides</h2>
              <ul className="grid gap-x-10 sm:grid-cols-2">
                {guides.map((g) => (
                  <li key={g.slug} className="border-b border-border">
                    <Link href={`/blog/${g.slug}`} className="block py-4 text-[17px] font-semibold underline-offset-4 hover:underline">
                      {g.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
