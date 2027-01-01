import Link from "next/link";
import { Logo } from "@/components/art/Logo";
import { getToolBySlug } from "@/lib/tools";

const TOOL_COLUMNS = [
  { title: "Most used", slugs: ["merge-pdf", "compress-pdf", "split-pdf", "pdf-forms", "rotate-pdf", "ocr-pdf"] },
  { title: "Convert", slugs: ["word-to-pdf", "excel-to-pdf", "powerpoint-to-pdf", "jpg-to-pdf", "pdf-to-word", "pdf-to-jpg"] },
];

const LINK_COLUMNS = [
  {
    title: "BloomPDF",
    links: [
      { label: "All tools", href: "/#tools" },
      { label: "AI PDF editor", href: "/ai-pdf-editor" },
      { label: "Guides", href: "/blog" },
      { label: "How to edit a PDF", href: "/blog/how-to-edit-a-pdf" },
      { label: "Edit a PDF with AI", href: "/blog/how-to-edit-a-pdf-with-ai" },
      { label: "Best PDF editors 2027", href: "/blog/best-pdf-editors-2027" },
      { label: "Common questions", href: "/#faq" },
      { label: "All pages", href: "/all-pages" },
      { label: "Source code", href: "https://github.com/stemlen/bloompdf" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Privacy", href: "/privacy-policy" },
      { label: "Terms", href: "/terms-and-conditions" },
      { label: "LinkedIn", href: "https://www.linkedin.com/company/stemlen/" },
    ],
  },
];

export function Footer() {
  const link = "inline-block py-1 text-[16px] text-muted-foreground hover:text-foreground hover:underline underline-offset-4";
  return (
    <footer className="mt-auto border-t border-border bg-muted">
      <div className="wrap py-14">
        <div className="grid gap-12 lg:grid-cols-[1.2fr_3fr]">
          <div>
            <Link href="/" aria-label="BloomPDF home" className="inline-block">
              <Logo />
            </Link>
            <p className="mt-4 max-w-[30ch] text-[16px] text-muted-foreground">Free PDF tools that run on your own device.</p>
          </div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-4">
            {TOOL_COLUMNS.map((col) => (
              <div key={col.title}>
                <h2 className="mb-2 text-[16px] font-bold">{col.title}</h2>
                <ul>
                  {col.slugs.map((slug) => (
                    <li key={slug}>
                      <Link href={`/tools/${slug}`} className={link}>
                        {getToolBySlug(slug)?.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {LINK_COLUMNS.map((col) => (
              <div key={col.title}>
                <h2 className="mb-2 text-[16px] font-bold">{col.title}</h2>
                <ul>
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link href={l.href} className={link}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-12 border-t border-border pt-6 text-[15px] text-muted-foreground">
          © {new Date().getFullYear()} BloomPDF, a product of{" "}
          <a href="https://stemlen.com" className="font-semibold text-foreground underline underline-offset-4">
            Stemlen Private Limited
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
