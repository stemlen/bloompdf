"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowUpRight, ChevronRight, Star } from "lucide-react";
import { ToolIcon } from "@/components/icons/ToolIcons";
import { cn } from "@/lib/utils";
import { getCategoryById } from "@/lib/categories";
import { type Tool, getToolUrl } from "@/lib/tools";

interface ToolCardProps {
  tool: Tool;
  isFavorite?: boolean;
  onToggleFavorite?: (slug: string) => void;
  compact?: boolean;
  featured?: boolean;
}

function FavButton({ tool, isFavorite, onToggleFavorite, className }: Pick<ToolCardProps, "tool" | "isFavorite" | "onToggleFavorite"> & { className?: string }) {
  if (!onToggleFavorite) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggleFavorite(tool.slug);
      }}
      aria-label={isFavorite ? `Remove ${tool.name} from favorites` : `Add ${tool.name} to favorites`}
      aria-pressed={isFavorite}
      className={cn(
        "z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all",
        isFavorite
          ? "text-amber-500 bg-amber-500/10"
          : "text-muted-foreground/60 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-amber-500 hover:bg-amber-500/10",
        className
      )}
    >
      <Star className={cn("w-4 h-4", isFavorite && "fill-current")} />
    </button>
  );
}

export function ToolCard({ tool, isFavorite, onToggleFavorite, compact, featured }: ToolCardProps) {
  const category = getCategoryById(tool.categoryId);
  const href = getToolUrl(tool.slug);
  const external = href.startsWith("http");
  const vars = { "--ic": category?.color ?? "#E8607A", "--ic-d": category?.darkColor ?? "#FF8BA5" } as CSSProperties;

  if (compact) {
    return (
      <Link
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener" : undefined}
        className="group relative flex items-center gap-3 w-[220px] flex-shrink-0 rounded-2xl border border-border bg-card px-3 py-2.5 hover:border-primary/40 hover:shadow-md transition-all"
      >
        <ToolIcon slug={tool.slug} size={38} />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold text-foreground truncate">{tool.shortName ?? tool.name}</span>
          <span className="block text-[11px] text-muted-foreground truncate">{category?.label}</span>
        </span>
        <FavButton tool={tool} isFavorite={isFavorite} onToggleFavorite={onToggleFavorite} className="w-7 h-7" />
        <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition" />
      </Link>
    );
  }

  return (
    <Link
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener" : undefined}
      style={vars}
      className={cn(
        "tool-card group relative flex flex-col h-full rounded-[22px] border border-border bg-card overflow-hidden transition-all duration-300",
        "hover:-translate-y-1 hover:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.25)] hover:border-[color:color-mix(in_srgb,var(--ic)_45%,transparent)] dark:hover:border-[color:color-mix(in_srgb,var(--ic-d)_45%,transparent)]",
        featured ? "p-6" : "p-5"
      )}
    >
      {/* soft category glow in the corner */}
      <span
        aria-hidden
        className="tool-icon pointer-events-none absolute -top-16 -right-16 w-40 h-40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{ background: "radial-gradient(circle, color-mix(in srgb, currentColor 18%, transparent), transparent 70%)" }}
      />
      <div className="relative flex items-start justify-between gap-3">
        <span className="transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3">
          <ToolIcon slug={tool.slug} size={featured ? 56 : 48} />
        </span>
        <FavButton tool={tool} isFavorite={isFavorite} onToggleFavorite={onToggleFavorite} />
      </div>
      <div className="relative mt-4 flex-1">
        <h3 className={cn("font-bold text-foreground tracking-tight leading-snug", featured ? "text-[17px]" : "text-[15px]")}>{tool.name}</h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground line-clamp-2">{tool.description}</p>
      </div>
      <div className="relative mt-4 flex items-center justify-between">
        <span className="tool-icon inline-flex items-center gap-1.5 text-[11px] font-semibold rounded-full px-2.5 py-1" style={{ background: "color-mix(in srgb, currentColor 10%, transparent)" }}>
          {category?.short}{tool.outputFormat !== "PDF" && ` · ${tool.outputFormat}`}
        </span>
        <span className="w-8 h-8 rounded-full border border-border flex items-center justify-center text-muted-foreground group-hover:bg-primary group-hover:border-primary group-hover:text-primary-foreground transition-all">
          <ArrowUpRight className="w-4 h-4 transition-transform group-hover:rotate-45" />
        </span>
      </div>
    </Link>
  );
}
