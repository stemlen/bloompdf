import { MetadataRoute } from "next";

export const dynamic = "force-static";

/** Cloudflare's own addresses, such as the one that hides e-mail addresses. They are not pages. */
const CLOUDFLARE = "/cdn-cgi/";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: CLOUDFLARE,
      },
      {
        userAgent: [
          "GPTBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "anthropic-ai",
          "Google-Extended",
          "Googlebot",
          "Bingbot",
        ],
        allow: "/",
        disallow: CLOUDFLARE,
      },
    ],
    sitemap: "https://bloompdf.app/sitemap.xml",
    host: "https://bloompdf.app",
  };
}
