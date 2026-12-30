import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { blogPosts, getBlogPostBySlug, guideCategories } from "@/lib/blogPosts";
import type { BlogPost } from "@/lib/guides/types";
import { headingId, imageSize } from "@/lib/markdown";
import { jsonLd, pageMetadata, SITE } from "@/lib/site";

export const metadata = pageMetadata({
  path: "/blog",
  title: "PDF Guides: Edit PDFs With AI, Convert and Sign",
  description: "Step-by-step guides with pictures for every PDF job: edit with AI, sign, redact, merge, compress and convert. Plus the best PDF editors of 2027.",
  image: "guides",
});

const picture = (post: BlogPost) => post.steps?.[1]?.image ?? post.steps?.find((s) => s.image)?.image ?? post.content.match(/^!\[.+\]\((.+)\)$/m)?.[1];

function Card({ post, image, large }: { post: BlogPost; image: string; large?: boolean }) {
  const [width, height] = imageSize(image);
  return (
    <Link href={`/blog/${post.slug}`} className="group block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/guides/${image}.webp`} alt="" width={width} height={height} loading={large ? "eager" : "lazy"} decoding="async" className="aspect-[8/5] h-auto w-full rounded-lg border border-border bg-muted object-cover object-top" />
      <h3 className={large ? "mt-4 text-[1.5rem] font-bold leading-snug decoration-1 underline-offset-4 group-hover:underline" : "mt-3 text-[18px] font-bold leading-snug decoration-1 underline-offset-4 group-hover:underline"}>{post.title}</h3>
      {large && <p className="mt-1.5 text-[17px] text-muted-foreground">{post.description}</p>}
    </Link>
  );
}

export default function BlogPage() {
  const pillar = getBlogPostBySlug("how-to-edit-a-pdf")!;
  const ai = getBlogPostBySlug("how-to-edit-a-pdf-with-ai")!;
  const groups = guideCategories.map((name) => ({ name, id: headingId(name), posts: blogPosts.filter((p) => p.category === name && p !== pillar && p !== ai) })).filter((g) => g.posts.length);
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "PDF guides",
    url: `${SITE}/blog`,
    mainEntity: { "@type": "ItemList", itemListElement: blogPosts.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.title, url: `${SITE}/blog/${p.slug}` })) },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />
      <PageHeader title="PDF guides">Short, step-by-step help with pictures. Pick what you want to do.</PageHeader>

      <div className="wrap pb-20">
        <nav aria-label="Guide topics" className="border-t border-border py-6">
          <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((g) => (
              <li key={g.id}>
                <a href={`#${g.id}`} className="block py-1.5 text-[17px] font-semibold text-primary underline-offset-4 hover:underline">
                  {g.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid gap-10 border-t border-border py-12 md:grid-cols-2 lg:gap-14">
          <Card post={ai} image="ai-rewrite" large />
          <Card post={pillar} image="edit-pdf-toolbar" large />
        </div>

        {groups.map((g) => (
          <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className="scroll-mt-20 border-t border-border py-12">
            <h2 id={`${g.id}-title`} className="h2">
              {g.name}
            </h2>
            {["Use AI on a PDF", "Edit a PDF"].includes(g.name) ? (
              <ul className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {g.posts.map((post) => (
                  <li key={post.slug}>
                    <Card post={post} image={picture(post)!} />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="mt-4 grid gap-x-14 md:grid-cols-2">
                {g.posts.map((post) => (
                  <li key={post.slug} className="border-b border-border">
                    <Link href={`/blog/${post.slug}`} className="group block py-5">
                      <h3 className="text-[1.1875rem] font-bold leading-snug decoration-1 underline-offset-4 group-hover:underline">{post.title}</h3>
                      <p className="mt-1 text-[16px] text-muted-foreground">{post.description.split(/(?<=[.?])\s/)[0]}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
