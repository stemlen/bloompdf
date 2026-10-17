import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Sparkle, Underline } from "./Doodles";

/**
 * Shared hero for content pages: hand-written eyebrow, big title with an
 * optional underlined accent, subtitle, illustration and scattered doodles.
 */
export function PageHero({
  eyebrow,
  title,
  accent,
  subtitle,
  illustration,
  children,
  compact = false,
}: {
  eyebrow?: string;
  title: ReactNode;
  /** Words rendered on their own line with a hand-drawn underline. */
  accent?: string;
  subtitle?: ReactNode;
  illustration?: ReactNode;
  children?: ReactNode;
  compact?: boolean;
}) {
  return (
    <section className="relative overflow-hidden border-b border-border/70">
      <div aria-hidden className="absolute inset-0 bg-paper opacity-60 [mask-image:radial-gradient(ellipse_at_top,black_25%,transparent_75%)]" />
      <div aria-hidden className="absolute -top-40 right-[-8%] w-[520px] h-[520px] rounded-full bg-primary/10 blur-[110px]" />
      <div aria-hidden className="absolute bottom-[-30%] -left-32 w-[380px] h-[380px] rounded-full bg-sky-400/10 blur-[100px]" />
      <Sparkle size={22} className="absolute top-12 left-[46%] text-primary/40 hidden lg:block animate-wiggle" />
      <div
        className={cn(
          "relative max-w-screen-xl mx-auto px-4 sm:px-6 grid items-center gap-10",
          compact ? "py-12 sm:py-14" : "py-14 sm:py-20",
          illustration ? "lg:grid-cols-[1.25fr_0.75fr]" : "text-center"
        )}
      >
        <div className={cn("hero-in", !illustration && "max-w-3xl mx-auto")}>
          {eyebrow && (
            <p className={cn("font-hand text-[24px] leading-none text-primary flex items-center gap-1.5", !illustration && "justify-center")}>
              <Sparkle size={18} />
              {eyebrow}
            </p>
          )}
          <h1 className="mt-3 text-[38px] sm:text-[52px] font-extrabold tracking-[-0.03em] leading-[1.06] text-foreground">
            {title}
            {accent && (
              <>
                <br />
                <span className="relative inline-block">
                  <span className="relative z-10 bg-gradient-to-r from-bloom-500 via-bloom-400 to-amber-400 bg-clip-text text-transparent">{accent}</span>
                  <Underline className="absolute left-0 -bottom-1.5 w-full h-3.5 text-primary/60" />
                </span>
              </>
            )}
          </h1>
          {subtitle && (
            <p className={cn("mt-5 text-[16.5px] sm:text-[18px] leading-relaxed text-muted-foreground", illustration ? "max-w-xl" : "max-w-2xl mx-auto")}>{subtitle}</p>
          )}
          {children && <div className="mt-8">{children}</div>}
        </div>
        {illustration && (
          <div className="hero-in relative mx-auto w-full max-w-[380px]" style={{ animationDelay: "150ms" }}>
            {illustration}
          </div>
        )}
      </div>
    </section>
  );
}
