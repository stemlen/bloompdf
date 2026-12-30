import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ToolIcon } from "@/components/icons/ToolIcons";
import { blogPosts, getBlogPostBySlug, getRelatedPosts } from "@/lib/blogPosts";
import { headings, imageSize, renderMarkdown } from "@/lib/markdown";
import { EDITOR, jsonLd, pageMetadata, shareImage, SITE } from "@/lib/site";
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
  if (!post) return {};
  return pageMetadata({
    path: `/blog/${slug}`,
    title: post.seoTitle ?? post.title,
    description: post.description,
    keywords: post.tags,
    image: slug,
    article: { published: post.date, modified: post.updated, author: post.author },
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const url = `${SITE}/blog/${slug}`;
  const relatedPosts = getRelatedPosts(slug);
  const relatedTools = post.relatedTools.map(getToolBySlug).filter((t) => t !== undefined);
  const contents = post.steps ? [] : headings(post.content);
  // The editor guides open the editor. Every other guide opens its tool.
  const start = post.tool && post.tool !== "edit-pdf" ? { href: `/tools/${post.tool}`, label: `Open ${getToolBySlug(post.tool)?.name}` } : post.answer ? { href: EDITOR, label: "Open the AI PDF editor" } : null;

  const organization = { "@type": "Organization", name: "BloomPDF", url: SITE, logo: { "@type": "ImageObject", url: `${SITE}/logo.png` } };
  const graph: object[] = [
    {
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      abstract: post.answer,
      image: shareImage(slug),
      datePublished: post.date,
      dateModified: post.updated ?? post.date,
      inLanguage: "en",
      keywords: post.tags.join(", "),
      author: { "@type": "Organization", name: post.author, url: `${SITE}/about` },
      publisher: organization,
      mainEntityOfPage: url,
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { name: "Home", item: SITE },
        { name: "Guides", item: `${SITE}/blog` },
        { name: post.title, item: url },
      ].map((x, i) => ({ "@type": "ListItem", position: i + 1, ...x })),
    },
  ];
  if (post.steps) {
    graph.push({
      "@type": "HowTo",
      name: post.title,
      description: post.answer,
      image: shareImage(slug),
      tool: { "@type": "HowToTool", name: post.tool && post.tool !== "edit-pdf" ? `BloomPDF ${getToolBySlug(post.tool)?.name}` : "BloomPDF AI PDF editor" },
      estimatedCost: { "@type": "MonetaryAmount", currency: "USD", value: "0" },
      step: post.steps.map((s, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        name: s.title,
        text: s.text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"),
        url: `${url}#step-${i + 1}`,
        ...(s.image ? { image: `${SITE}/guides/${s.image}.webp` } : {}),
      })),
    });
  }
  if (post.faqs) graph.push({ "@type": "FAQPage", mainEntity: post.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  if (post.compared) graph.push({ "@type": "ItemList", name: post.title, itemListElement: post.compared.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, url: c.url })) });

  const date = new Date(post.updated ?? post.date).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({ "@context": "https://schema.org", "@graph": graph })} />

      <div className="wrap max-w-[920px] pb-20 pt-10 sm:pt-14">
        <Link href="/blog" className="inline-flex items-center gap-2 text-[16px] text-muted-foreground hover:text-foreground hover:underline underline-offset-4">
          <ArrowLeft className="h-4 w-4" aria-hidden /> All guides
        </Link>
        <h1 className="mt-6 max-w-[24ch] text-[2.125rem] font-bold leading-[1.15] tracking-[-0.02em] sm:text-[2.75rem]">{post.title}</h1>
        <p className="lede mt-4 max-w-[62ch] !text-foreground">{post.answer ?? post.description}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          {start && (
            <a href={start.href} className="btn-primary">
              {start.label}
            </a>
          )}
          <p className="text-[16px] text-muted-foreground">
            By the {post.author.replace(/^The /, "")}, {post.updated && "updated "}<time dateTime={post.updated ?? post.date}>{date}</time>. <span className="whitespace-nowrap">{post.readTime}.</span>
          </p>
        </div>

        {contents.length > 4 && (
          <nav aria-label="On this page" className="mt-10 border-t border-border pt-6">
            <h2 className="h3">On this page</h2>
            <ul className="mt-2 gap-x-10 sm:columns-2">
              {contents.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} className="block py-1 text-[17px] text-primary underline-offset-4 hover:underline">
                    {h.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {post.steps && (
          <section className="mt-12 border-t border-border" aria-label="Step by step">
            <ol>
              {post.steps.map((step, i) => {
                const [width, height] = step.image ? imageSize(step.image) : [0, 0];
                return (
                  <li key={step.title} id={`step-${i + 1}`} className="scroll-mt-24 border-b border-border py-10">
                    <div className={height > width ? "grid items-start gap-6 sm:grid-cols-[1fr_300px] sm:gap-12" : ""}>
                      <div>
                        <h2 className="flex gap-3 text-[1.5rem] font-bold leading-snug tracking-[-0.01em]">
                          <span className="text-primary">{i + 1}.</span>
                          {step.title}
                        </h2>
                        <div className="prose-bloom mt-2 [&_p]:mb-0" dangerouslySetInnerHTML={{ __html: renderMarkdown(step.text) }} />
                      </div>
                      {step.image && (
                        <a href={`/guides/${step.image}.webp`} className={height > width ? "block" : "mt-6 block"} aria-label={`Open full-size picture: ${step.alt}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={`/guides/${step.image}.webp`} alt={step.alt} width={width} height={height} loading={i ? "lazy" : "eager"} decoding="async" className="h-auto w-full rounded-lg border border-border" />
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        <article className={post.steps ? "prose-bloom [&>h2:first-child]:mt-12" : "prose-bloom mt-10 border-t border-border pt-10 [&>h2:first-child]:mt-0"} dangerouslySetInnerHTML={{ __html: renderMarkdown(post.content) }} />

        {post.faqs && (
          <section className="mt-14 border-t border-border pt-10" aria-labelledby="questions">
            <h2 id="questions" className="text-[1.625rem] font-bold leading-tight tracking-[-0.01em]">
              Questions people ask
            </h2>
            <dl className="mt-2 max-w-[68ch]">
              {post.faqs.map((f) => (
                <div key={f.q} className="border-b border-border py-5">
                  <dt className="text-[18px] font-bold">{f.q}</dt>
                  <dd className="mt-1.5 text-[17px] leading-relaxed text-muted-foreground">{f.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {relatedTools.length > 0 && (
          <section className="mt-14">
            <h2 className="h3">Tools for this job</h2>
            <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">
              {relatedTools.map((tool) => (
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
                  <Link href={`/blog/${rp.slug}`} className="block py-2 text-[18px] font-semibold text-primary underline-offset-4 hover:underline">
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
