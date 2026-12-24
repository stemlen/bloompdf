import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ToolIcon } from "@/components/icons/ToolIcons";
import {
  blogPosts,
  getBlogPostBySlug,
  getRelatedPosts,
} from "@/lib/blogPosts";
import { getToolBySlug, getToolUrl } from "@/lib/tools";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return { title: "Article Not Found | BloomPDF Blog" };

  const canonicalUrl = `https://bloompdf.app/blog/${slug}`;

  return {
    title: `${post.title} | BloomPDF Blog`,
    description: post.description,
    keywords: post.tags,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: post.title,
      description: post.description,
      url: canonicalUrl,
      siteName: "BloomPDF",
      type: "article",
      publishedTime: post.date,
      authors: [post.author],
      images: [
        {
          url: "https://bloompdf.app/logo.png",
          width: 512,
          height: 512,
          alt: `BloomPDF Blog — ${post.title}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: ["https://bloompdf.app/logo.png"],
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const relatedPosts = getRelatedPosts(slug, 3);
  const relatedToolObjects = post.relatedTools
    .map((s) => getToolBySlug(s))
    .filter(Boolean);

  // Article structured data
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.date,
    author: {
      "@type": "Organization",
      name: post.author,
      url: "https://bloompdf.app",
    },
    publisher: {
      "@type": "Organization",
      name: "BloomPDF",
      url: "https://bloompdf.app",
      logo: {
        "@type": "ImageObject",
        url: "https://bloompdf.app/logo.png",
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `https://bloompdf.app/blog/${slug}`,
    },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://bloompdf.app",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: "https://bloompdf.app/blog",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.title,
        item: `https://bloompdf.app/blog/${slug}`,
      },
    ],
  };

  // Simple markdown-to-HTML conversion for paragraphs, headings, lists, tables, links, bold, inline code
  function renderMarkdown(md: string): string {
    const lines = md.trim().split("\n");
    let html = "";
    let list: "" | "ul" | "ol" = "";
    const listType = (l: string) => (/^[-*]\s/.test(l.trim()) ? "ul" : /^\d+\.\s/.test(l.trim()) ? "ol" : "");
    const closeList = () => {
      if (list) html += `</${list}>`;
      list = "";
    };
    let inTable = false;
    let tableHeaders = false;

    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];

      // Skip empty lines
      if (line.trim() === "") {
        // Items separated by blank lines are still one list.
        const next = lines.slice(i + 1).find((l) => l.trim() !== "");
        if (list && listType(next ?? "") !== list) closeList();
        if (inTable) {
          html += "</tbody></table></div>";
          inTable = false;
        }
        continue;
      }

      // Table separator line
      if (/^\|[\s-:|]+\|$/.test(line.trim())) {
        continue;
      }

      // Table rows
      if (line.trim().startsWith("|") && line.trim().endsWith("|")) {
        const cells = line
          .trim()
          .slice(1, -1)
          .split("|")
          .map((c) => c.trim());

        if (!inTable) {
          inTable = true;
          tableHeaders = true;
          html += `<div style="overflow-x:auto;margin:1.5em 0"><table><thead><tr>`;
          cells.forEach(
            (cell) =>
              (html += `<th>${inlineFormat(cell)}</th>`)
          );
          html += `</tr></thead><tbody>`;
        } else {
          html += `<tr>`;
          cells.forEach(
            (cell) =>
              (html += `<td>${inlineFormat(cell)}</td>`)
          );
          html += `</tr>`;
        }
        continue;
      } else if (inTable) {
        html += "</tbody></table></div>";
        inTable = false;
      }

      // Headings
      if (line.startsWith("### ")) {
        closeList();
        html += `<h3>${inlineFormat(line.slice(4))}</h3>`;
        continue;
      }
      if (line.startsWith("## ")) {
        closeList();
        html += `<h2>${inlineFormat(line.slice(3))}</h2>`;
        continue;
      }

      const type = listType(line);
      if (type) {
        if (type !== list) {
          closeList();
          html += `<${type}>`;
          list = type;
        }
        html += `<li>${inlineFormat(line.trim().replace(/^([-*]|\d+\.)\s/, ""))}</li>`;
        continue;
      }
      closeList();

      // Blockquote lines starting with **Q: or > 
      if (line.trim().startsWith(">")) {
        html += `<blockquote>${inlineFormat(line.trim().slice(1).trim())}</blockquote>`;
        continue;
      }

      // Regular paragraph
      html += `<p>${inlineFormat(line.trim())}</p>`;
    }

    closeList();
    if (inTable) html += "</tbody></table></div>";

    return html;
  }

  function inlineFormat(text: string): string {
    // Escape first so literal tags in prose (e.g. `<H1>`) stay text.
    text = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    // Bold
    text = text.replace(
      /\*\*(.+?)\*\*/g,
      '<strong>$1</strong>'
    );
    // Inline code
    text = text.replace(
      /`(.+?)`/g,
      '<code>$1</code>'
    );
    // Italic
    text = text.replace(/(^|[\s(])[*_]([^*_\s][^*_]*?)[*_](?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");
    // Links (internal links stay in the same tab)
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, href: string) =>
      href.startsWith("/")
        ? `<a href="${href}">${label}</a>`
        : `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`
    );
    return text;
  }

  const contentHtml = renderMarkdown(post.content);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <div className="wrap max-w-[820px] pb-20 pt-10 sm:pt-14">
        <Link href="/blog" className="inline-flex items-center gap-2 text-[16px] text-muted-foreground hover:text-foreground hover:underline underline-offset-4">
          <ArrowLeft className="h-4 w-4" aria-hidden /> All guides
        </Link>
        <h1 className="mt-6 text-[2.125rem] font-bold leading-[1.15] tracking-[-0.02em] sm:text-[2.75rem]">{post.title}</h1>
        <p className="lede mt-4">{post.description}</p>
        <p className="mt-5 text-[16px] text-muted-foreground">
          {post.author}, {new Date(post.date).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}. {post.readTime}.
        </p>

        <article className="prose-bloom mt-10 border-t border-border pt-10" dangerouslySetInnerHTML={{ __html: contentHtml }} />

        {relatedToolObjects.length > 0 && (
          <section className="mt-14 border-t border-border pt-8">
            <h2 className="h3">Tools mentioned here</h2>
            <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">
              {relatedToolObjects.map((tool) => tool && (
                <li key={tool.slug}>
                  <Link href={getToolUrl(tool.slug)} className="-mx-3 flex items-center gap-4 rounded-xl p-3 hover:bg-muted">
                    <ToolIcon slug={tool.slug} size={40} />
                    <span>
                      <span className="block font-semibold leading-snug">{tool.name}</span>
                      <span className="block text-[15px] leading-snug text-muted-foreground">{tool.description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {relatedPosts.length > 0 && (
          <section className="mt-12 border-t border-border pt-8">
            <h2 className="h3">Read next</h2>
            <ul className="mt-2">
              {relatedPosts.map((rp) => (
                <li key={rp.slug}>
                  <Link href={`/blog/${rp.slug}`} className="block py-2 text-[18px] font-semibold text-primary hover:underline underline-offset-4">
                    {rp.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
