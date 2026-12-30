"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { categories } from "@/lib/categories";
import { getToolsByCategory, getToolUrl, type Tool } from "@/lib/tools";
import { ToolIcon } from "@/components/icons/ToolIcons";
import { Logo } from "@/components/art/Logo";
import { ThemeToggle } from "./ThemeToggle";
import { SearchDialog } from "./SearchDialog";
import { cn } from "@/lib/utils";

const EDITOR_URL = "https://editor.bloompdf.app/";
const PAGES = [
  { href: "/blog", label: "Guides" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

/** Category ids per column, balanced by how many tools each one holds. */
const COLUMNS = [["organize", "optimize"], ["convert-to", "intelligence"], ["convert-from", "security"], ["edit"]];

function ToolLink({ tool, onNavigate }: { tool: Tool; onNavigate: () => void }) {
  return (
    <Link href={getToolUrl(tool.slug)} onClick={onNavigate} className="-mx-2 flex min-h-[44px] items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted">
      <ToolIcon slug={tool.slug} size={28} />
      <span className="text-[16px] font-medium leading-tight">{tool.name}</span>
    </Link>
  );
}

function ToolGroups({ columns, onNavigate, className }: { columns: string[][]; onNavigate: () => void; className?: string }) {
  return (
    <div className={className}>
      {columns.map((ids) => (
        <div key={ids.join()} className="space-y-7">
          {ids.map((id) => {
            const c = categories.find((x) => x.id === id)!;
            return (
              <section key={id} aria-labelledby={`menu-${id}`}>
                <h3 id={`menu-${id}`} className="mb-1.5 text-[15px] font-bold text-muted-foreground">
                  {c.label}
                </h3>
                {getToolsByCategory(id).map((t) => (
                  <ToolLink key={t.slug} tool={t} onNavigate={onNavigate} />
                ))}
              </section>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function TopNav() {
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    setMenu(false);
    setMobile(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch(true);
      }
      if (e.key === "Escape") {
        setMenu(false);
        setMobile(false);
      }
    };
    const onDown = (e: MouseEvent) => {
      if (!header.current?.contains(e.target as Node)) setMenu(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobile]);

  const item = "inline-flex h-11 items-center rounded-lg px-3 text-[16px] font-medium hover:bg-muted";

  return (
    <header ref={header} className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="wrap flex h-[68px] items-center gap-2">
        <Link href="/" aria-label="BloomPDF home" className="mr-4 flex-shrink-0 rounded-lg">
          <Logo />
        </Link>

        <nav className="hidden items-center lg:flex" aria-label="Main">
          <button type="button" aria-expanded={menu} aria-controls="all-tools-menu" onClick={() => setMenu(!menu)} className={cn(item, "gap-1.5", menu && "bg-muted")}>
            All tools
            <ChevronDown className={cn("h-4 w-4 transition-transform", menu && "rotate-180")} aria-hidden />
          </button>
          <a href={EDITOR_URL} className={item}>
            AI PDF editor
          </a>
          {PAGES.map((p) => (
            <Link key={p.href} href={p.href} aria-current={pathname === p.href ? "page" : undefined} className={cn(item, pathname === p.href && "text-primary")}>
              {p.label}
            </Link>
          ))}
        </nav>

        <div className="flex-1" />

        <button type="button" onClick={() => setSearch(true)} className="hidden h-11 w-56 items-center gap-2.5 rounded-lg border border-input bg-card px-3.5 text-left text-[16px] text-muted-foreground hover:border-foreground sm:flex">
          <Search className="h-[18px] w-[18px]" aria-hidden />
          Find a tool
        </button>
        <button type="button" onClick={() => setSearch(true)} aria-label="Find a tool" className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-muted sm:hidden">
          <Search className="h-5 w-5" />
        </button>
        <ThemeToggle />
        <button
          type="button"
          className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-muted lg:hidden"
          aria-label={mobile ? "Close menu" : "Open menu"}
          aria-expanded={mobile}
          onClick={() => setMobile(!mobile)}
        >
          {mobile ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {menu && (
        <div id="all-tools-menu" className="absolute inset-x-0 top-full hidden max-h-[calc(100vh-68px)] overflow-y-auto border-b border-border bg-popover shadow-pop animate-fade-in lg:block">
          <ToolGroups columns={COLUMNS} onNavigate={() => setMenu(false)} className="wrap grid grid-cols-4 gap-x-10 py-8" />
        </div>
      )}

      {mobile && (
        <div className="fixed inset-x-0 bottom-0 top-[69px] overflow-y-auto bg-background lg:hidden">
          <div className="wrap space-y-8 py-6">
            <nav className="grid grid-cols-2 gap-x-6" aria-label="Pages">
              {[{ href: "/", label: "Home" }, { href: EDITOR_URL, label: "AI PDF editor" }, ...PAGES].map((p) => (
                <Link key={p.href} href={p.href} onClick={() => setMobile(false)} className="flex h-12 items-center border-b border-border text-[18px] font-semibold">
                  {p.label}
                </Link>
              ))}
            </nav>
            <ToolGroups columns={[categories.map((c) => c.id)]} onNavigate={() => setMobile(false)} />
          </div>
        </div>
      )}

      <SearchDialog open={search} onClose={() => setSearch(false)} />
    </header>
  );
}
