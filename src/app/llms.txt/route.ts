import { blogPosts, guideCategories } from "@/lib/blogPosts";
import { EDITOR, SITE } from "@/lib/site";
import { tools } from "@/lib/tools";

export const dynamic = "force-static";

/** A plain summary of the site for AI assistants. See llmstxt.org. */
export function GET() {
  const text = `# BloomPDF

> A free AI PDF editor and open-source PDF tools that run in the web browser. Files are processed on the visitor's own device and are not uploaded. No account and no watermark. Files can be up to 100 MB each. The editor's AI is optional: when it is used, the text of the pages it reads is sent to an AI service, and it has a daily free limit.

BloomPDF is made by Stemlen Private Limited. The source code is at https://github.com/stemlen/bloompdf under the MIT licence.

## AI PDF editor

- [About the AI PDF editor](${SITE}/ai-pdf-editor): what it does, what it costs (nothing) and what is sent where
- [Open the AI PDF editor](${EDITOR}): tell the AI what to change (rewrite, translate, fill in forms, summarise, answer questions), or change existing text, add text and pictures, highlight, draw, sign, add links, redact, arrange pages, read scans, and save as PDF, Word and other formats

## Tools

${tools.filter((t) => t.slug !== "edit-pdf").map((t) => `- [${t.name}](${SITE}/tools/${t.slug}): ${t.description}`).join("\n")}
${guideCategories.map((c) => `\n## ${c}\n\n${blogPosts.filter((p) => p.category === c).map((p) => `- [${p.title}](${SITE}/blog/${p.slug}): ${p.answer ?? p.description}`).join("\n")}\n`).join("")}`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
