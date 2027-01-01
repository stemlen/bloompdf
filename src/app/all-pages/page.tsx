import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { blogPosts, guideCategories } from "@/lib/blogPosts";
import { categories } from "@/lib/categories";
import { headingId } from "@/lib/markdown";
import { pageMetadata } from "@/lib/site";
import { getToolsByCategory } from "@/lib/tools";

export const metadata = pageMetadata({
  path: "/all-pages",
  title: "All Pages: Every PDF Tool and Guide | BloomPDF",
  description: "A list of every page on BloomPDF: all the free PDF tools, the AI PDF editor, and every step-by-step guide, sorted by what you want to do with your PDF.",
});

type Item = { label: string; href: string };

const GROUPS: { title: string; lists: { title: string; items: Item[] }[] }[] = [
  {
    title: "Tools",
    lists: categories.map((c) => ({
      title: c.label,
      items: getToolsByCategory(c.id).map((t) => ({ label: t.name, href: t.slug === "edit-pdf" ? "/ai-pdf-editor" : `/tools/${t.slug}` })),
    })),
  },
  {
    title: "Guides",
    lists: guideCategories.map((name) => ({ title: name, items: blogPosts.filter((p) => p.category === name).map((p) => ({ label: p.title, href: `/blog/${p.slug}` })) })),
  },
  {
    title: "BloomPDF",
    lists: [
      {
        title: "About us and help",
        items: [
          { label: "Home", href: "/" },
          { label: "All guides, with pictures", href: "/blog" },
          { label: "About", href: "/about" },
          { label: "Contact", href: "/contact" },
          { label: "Privacy policy", href: "/privacy-policy" },
          { label: "Terms and conditions", href: "/terms-and-conditions" },
        ],
      },
    ],
  },
];

export default function AllPages() {
  return (
    <>
      <PageHeader title="All pages">Every tool and guide on this site, in one list.</PageHeader>
      <div className="wrap pb-20">
        {GROUPS.map((group) => (
          <section key={group.title} aria-labelledby={headingId(group.title)} className="grid gap-8 border-t border-border py-12 lg:grid-cols-[3fr_9fr] lg:gap-16">
            <h2 id={headingId(group.title)} className="h2">
              {group.title}
            </h2>
            <div className="columns-1 gap-x-12 sm:columns-2">
              {group.lists
                .filter((l) => l.items.length)
                .map((list) => (
                  <div key={list.title} className="mb-10 break-inside-avoid">
                    <h3 className="text-[18px] font-bold">{list.title}</h3>
                    <ul className="mt-2">
                      {list.items.map((item) => (
                        <li key={item.href}>
                          <Link href={item.href} className="inline-block py-1.5 text-[17px] text-primary underline-offset-4 hover:underline">
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
