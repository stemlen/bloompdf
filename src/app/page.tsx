"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronDown, Clock, Github, Star as StarIcon } from "lucide-react";
import { useFavorites } from "@/lib/hooks/useFavorites";
import { useRecent } from "@/lib/hooks/useRecent";
import { categories } from "@/lib/categories";
import { getToolBySlug, getToolsByCategory, tools as allTools, type Tool } from "@/lib/tools";
import { CategorySection } from "@/components/dashboard/CategorySection";
import { ToolCard } from "@/components/dashboard/ToolCard";
import { ToolIcon } from "@/components/icons/ToolIcons";
import { CategoryIcon } from "@/components/art/CategoryIcon";
import { HeroIllustration, PrivacyIllustration, StepDownload, StepDrop, StepTweak } from "@/components/art/Illustrations";
import { CloudOff, CurlyArrow, DottedPath, Heart, Lightning, Lock, Lotus, Shield, Sparkle, Underline } from "@/components/art/Doodles";
import { LogoMark } from "@/components/art/Logo";
import { HeroSearch } from "@/components/landing/HeroSearch";
import { Reveal } from "@/components/landing/Reveal";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { cn } from "@/lib/utils";

const POPULAR = ["merge-pdf", "compress-pdf", "pdf-to-word", "jpg-to-pdf", "pdf-forms", "split-pdf"];
const QUICK = ["merge-pdf", "compress-pdf", "pdf-to-word", "protect-pdf"];

const FAQ = [
  {
    q: "Is BloomPDF really free?",
    a: "Yes. Every tool is free with no limits on how many files you process, no watermarks and no account. BloomPDF is open source, so you can read exactly how it works.",
  },
  {
    q: "Are my files uploaded anywhere?",
    a: "No. Merging, converting, compressing, signing, protecting — all of it runs inside your browser on your own device. Your documents are never sent to a server, which also means nothing is stored after you close the tab.",
  },
  {
    q: "How can Word, Excel and PowerPoint conversion work without a server?",
    a: "BloomPDF reads the Office file format directly in your browser and lays the content out as a PDF. Text, tables, images, headings and theme colours come across well; complex extras like charts, SmartArt or unusual fonts may be simplified. We tell you when that happens.",
  },
  {
    q: "Is there a file size limit?",
    a: "Each file can be up to 100 MB. Because everything happens on your device, very large or very long documents depend on your computer's memory — a laptop handles hundreds of pages comfortably.",
  },
  {
    q: "Does it work on my phone?",
    a: "Yes. BloomPDF works in any modern browser on iPhone, Android, tablets, Mac, Windows and Linux. Nothing to install.",
  },
  {
    q: "Why does OCR or Scan to PDF download something the first time?",
    a: "Text recognition and edge detection use open-source engines (Tesseract and OpenCV). Your browser downloads the engine once and caches it — your files still stay on your device.",
  },
];

function Hero() {
  const reduce = useReducedMotion();
  const float = (d: number) =>
    reduce ? {} : { animate: { y: [0, -10, 0] }, transition: { duration: 5 + d, repeat: Infinity, ease: "easeInOut" as const, delay: d } };

  const chips: { slug: string; label: string; detail: string; cls: string; d: number }[] = [
    { slug: "merge-pdf", label: "Merged", detail: "3 files → 1", cls: "left-[-2%] top-[18%]", d: 0 },
    { slug: "compress-pdf", label: "Compressed", detail: "−72% smaller", cls: "right-[-1%] top-[8%]", d: 0.8 },
    { slug: "pdf-forms", label: "Signed", detail: "Ready to send", cls: "left-[4%] bottom-[10%]", d: 1.4 },
    { slug: "protect-pdf", label: "Protected", detail: "AES-256", cls: "right-[2%] bottom-[18%]", d: 0.4 },
  ];

  return (
    <section className="relative overflow-hidden border-b border-border/70">
      <div aria-hidden className="absolute inset-0 bg-paper opacity-70 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
      <div aria-hidden className="absolute -top-40 right-[-10%] w-[640px] h-[640px] rounded-full bg-primary/10 blur-[120px] animate-pulse-glow" />
      <div aria-hidden className="absolute top-40 -left-40 w-[420px] h-[420px] rounded-full bg-sky-400/10 blur-[110px]" />

      <div className="relative max-w-screen-xl mx-auto px-4 sm:px-6 pt-12 pb-16 sm:pt-16 lg:pt-20 lg:pb-24 grid lg:grid-cols-[1.05fr_1fr] gap-12 lg:gap-6 items-center">
        <div className="relative z-10">
          <div className="hero-in" style={{ animationDelay: "0ms" }}>
            <span className="inline-flex items-center gap-2 h-8 pl-2 pr-3.5 rounded-full border border-primary/25 bg-card/80 backdrop-blur text-[12.5px] font-semibold text-foreground shadow-sm">
              <LogoMark size={20} />
              {allTools.length} free tools · no sign-up · no uploads
            </span>
          </div>

          <div className="hero-in" style={{ animationDelay: "80ms" }}>
            <h1 className="mt-6 text-[42px] leading-[1.04] sm:text-[56px] lg:text-[64px] font-extrabold tracking-[-0.035em] text-foreground">
              Every PDF task,
              <br />
              <span className="relative inline-block">
                <span className="relative z-10 bg-gradient-to-r from-bloom-500 via-bloom-400 to-amber-400 bg-clip-text text-transparent">in full bloom.</span>
                <Underline className="absolute left-0 -bottom-2 w-full h-4 text-primary/70" />
              </span>
            </h1>
          </div>

          <div className="hero-in" style={{ animationDelay: "160ms" }}>
            <p className="mt-6 max-w-[34rem] text-[17px] leading-relaxed text-muted-foreground">
              Merge, compress, convert, sign and protect PDFs — free, fast, and right in your browser. Your files never leave your device.
            </p>
          </div>

          <div className="hero-in mt-8 relative" style={{ animationDelay: "240ms" }}>
            <HeroSearch />
          </div>

          <div className="hero-in" style={{ animationDelay: "320ms" }}>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-[13px]">
              <span className="text-muted-foreground mr-1">Popular:</span>
              {QUICK.map((slug) => {
                const t = getToolBySlug(slug)!;
                return (
                  <Link
                    key={slug}
                    href={`/tools/${slug}`}
                    className="inline-flex items-center gap-1.5 h-8 pl-1.5 pr-3 rounded-full border border-border bg-card hover:border-primary/50 hover:text-primary text-foreground font-medium transition"
                  >
                    <ToolIcon slug={slug} size={22} />
                    {t.name}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="hero-in" style={{ animationDelay: "400ms" }}>
            <ul className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-xl">
              {[
                { Icon: Shield, t: "Private by design", d: "Processed on-device" },
                { Icon: Lightning, t: "Instant", d: "No queues, no waiting" },
                { Icon: Heart, t: "Free forever", d: "Open source, no limits" },
              ].map(({ Icon, t, d }) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                    <Icon size={22} />
                  </span>
                  <span>
                    <span className="block text-[13.5px] font-bold text-foreground">{t}</span>
                    <span className="block text-[12px] text-muted-foreground">{d}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[560px]">
          <div className="hero-in" style={{ animationDelay: "150ms" }}>
            <HeroIllustration className="w-full h-auto" />
          </div>
          <div className="hidden lg:flex absolute left-1/2 -translate-x-[20%] -bottom-4 items-start gap-1 text-primary pointer-events-none select-none">
            <CurlyArrow className="w-12 h-10 -mt-2 rotate-[200deg]" />
            <span className="font-hand text-[23px] -rotate-3">made on your device, promise!</span>
          </div>
          {chips.map((c) => (
            <motion.div key={c.slug} className={cn("absolute hidden sm:block", c.cls)} {...float(c.d)}>
              <div className="flex items-center gap-2.5 pl-2 pr-3.5 py-2 rounded-2xl bg-card/95 backdrop-blur border border-border shadow-[0_12px_30px_-12px_rgba(0,0,0,0.25)]">
                <ToolIcon slug={c.slug} size={34} />
                <span>
                  <span className="block text-[12.5px] font-bold text-foreground leading-tight">{c.label}</span>
                  <span className="block text-[11px] text-muted-foreground leading-tight">{c.detail}</span>
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { Art: StepDrop, t: "Drop your file", d: "Drag a PDF, image or Office file onto any tool — or tap to pick one." },
    { Art: StepTweak, t: "Tweak the options", d: "Choose pages, quality, passwords or layout. Previews update as you go." },
    { Art: StepDownload, t: "Download instantly", d: "Your new file is ready in seconds — made on your device, not a server." },
  ];
  return (
    <section className="relative py-20 sm:py-24">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6">
        <Reveal>
          <SectionHeading eyebrow="easy as 1, 2, 3" title="From file to finished in seconds" subtitle="No accounts, no uploads, no waiting rooms. Just pick a tool and go." />
        </Reveal>
        <div className="relative mt-14">
          <DottedPath className="hidden md:block absolute left-[12%] right-[12%] top-[70px] h-16 w-[76%] text-primary/50" />
          <ol className="relative grid md:grid-cols-3 gap-6">
            {steps.map(({ Art, t, d }, i) => (
              <Reveal key={t} delay={i * 0.1}>
                <li className="relative flex flex-col items-center text-center px-4">
                  <div className="relative w-[180px] h-[140px] rounded-[28px] bg-card border border-border shadow-sm flex items-center justify-center">
                    <Art className="w-[150px] h-[112px]" />
                    <span className="absolute -top-4 -left-3 w-11 h-11 rounded-full bg-primary text-primary-foreground font-hand text-[26px] leading-none flex items-center justify-center shadow-md rotate-[-8deg]">
                      {i + 1}
                    </span>
                  </div>
                  <h3 className="mt-6 text-[18px] font-bold text-foreground">{t}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground max-w-[280px]">{d}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function PrivacyBand() {
  const feats = [
    { Icon: CloudOff, t: "Zero uploads", d: "Files are read and written by your browser — never sent anywhere." },
    { Icon: Lock, t: "Nothing stored", d: "Close the tab and it's gone. No accounts, no history on our side." },
    { Icon: Lightning, t: "No queues", d: "Your device does the work, so big jobs start instantly." },
    { Icon: Heart, t: "Open source", d: "MIT licensed. Inspect it, self-host it, improve it." },
  ];
  return (
    <section className="py-8 sm:py-12">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-[32px] border border-primary/15 bg-gradient-to-br from-bloom-50 via-card to-card dark:from-primary/10 dark:via-card dark:to-card px-6 py-12 sm:px-12 lg:px-16">
            <Sparkle size={28} className="absolute top-8 right-10 text-primary/60 animate-wiggle" />
            <Lotus size={120} className="absolute -bottom-6 -right-6 text-primary/10" />
            <div className="relative grid lg:grid-cols-[0.9fr_1.1fr] gap-10 items-center">
              <PrivacyIllustration className="w-full max-w-[420px] mx-auto" />
              <div>
                <SectionHeading
                  align="left"
                  eyebrow="your files, your device"
                  title={<>Private by design. <span className="highlight">Not by promise.</span></>}
                  subtitle="Most PDF sites upload your documents to their servers. BloomPDF runs entirely in your browser, so there's simply nowhere for your files to go."
                />
                <ul className="mt-8 grid sm:grid-cols-2 gap-x-6 gap-y-5">
                  {feats.map(({ Icon, t, d }) => (
                    <li key={t} className="flex gap-3">
                      <span className="w-10 h-10 rounded-xl bg-card border border-border text-primary flex items-center justify-center flex-shrink-0 shadow-sm">
                        <Icon size={22} />
                      </span>
                      <span>
                        <span className="block text-[14.5px] font-bold text-foreground">{t}</span>
                        <span className="block text-[13px] leading-relaxed text-muted-foreground">{d}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function FaqSection() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <section id="faq" className="scroll-mt-24 py-20 sm:py-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-16">
        <Reveal>
          <SectionHeading align="left" eyebrow="questions?" title="Good to know" subtitle={<>Still curious? <Link href="/contact" className="text-primary font-semibold hover:underline">Say hello</Link> — a human reads every message.</>} />
          <div className="hidden lg:block mt-10 text-primary">
            <CurlyArrow className="w-24 h-20 rotate-[-20deg] opacity-70" />
          </div>
        </Reveal>
        <div className="space-y-3">
          {FAQ.map((f, i) => (
            <Reveal key={f.q} delay={i * 0.04}>
              <details className="group rounded-2xl border border-border bg-card px-5 open:shadow-sm open:border-primary/30 transition" open={i === 0}>
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none py-4 text-[15px] font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="w-5 h-5 text-muted-foreground flex-shrink-0 transition-transform group-open:rotate-180 group-open:text-primary" />
                </summary>
                <p className="pb-5 -mt-1 text-[14px] leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="pb-24">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-bloom-500 via-bloom-600 to-bloom-800 px-6 py-14 sm:px-14 text-center text-white">
            <svg aria-hidden className="absolute inset-3 w-[calc(100%-1.5rem)] h-[calc(100%-1.5rem)]" preserveAspectRatio="none" viewBox="0 0 100 100" fill="none">
              <rect x="0.5" y="0.5" width="99" height="99" rx="6" stroke="white" strokeOpacity=".35" strokeWidth=".4" strokeDasharray="1 1.6" vectorEffect="non-scaling-stroke" />
            </svg>
            <Lotus size={160} className="absolute -left-8 -bottom-10 text-white/15 rotate-12" />
            <Sparkle size={34} className="absolute right-12 top-10 text-white/70 animate-wiggle" />
            <Sparkle size={20} className="absolute right-28 top-24 text-white/50" />
            <p className="relative font-hand text-[26px] text-white/90">ready when you are</p>
            <h2 className="relative mt-1 text-[32px] sm:text-[44px] font-extrabold tracking-[-0.02em] leading-tight">Make your PDFs bloom.</h2>
            <p className="relative mt-3 text-[16px] text-white/85 max-w-xl mx-auto">
              {allTools.length} tools, zero sign-ups, and your files stay with you. Pick one and get it done.
            </p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <a href="#tools" className="inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-white text-bloom-700 font-bold text-[14.5px] shadow-lg hover:-translate-y-0.5 transition">
                Explore all tools <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="https://github.com/stemlen/bloompdf"
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-xl border border-white/40 text-white font-semibold text-[14.5px] hover:bg-white/10 transition"
              >
                <Github className="w-4 h-4" /> Star on GitHub
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function ToolStrip({ title, icon, tools, favorites, toggle }: { title: string; icon: React.ReactNode; tools: Tool[]; favorites: string[]; toggle: (s: string) => void }) {
  return (
    <div>
      <h3 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider text-muted-foreground mb-3">
        {icon}
        {title}
      </h3>
      <div className="flex gap-3 overflow-x-auto scroll-strip pb-2 -mx-1 px-1">
        {tools.map((t) => (
          <ToolCard key={t.slug} tool={t} compact isFavorite={favorites.includes(t.slug)} onToggleFavorite={toggle} />
        ))}
      </div>
    </div>
  );
}

export default function HomePage() {
  const { favorites, favoriteTools, toggle, mounted: favMounted } = useFavorites();
  const { recentTools, mounted: recentMounted } = useRecent();
  const [active, setActive] = useState<string>("all");
  const popular = POPULAR.map((s) => getToolBySlug(s)).filter(Boolean) as Tool[];
  const shown = active === "all" ? categories : categories.filter((c) => c.id === active);

  return (
    <div className="relative">
      <Hero />

      {/* Popular */}
      <section className="pt-16 sm:pt-20">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeading align="left" eyebrow="most loved" title="Start with a favourite" />
              <a href="#tools" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary hover:gap-2.5 transition-all">
                See all {allTools.length} tools <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </Reveal>
          <div className="mt-8 grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((t, i) => (
              <Reveal key={t.slug} delay={i * 0.05}>
                <ToolCard tool={t} featured isFavorite={favorites.includes(t.slug)} onToggleFavorite={toggle} />
              </Reveal>
            ))}
          </div>

          {((favMounted && favoriteTools.length > 0) || (recentMounted && recentTools.length > 0)) && (
            <div className="mt-12 grid gap-8">
              {favMounted && favoriteTools.length > 0 && (
                <ToolStrip title="Your favourites" icon={<StarIcon className="w-4 h-4 text-amber-500 fill-amber-500" />} tools={favoriteTools} favorites={favorites} toggle={toggle} />
              )}
              {recentMounted && recentTools.length > 0 && (
                <ToolStrip title="Recently used" icon={<Clock className="w-4 h-4" />} tools={recentTools} favorites={favorites} toggle={toggle} />
              )}
            </div>
          )}
        </div>
      </section>

      <HowItWorks />

      {/* All tools */}
      <section id="tools" className="scroll-mt-20 pb-16">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6">
          <Reveal>
            <SectionHeading eyebrow="the whole toolbox" title={`All ${allTools.length} PDF tools`} subtitle="Organize, optimize, convert, edit and secure — everything in one calm place." />
          </Reveal>

          <div className="sticky top-[58px] z-20 -mx-4 sm:mx-0 mt-10 mb-10 px-4 sm:px-0 py-3 bg-background/85 backdrop-blur-md">
            <div className="flex gap-2 overflow-x-auto scroll-strip sm:flex-wrap sm:justify-center" role="tablist" aria-label="Filter tools by category">
              <button
                type="button"
                role="tab"
                aria-selected={active === "all"}
                onClick={() => setActive("all")}
                className={cn(
                  "flex-shrink-0 inline-flex items-center gap-2 h-10 px-4 rounded-full border text-[13px] font-semibold transition",
                  active === "all" ? "bg-foreground text-background border-foreground" : "bg-card border-border text-foreground hover:border-primary/40"
                )}
              >
                All tools
              </button>
              {categories.map((c) => {
                const on = active === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setActive(c.id)}
                    className={cn(
                      "flex-shrink-0 inline-flex items-center gap-2 h-10 pl-3 pr-4 rounded-full border text-[13px] font-semibold transition",
                      on ? "bg-foreground text-background border-foreground" : "bg-card border-border text-foreground hover:border-primary/40"
                    )}
                  >
                    <CategoryIcon id={c.id} size={17} />
                    {c.short}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-16">
            {shown.map((c) => (
              <CategorySection key={c.id} category={c} tools={getToolsByCategory(c.id)} favorites={favorites} onToggleFavorite={toggle} />
            ))}
          </div>
        </div>
      </section>

      <PrivacyBand />
      <FaqSection />
      <FinalCta />
    </div>
  );
}
