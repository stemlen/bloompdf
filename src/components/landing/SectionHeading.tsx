import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Sparkle } from "@/components/art/Doodles";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" ? "mx-auto text-center" : "", className)}>
      {eyebrow && (
        <p className={cn("font-hand text-[24px] leading-none text-primary flex items-center gap-1.5", align === "center" && "justify-center")}>
          <Sparkle size={18} className="text-primary" />
          {eyebrow}
        </p>
      )}
      <h2 className="mt-2 text-[30px] sm:text-[38px] font-extrabold tracking-[-0.02em] leading-[1.1] text-foreground">{title}</h2>
      {subtitle && <p className="mt-3 text-[15.5px] leading-relaxed text-muted-foreground">{subtitle}</p>}
    </div>
  );
}
