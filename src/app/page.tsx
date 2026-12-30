import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowRight, Plus } from "lucide-react";
import { getToolBySlug } from "@/lib/tools";
import { ToolIcon } from "@/components/icons/ToolIcons";
import { FileStart } from "@/components/landing/FileStart";
import { ToolDirectory } from "@/components/landing/ToolDirectory";
import { Showcase } from "@/components/landing/Showcase";
import { getBlogPostBySlug } from "@/lib/blogPosts";
import { imageSize } from "@/lib/markdown";
import { EDITOR, pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  path: "/",
  title: "Free AI PDF Editor and PDF Tools | BloomPDF",
  description: "Edit a PDF by clicking or by telling the AI what to change. Free tools to merge, compress, convert and sign PDFs in your browser. No account, no watermark.",
});

const EDIT_GUIDES: [slug: string, label: string][] = [
  ["how-to-edit-a-pdf-with-ai", "Edit with AI"],
  ["how-to-translate-a-pdf", "Translate a PDF"],
  ["how-to-edit-text-in-a-pdf", "Change text"],
  ["how-to-sign-a-pdf", "Sign it"],
  ["how-to-redact-a-pdf", "Black out private details"],
  ["how-to-edit-a-scanned-pdf", "Edit a scan"],
  ["how-to-edit-a-pdf-on-your-phone", "Edit on a phone"],
  ["best-pdf-editors-2027", "Compare PDF editors"],
];

const QUICK: [slug: string, label: string][] = [
  ["merge-pdf", "Join PDFs"],
  ["compress-pdf", "Make smaller"],
  ["pdf-forms", "Fill and sign"],
  ["pdf-to-word", "PDF to Word"],
  ["jpg-to-pdf", "Photos to PDF"],
  ["split-pdf", "Split a PDF"],
];

const FAQ = [
  {
    q: "Is it really free?",
    a: "Yes. There's no paid plan, no account and no watermark on your files. Only the AI in the editor has a daily limit. The code is open source, so anyone can check it. The website may show ads to cover its costs.",
  },
  {
    q: "What happens to my files?",
    a: "They stay on your device. Your browser opens the file, makes the change and saves the result to your downloads. We never receive a copy. There's one exception: if you use Ask AI in the editor, the text of the pages it reads is sent to an AI service, and the editor asks you first. We do count page visits with Google Analytics, but that never includes your files, their names or what's in them.",
  },
  {
    q: "How big can a file be?",
    a: "Up to 100 MB each. Your own device does the work, so an older phone may be slow with very large documents.",
  },
  {
    q: "Will my Word, Excel or PowerPoint file look exactly the same?",
    a: "Slides and spreadsheets come out close. Word documents keep their text, headings, tables and pictures, but use one plain font. Charts and SmartArt are simplified or left out. Older .doc, .xls and .ppt files need to be saved as .docx, .xlsx or .pptx first.",
  },
  {
    q: "Does it work on a phone or tablet?",
    a: "Yes, in any up-to-date browser on iPhone, iPad, Android, Mac, Windows or Linux. There's nothing to install.",
  },
  {
    q: "Can I change the words in a PDF?",
    a: "Yes. Use the AI PDF editor, which opens at editor.bloompdf.app. Click a line and type, or tell the AI what to change. The tools on this page work on whole files and pages.",
  },
  {
    q: "Why does reading a scan take longer the first time?",
    a: "The two scanning tools download a text or edge detection engine the first time you use them. Your browser usually keeps it for next time. Your pages aren't sent anywhere.",
  },
];

function Hero() {
  return (
    <section className="wrap pb-14 pt-10 sm:pb-20 sm:pt-16">
      <div className="grid items-center gap-10 lg:grid-cols-[5fr_6fr] lg:gap-16">
        <div>
          <h1 className="text-[2.625rem] font-bold leading-[1.06] tracking-[-0.025em] sm:text-[3.75rem]">Free AI PDF editor and PDF tools</h1>
          <p className="lede mt-5 max-w-[44ch]">Edit, join, shrink, convert or sign a PDF right in your browser. Nothing to install, and no account to make.</p>
        </div>
        <FileStart />
      </div>

      <nav aria-label="Common tasks" className="mt-12 border-t border-border pt-6">
        <ul className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3 lg:grid-cols-6">
          {QUICK.map(([slug, label]) => (
            <li key={slug}>
              <Link href={`/tools/${slug}`} className="-mx-2 flex min-h-[52px] items-center gap-3 rounded-lg px-2 font-semibold leading-tight hover:bg-muted" title={getToolBySlug(slug)?.name}>
                <ToolIcon slug={slug} size={34} className="flex-shrink-0" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}

function Step({ title, text, strong }: { title: string; text: string; strong?: boolean }) {
  return (
    <div className={strong ? "flex-1 rounded-xl border-2 border-primary bg-accent p-5 sm:p-6" : "flex-1 rounded-xl border border-input p-5"}>
      <p className="text-[17px] font-bold">{title}</p>
      <p className="mt-1 text-[16px] leading-snug text-muted-foreground">{text}</p>
    </div>
  );
}

function Arrow() {
  return (
    <span className="flex items-center justify-center text-muted-foreground" aria-hidden>
      <ArrowRight className="hidden h-5 w-5 sm:block" />
      <ArrowDown className="h-5 w-5 sm:hidden" />
    </span>
  );
}

function Privacy() {
  return (
    <section className="border-t border-border py-16 sm:py-24" aria-labelledby="privacy-title">
      <div className="wrap grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
        <div>
          <h2 id="privacy-title" className="h2">
            Where your file goes
          </h2>
          <p className="lede mt-4">Nowhere. PDFs often hold bank details, contracts and ID. With BloomPDF, your own device does the work, so there&apos;s no copy for us to keep, lose or look at.</p>
          <p className="mt-4 text-[17px] text-muted-foreground">The one exception is Ask AI in the editor. If you use it, the text of the pages it reads is sent to an AI service. It&apos;s off until you turn it on.</p>
          <p className="mt-5">
            <Link href="/privacy-policy" className="link">
              Read the privacy policy
            </Link>
          </p>
        </div>
        <div className="space-y-8">
          <div>
            <h3 className="mb-3 font-semibold text-muted-foreground">A typical online PDF site</h3>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
              <Step title="Your device" text="You upload the file." />
              <Arrow />
              <Step title="Their server" text="It's copied, changed and kept for a while." />
              <Arrow />
              <Step title="Your device" text="You download the result." />
            </div>
          </div>
          <div>
            <h3 className="mb-3 font-semibold">BloomPDF</h3>
            <Step strong title="Your device" text="The file is opened, changed and saved here. It isn't uploaded." />
          </div>
        </div>
      </div>
    </section>
  );
}

function Editor() {
  const [width, height] = imageSize("ai-rewrite");
  return (
    <section className="border-t border-border bg-muted py-16 sm:py-20" aria-labelledby="editor-title">
      <div className="wrap grid items-center gap-10 lg:grid-cols-[5fr_7fr] lg:gap-14">
        <div>
          <h2 id="editor-title" className="h2">
            Change the words with the AI PDF editor
          </h2>
          <p className="lede mt-3">Click any text and type. Or tell the AI what to do, such as &ldquo;translate this page&rdquo; or &ldquo;fill in this form&rdquo;.</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href={EDITOR} className="btn-primary h-14 px-7 text-[18px]">
              Open the AI PDF editor
            </a>
            <Link href="/ai-pdf-editor" className="link">
              What it can do
            </Link>
          </div>
          <ul className="mt-7 grid grid-cols-2 gap-x-6" aria-label="Editing guides">
            {EDIT_GUIDES.map(([slug, label]) => (
              <li key={slug}>
                <Link href={`/blog/${slug}`} title={getBlogPostBySlug(slug)?.title} className="link inline-block py-1.5">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/guides/ai-rewrite.webp" alt="A rental agreement in the editor, where the AI has rewritten one section in plain words" width={width} height={height} loading="lazy" decoding="async" className="h-auto w-full rounded-lg border border-border" />
      </div>
    </section>
  );
}

function Questions() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <section id="faq" className="border-t border-border py-16 sm:py-24" aria-labelledby="faq-title">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <div className="wrap grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-16">
        <div>
          <h2 id="faq-title" className="h2">
            Common questions
          </h2>
          <p className="lede mt-3">
            Something else?{" "}
            <Link href="/contact" className="link">
              Write to us
            </Link>
            .
          </p>
        </div>
        <div className="border-t border-border">
          {FAQ.map((f) => (
            <details key={f.q} className="group border-b border-border">
              <summary className="flex list-none items-center justify-between gap-6 py-5 text-[18px] font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <Plus className="h-5 w-5 flex-shrink-0 text-muted-foreground transition-transform group-open:rotate-45" aria-hidden />
              </summary>
              <p className="max-w-[62ch] pb-6 text-[17px] text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <Hero />
      <Editor />
      <ToolDirectory />
      <Showcase />
      <Privacy />
      <Questions />
    </>
  );
}
