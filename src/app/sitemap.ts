import type { MetadataRoute } from "next";
import { blogPosts } from "@/lib/blogPosts";
import { SITE } from "@/lib/site";
import { tools } from "@/lib/tools";

export const dynamic = "force-static";

/** Day the tool pages last changed. */
const TOOLS_CHANGED = "2027-01-01";

/** `lastModified` is given only where we know it, so search engines can trust it. */
export default function sitemap(): MetadataRoute.Sitemap {
  const newest = blogPosts.map((p) => p.updated ?? p.date).sort().at(-1);
  return [
    { url: SITE },
    { url: `${SITE}/ai-pdf-editor`, lastModified: "2026-12-25", images: [`${SITE}/guides/ai-rewrite.webp`] },
    { url: `${SITE}/blog`, lastModified: newest },
    ...tools.filter((t) => t.slug !== "edit-pdf").map((t) => ({ url: `${SITE}/tools/${t.slug}`, lastModified: TOOLS_CHANGED })),
    ...blogPosts.map((p) => ({
      url: `${SITE}/blog/${p.slug}`,
      lastModified: p.updated ?? p.date,
      images: p.steps?.flatMap((s) => (s.image ? [`${SITE}/guides/${s.image}.webp`] : [])),
    })),
    ...["all-pages", "about", "contact", "privacy-policy", "terms-and-conditions"].map((p) => ({ url: `${SITE}/${p}` })),
  ];
}
