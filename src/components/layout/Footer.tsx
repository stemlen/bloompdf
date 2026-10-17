import Link from "next/link";
import { Github, Linkedin, Mail } from "lucide-react";
import { Logo } from "@/components/art/Logo";
import { Lotus, Sparkle } from "@/components/art/Doodles";

const COLUMNS: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    title: "Popular tools",
    links: [
      { label: "Merge PDF", href: "/tools/merge-pdf" },
      { label: "Compress PDF", href: "/tools/compress-pdf" },
      { label: "Split PDF", href: "/tools/split-pdf" },
      { label: "PDF to Word", href: "/tools/pdf-to-word" },
      { label: "Fill & Sign", href: "/tools/pdf-forms" },
      { label: "OCR PDF", href: "/tools/ocr-pdf" },
    ],
  },
  {
    title: "Convert",
    links: [
      { label: "Word to PDF", href: "/tools/word-to-pdf" },
      { label: "Excel to PDF", href: "/tools/excel-to-pdf" },
      { label: "PowerPoint to PDF", href: "/tools/powerpoint-to-pdf" },
      { label: "JPG to PDF", href: "/tools/jpg-to-pdf" },
      { label: "PDF to JPG", href: "/tools/pdf-to-jpg" },
      { label: "HTML to PDF", href: "/tools/html-to-pdf" },
    ],
  },
  {
    title: "Security",
    links: [
      { label: "Protect PDF", href: "/tools/protect-pdf" },
      { label: "Unlock PDF", href: "/tools/unlock-pdf" },
      { label: "PDF to PDF/A", href: "/tools/pdf-to-pdfa" },
      { label: "Repair PDF", href: "/tools/repair-pdf" },
    ],
  },
  {
    title: "BloomPDF",
    links: [
      { label: "About", href: "/about" },
      { label: "Blog & guides", href: "/blog" },
      { label: "FAQ", href: "/#faq" },
      { label: "Contact", href: "/contact" },
      { label: "Privacy policy", href: "/privacy-policy" },
      { label: "Terms", href: "/terms-and-conditions" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="relative mt-auto border-t border-border bg-card overflow-hidden">
      <svg aria-hidden className="absolute top-0 left-0 w-full h-3 text-primary/40" preserveAspectRatio="none" viewBox="0 0 1200 12" fill="none">
        <path d="M0 6c40-8 60 8 100 0s60-8 100 0 60 8 100 0 60-8 100 0 60 8 100 0 60-8 100 0 60 8 100 0 60-8 100 0 60 8 100 0 60-8 100 0 60 8 100 0 60-8 100 0" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <Lotus size={260} className="absolute -right-16 -bottom-20 text-primary/[0.06] pointer-events-none" />

      <div className="relative max-w-screen-xl mx-auto px-4 sm:px-6 pt-16 pb-10">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2.7fr]">
          <div>
            <Link href="/" aria-label="BloomPDF home" className="flex items-center overflow-visible -my-6">
              <Logo variant="footer" />
            </Link>
            <p className="mt-4 text-[14px] leading-relaxed text-muted-foreground max-w-xs">
              Free, open-source PDF tools that run entirely in your browser. Your files never leave your device.
            </p>
            <p className="mt-4 font-hand text-[22px] text-primary flex items-center gap-1.5">
              <Sparkle size={16} /> private by design
            </p>
            <div className="mt-6 flex items-center gap-2">
              {[
                { href: "https://github.com/stemlen/bloompdf", label: "BloomPDF on GitHub", Icon: Github },
                { href: "https://www.linkedin.com/company/stemlen/", label: "Stemlen on LinkedIn", Icon: Linkedin },
                { href: "mailto:info@stemlen.com", label: "Email us", Icon: Mail },
              ].map(({ href, label, Icon }) => (
                <a
                  key={href}
                  href={href}
                  target={href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener"
                  aria-label={label}
                  className="w-10 h-10 rounded-full border border-border bg-background flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 hover:-translate-y-0.5 transition"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h3 className="text-[12px] font-bold uppercase tracking-wider text-foreground">{col.title}</h3>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link href={l.href} className="text-[13.5px] text-muted-foreground hover:text-primary transition-colors">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-[12.5px] text-muted-foreground">
          <p>
            © {new Date().getFullYear()} BloomPDF · A product by{" "}
            <a href="https://stemlen.com" target="_blank" rel="noopener" className="font-semibold text-foreground hover:text-primary">
              Stemlen
            </a>
          </p>
          <p className="flex items-center gap-1.5">
            Made with <Lotus size={16} className="text-primary" /> for everyone who just needs their PDF done.
          </p>
        </div>
      </div>
    </footer>
  );
}
