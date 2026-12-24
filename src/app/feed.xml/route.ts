import { blogPosts } from "@/lib/blogPosts";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

const x = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function GET() {
  const items = [...blogPosts]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((p) => `<item><title>${x(p.title)}</title><link>${SITE}/blog/${p.slug}</link><guid>${SITE}/blog/${p.slug}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><category>${x(p.category)}</category><description>${x(p.description)}</description></item>`);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>BloomPDF guides</title><link>${SITE}/blog</link><atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/><description>Step-by-step help with PDFs, with pictures.</description><language>en</language>
${items.join("\n")}
</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
