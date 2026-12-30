import Link from "next/link";
import { getBlogPostBySlug } from "@/lib/blogPosts";
import { imageSize } from "@/lib/markdown";
import { EDITOR, jsonLd, pageMetadata, shareImage, SITE } from "@/lib/site";

const title = "Free AI PDF Editor Online, No Sign-Up | BloomPDF";
const description = "Edit a PDF by clicking the words or telling the AI what to change. Rewrite, translate, fill in forms, sign and redact. Free, with no account or watermark.";

export const metadata = pageMetadata({ path: "/ai-pdf-editor", title, description, image: "ai-pdf-editor", keywords: ["ai pdf editor", "free ai pdf editor", "pdf editor", "edit pdf with ai", "edit pdf online"] });

const ASK: { say: string; does: string; picture: string; alt: string; guide: string; link: string }[] = [
  {
    say: "Translate this page into Hindi",
    does: "The words change in place. The headings, order and spacing stay.",
    picture: "ai-translate",
    alt: "A rental agreement translated into Hindi with its layout kept",
    guide: "how-to-translate-a-pdf",
    link: "How to translate a PDF",
  },
  {
    say: "Tick the projector and parking boxes and set the date needed to 14 March 2027",
    does: "Each answer goes in the right box. You check it and sign it yourself.",
    picture: "ai-fill",
    alt: "A booking form with the date filled in and two boxes ticked",
    guide: "how-to-fill-in-a-pdf-form-with-ai",
    link: "How to fill in a form with AI",
  },
  {
    say: "What do I have to pay, and when?",
    does: "You get an answer with page numbers. Click one to check it.",
    picture: "ai-question",
    alt: "An answer about the rent, with a link to the page it came from",
    guide: "how-to-ask-questions-about-a-pdf",
    link: "How to ask a PDF questions",
  },
];

const BY_HAND: [slug: string, label: string][] = [
  ["how-to-edit-text-in-a-pdf", "Change text"],
  ["how-to-add-text-to-a-pdf", "Add text"],
  ["how-to-add-an-image-to-a-pdf", "Add a picture"],
  ["how-to-sign-a-pdf", "Sign it"],
  ["how-to-make-a-fillable-pdf-form", "Make a form"],
  ["how-to-redact-a-pdf", "Black out private details"],
  ["how-to-highlight-a-pdf", "Highlight"],
  ["how-to-insert-pages-into-a-pdf", "Add and move pages"],
  ["how-to-edit-a-scanned-pdf", "Edit a scan"],
  ["how-to-remove-a-watermark-from-a-pdf", "Remove a watermark"],
  ["how-to-find-and-replace-in-a-pdf", "Find and replace"],
  ["how-to-save-an-edited-pdf", "Save as Word and more"],
];

const FAQ: [q: string, a: string][] = [
  ["Is this AI PDF editor free?", "Yes. There's no paid plan, no account and no watermark. The AI has a free amount each day, shared by everyone who visits. When it runs out, all the other tools still work, and you can use your own AI key."],
  ["Does it change the text that's already in my PDF?", "Yes. Click a line and type, or ask the AI. The font, size and place stay the same, as long as the PDF contains the letters that are needed."],
  ["Is my PDF uploaded?", "The file stays on your device. If you use Ask AI, your question and the text of the pages it reads are sent through our server to Sarvam AI, a company in India. The editor asks you before that happens for the first time."],
  ["Can I use it without the AI?", "Yes. The AI is off until you turn it on. Editing, signing, redacting and saving all work without it."],
  ["Can the AI make mistakes?", "Yes. Read the page after each change, and check names, dates and amounts. One Undo takes back a whole request. Deleting a page can't be undone, so the editor asks you first."],
  ["Which AI does it use?", "Sarvam AI for the free amount. With your own key you can use Claude, OpenAI, Google Gemini, OpenRouter or another service that works the same way."],
  ["Does it work on a phone?", "Yes, in any up-to-date browser on iPhone, iPad, Android, Mac, Windows and Linux."],
];

/** The AI's work shown at the top of the page. */
const mainPicture = "ai-rewrite";

function Picture({ name, alt, eager }: { name: string; alt: string; eager?: boolean }) {
  const [width, height] = imageSize(name);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/guides/${name}.webp`} alt={alt} width={width} height={height} loading={eager ? "eager" : "lazy"} decoding="async" className="h-auto w-full rounded-lg border border-border" />;
}

export default function AiPdfEditorPage() {
  const url = `${SITE}/ai-pdf-editor`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: "BloomPDF AI PDF editor",
        url: EDITOR,
        mainEntityOfPage: url,
        description,
        image: shareImage("ai-pdf-editor"),
        screenshot: `${SITE}/guides/${mainPicture}.webp`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any, in a web browser",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: ["Edit existing text", "Rewrite text with AI", "Translate a page with AI", "Ask questions about a PDF", "Fill in and make forms", "Sign", "Redact", "Edit scans with OCR", "Save as PDF or Word"],
        publisher: { "@type": "Organization", name: "BloomPDF", url: SITE },
      },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: SITE }, { "@type": "ListItem", position: 2, name: "AI PDF editor", item: url }] },
      { "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />

      <section className="wrap pb-14 pt-10 sm:pb-20 sm:pt-16">
        <div className="max-w-[720px]">
          <h1 className="text-[2.625rem] font-bold leading-[1.06] tracking-[-0.025em] sm:text-[3.75rem]">Free AI PDF editor</h1>
          <p className="lede mt-5 max-w-[52ch]">Click the words in a PDF and change them, or tell the AI what you want. It works in your browser, with no account and no watermark.</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
            <a href={EDITOR} className="btn-primary h-14 px-7 text-[18px]">
              Open the AI PDF editor
            </a>
            <Link href="/blog/how-to-edit-a-pdf-with-ai" className="link">
              See how it works
            </Link>
          </div>
        </div>
        <figure className="mt-12">
          <Picture name={mainPicture} alt="A rental agreement open in the editor. The AI has rewritten one section in plain words, and the rest of the page is unchanged" eager />
          <figcaption className="mt-3 text-[16px] text-muted-foreground">Asked to &ldquo;Rewrite section 2 in plain, friendly words&rdquo;, the AI changed only that section.</figcaption>
        </figure>
      </section>

      <section className="border-t border-border py-16 sm:py-20" aria-labelledby="ask-title">
        <div className="wrap">
          <h2 id="ask-title" className="h2">
            Say what you want done
          </h2>
          <p className="lede mt-3 max-w-[56ch]">These are real requests and real results, on documents we made up.</p>
          <ul className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-3">
            {ASK.map((a) => (
              <li key={a.guide}>
                <Picture name={a.picture} alt={a.alt} />
                <h3 className="mt-4 text-[19px] font-bold leading-snug">&ldquo;{a.say}&rdquo;</h3>
                <p className="mt-1.5 text-[17px] text-muted-foreground">{a.does}</p>
                <Link href={`/blog/${a.guide}`} className="link mt-2 inline-block py-1">
                  {a.link}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-[17px]">
            Need ideas?{" "}
            <Link href="/blog/ai-prompts-for-pdf-editing" className="link">
              30 things you can ask
            </Link>
          </p>
        </div>
      </section>

      <section className="border-t border-border py-16 sm:py-20" aria-labelledby="hand-title">
        <div className="wrap grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-16">
          <div>
            <h2 id="hand-title" className="h2">
              Or do it yourself
            </h2>
            <p className="lede mt-3">Every tool has its name under it, and works without the AI. Each guide has pictures.</p>
          </div>
          <ul className="grid gap-x-10 sm:grid-cols-2">
            {BY_HAND.map(([slug, label]) => (
              <li key={slug} className="border-b border-border">
                <Link href={`/blog/${slug}`} title={getBlogPostBySlug(slug)?.title} className="block py-3 text-[18px] font-semibold text-primary underline-offset-4 hover:underline">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-border py-16 sm:py-20" aria-labelledby="sent-title">
        <div className="wrap grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-16">
          <h2 id="sent-title" className="h2">
            What leaves your device
          </h2>
          <div className="space-y-5 text-[18px] leading-relaxed">
            <p>
              <strong>Without the AI, nothing from your PDF.</strong> Your browser opens the file, changes it and saves it.
            </p>
            <p>
              <strong>With the AI, some text.</strong> Your question and the text of the pages it reads go to Sarvam AI. It can keep them and use them to improve its AI, so don&apos;t use it for private documents.
            </p>
            <p>
              <Link href="/blog/is-it-safe-to-use-ai-on-a-pdf" className="link">
                Is it safe to use AI on a PDF?
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-border py-16 sm:py-20" aria-labelledby="questions-title">
        <div className="wrap grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-16">
          <h2 id="questions-title" className="h2">
            Questions people ask
          </h2>
          <dl className="border-t border-border">
            {FAQ.map(([q, a]) => (
              <div key={q} className="border-b border-border py-5">
                <dt className="text-[18px] font-bold">{q}</dt>
                <dd className="mt-1.5 max-w-[62ch] text-[17px] leading-relaxed text-muted-foreground">{a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
