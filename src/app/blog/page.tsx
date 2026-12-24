import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { blogPosts, getAllCategories } from "@/lib/blogPosts";

export const metadata: Metadata = {
  title: "Blog — PDF Guides, Tutorials & Best Practices | BloomPDF",
  description:
    "Expert guides on PDF compression, merging, OCR, security, accessibility, and document management. Learn how to work smarter with PDFs using BloomPDF's free open-source tools.",
  alternates: {
    canonical: "https://bloompdf.app/blog",
  },
  openGraph: {
    title: "BloomPDF Blog — PDF Guides, Tutorials & Best Practices",
    description:
      "Expert guides on PDF compression, merging, OCR, security, accessibility, and document management.",
    url: "https://bloompdf.app/blog",
    siteName: "BloomPDF",
    type: "website",
  },
};

const formatDate = (d: string) => new Date(d).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

export default function BlogPage() {
  return (
    <>
      <PageHeader title="Guides">Plain explanations of how PDFs work, and how to get things done with them.</PageHeader>

      <div className="wrap pb-20">
        {getAllCategories().map((category) => (
          <section key={category} className="grid gap-x-16 gap-y-4 border-t border-border py-10 lg:grid-cols-[260px_1fr]">
            <h2 className="h3">{category}</h2>
            <ul className="divide-y divide-border">
              {blogPosts
                .filter((p) => p.category === category)
                .map((post) => (
                  <li key={post.slug}>
                    <Link href={`/blog/${post.slug}`} className="group block py-6 [li:first-child>&]:pt-0">
                      <h3 className="text-[1.375rem] font-bold leading-snug group-hover:underline decoration-1 underline-offset-4">{post.title}</h3>
                      <p className="mt-1.5 max-w-[65ch] text-[17px] text-muted-foreground">{post.description}</p>
                      <p className="mt-2 text-[15px] text-muted-foreground">
                        {formatDate(post.date)}, {post.readTime}
                      </p>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
