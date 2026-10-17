"use client";

import type { CSSProperties } from "react";
import { ToolCard } from "./ToolCard";
import type { Tool } from "@/lib/tools";
import type { Category } from "@/lib/categories";
import { CategoryIcon } from "@/components/art/CategoryIcon";
import { Squiggle } from "@/components/art/Doodles";

interface CategorySectionProps {
  category: Category;
  tools: Tool[];
  favorites: string[];
  onToggleFavorite: (slug: string) => void;
}

export function CategorySection({ category, tools, favorites, onToggleFavorite }: CategorySectionProps) {
  const vars = { "--ic": category.color, "--ic-d": category.darkColor } as CSSProperties;
  return (
    <section id={category.id} className="scroll-mt-32" aria-labelledby={`${category.id}-title`}>
      <div className="flex items-end justify-between gap-4 mb-6">
        <div className="flex items-start gap-4">
          <CategoryIcon id={category.id} size={22} tile />
          <div>
            <div className="flex items-center gap-2.5">
              <h2 id={`${category.id}-title`} className="text-[20px] sm:text-[22px] font-extrabold tracking-tight text-foreground">
                {category.label}
              </h2>
              <span className="tool-icon text-[11px] font-bold rounded-full px-2 py-0.5" style={{ ...vars, background: "color-mix(in srgb, currentColor 12%, transparent)" }}>
                {tools.length}
              </span>
            </div>
            <p className="text-[13.5px] text-muted-foreground mt-0.5">{category.description}</p>
            <span className="tool-icon block mt-1.5" style={vars}>
              <Squiggle width={72} height={10} strokeWidth={2.5} />
            </span>
          </div>
        </div>
      </div>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {tools.map((tool) => (
          <ToolCard key={tool.slug} tool={tool} isFavorite={favorites.includes(tool.slug)} onToggleFavorite={onToggleFavorite} />
        ))}
      </div>
    </section>
  );
}
