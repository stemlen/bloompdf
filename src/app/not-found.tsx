import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { LostPageIllustration } from "@/components/art/Illustrations";
import { ToolIcon } from "@/components/icons/ToolIcons";
import { getToolBySlug } from "@/lib/tools";

const SUGGESTED = ["merge-pdf", "compress-pdf", "pdf-to-word", "jpg-to-pdf"];

export default function NotFound() {
  return (
    <div className="relative overflow-hidden">
      <div aria-hidden className="absolute inset-0 bg-paper opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
      <div className="relative max-w-2xl mx-auto px-5 py-16 sm:py-24 text-center flex flex-col items-center">
        <LostPageIllustration className="w-[300px] max-w-full h-auto" />
        <p className="mt-4 font-hand text-[26px] text-primary">oops — this page wandered off</p>
        <h1 className="mt-1 text-[34px] sm:text-[44px] font-extrabold tracking-tight text-foreground">Page not found</h1>
        <p className="mt-3 text-[15.5px] text-muted-foreground max-w-md">
          The page or tool you&apos;re looking for doesn&apos;t exist. Maybe one of these is what you need?
        </p>
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 w-full">
          {SUGGESTED.map((slug) => (
            <Link key={slug} href={`/tools/${slug}`} className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card px-3 py-4 hover:border-primary/40 hover:-translate-y-0.5 transition">
              <ToolIcon slug={slug} size={40} />
              <span className="text-[12.5px] font-semibold text-foreground">{getToolBySlug(slug)?.name}</span>
            </Link>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-primary text-primary-foreground font-semibold text-[14px] hover:brightness-105 transition">
            <ArrowLeft className="w-4 h-4" /> Back home
          </Link>
          <Link href="/#tools" className="inline-flex items-center gap-2 h-11 px-5 rounded-xl border border-border bg-card text-foreground font-semibold text-[14px] hover:border-primary/40 transition">
            <Search className="w-4 h-4" /> Browse all tools
          </Link>
        </div>
      </div>
    </div>
  );
}
