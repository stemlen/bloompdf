import { blogPosts, guideCategories } from "@/lib/blogPosts";
import { EDITOR, SITE } from "@/lib/site";
import { tools } from "@/lib/tools";

export const dynamic = "force-static";

/** A plain summary of the site for AI assistants. See llmstxt.org. */
export function GET() {
  const text = `# BloomPDF

> Free, open-source PDF tools and a PDF editor that run in the web browser. Files are processed on the visitor's own device and are not uploaded. No account, no watermark, no daily limit. Files can be up to 100 MB each.

BloomPDF is made by Stemlen Private Limited. The source code is at https://github.com/stemlen/bloompdf under the MIT licence.

## PDF editor

- [BloomPDF editor](${EDITOR}): change existing text, add text and pictures, highlight, draw, sign, add links, redact, arrange pages, read scans, and save as PDF, Word and other formats

## Tools

${tools.filter((t) => t.slug !== "edit-pdf").map((t) => `- [${t.name}](${SITE}/tools/${t.slug}): ${t.description}`).join("\n")}
${guideCategories.map((c) => `\n## ${c}\n\n${blogPosts.filter((p) => p.category === c).map((p) => `- [${p.title}](${SITE}/blog/${p.slug}): ${p.answer ?? p.description}`).join("\n")}\n`).join("")}`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
