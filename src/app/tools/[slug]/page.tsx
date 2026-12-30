import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getToolBySlug, tools } from "@/lib/tools";
import { getGuideForTool } from "@/lib/blogPosts";
import { getToolSeoData } from "@/lib/seoData";
import { EDITOR, pageMetadata } from "@/lib/site";
import { ToolShell } from "@/components/tools/ToolShell";
import { ToolSeoContent } from "@/components/seo/ToolSeoContent";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return tools.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  // Only sends people on to the editor, so search engines should skip it.
  if (slug === "edit-pdf") return { title: "AI PDF Editor", robots: { index: false }, alternates: { canonical: EDITOR } };
  const tool = getToolBySlug(slug);
  if (!tool) return {};
  const { seoTitle, metaDescription, keywords } = getToolSeoData(slug, tool.name, tool.longDescription);
  return pageMetadata({ path: `/tools/${slug}`, title: seoTitle, description: metaDescription, keywords, image: getGuideForTool(slug)?.slug });
}

export default async function ToolPage({ params }: Props) {
  const { slug } = await params;
  if (slug === "edit-pdf") {
    redirect(EDITOR);
  }
  const tool = getToolBySlug(slug);
  if (!tool) notFound();

  const seoData = getToolSeoData(slug, tool.name, tool.longDescription);
  const pageUrl = `https://bloompdf.app/tools/${slug}`;

  // 1. WebApplication Schema
  const webAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": `${tool.name} — BloomPDF`,
    "url": pageUrl,
    "description": seoData.metaDescription,
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "All (Web Browser)",
    "browserRequirements": "Requires JavaScript",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD",
    },
  };

  // 2. HowTo Schema
  const howToSchema = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "name": getGuideForTool(slug)?.title ?? `How to use ${tool.name}`,
    "description": seoData.metaDescription,
    "step": seoData.howToSteps.map((step, idx) => ({
      "@type": "HowToStep",
      "position": idx + 1,
      "name": step.name,
      "text": step.text,
    })),
  };

  // 3. FAQPage Schema
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": seoData.faqs.map((faq) => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer,
      },
    })),
  };

  // 4. BreadcrumbList Schema
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://bloompdf.app",
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Tools",
        "item": "https://bloompdf.app/#tools",
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": tool.name,
        "item": pageUrl,
      },
    ],
  };

  return (
    <>
      {/* Inject Structured Data for SEO & Answer Engines (Perplexity, ChatGPT, SGE) */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <div className="wrap max-sm:px-3">
        <ToolShell tool={tool} />
      </div>
      <ToolSeoContent tool={tool} seoData={seoData} />
    </>
  );
}
