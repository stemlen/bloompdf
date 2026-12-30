import type { Metadata } from "next";

export const SITE = "https://bloompdf.app";
export const EDITOR = "https://editor.bloompdf.app/";

/** Turns data into a string that is safe inside a <script> tag. */
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

/** Share pictures are made by scripts/make-share-images.mjs. */
export const shareImage = (name: string) => `${SITE}/og/${name}.jpg`;

/** Titles, canonical address and share card for one page. */
export function pageMetadata({ path, title, description, image = "home", imageAlt, article, keywords }: { path: string; title: string; description: string; image?: string; imageAlt?: string; article?: { published: string; modified?: string; author: string }; keywords?: string[] }): Metadata {
  const url = `${SITE}${path}`;
  const images = [{ url: shareImage(image), width: 1200, height: 630, alt: imageAlt ?? title }];
  return {
    title: { absolute: title },
    description,
    keywords,
    alternates: { canonical: url, types: { "application/rss+xml": [{ url: `${SITE}/feed.xml`, title: "BloomPDF guides" }] } },
    openGraph: {
      title,
      description,
      url,
      siteName: "BloomPDF",
      locale: "en_US",
      images,
      ...(article ? { type: "article", publishedTime: article.published, modifiedTime: article.modified ?? article.published, authors: [article.author] } : { type: "website" }),
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
