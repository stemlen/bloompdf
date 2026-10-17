"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, ChevronDown, Menu, Search, X } from "lucide-react";
import { categories } from "@/lib/categories";
import { getToolsByCategory, getToolUrl, searchTools, tools } from "@/lib/tools";
import { ToolIcon } from "@/components/icons/ToolIcons";
import { CategoryIcon } from "@/components/art/CategoryIcon";
import { Logo } from "@/components/art/Logo";
import { Pencil } from "@/components/art/Doodles";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/lib/utils";

const EDITOR_URL = "https://editor.bloompdf.app/";

function ToolLink({ slug, onClick }: { slug: string; onClick?: () => void }) {
  const t = tools.find((x) => x.slug === slug)!;
  const href = getToolUrl(slug);
  const external = href.startsWith("http");
  return (
    <Link
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener" : undefined}
      onClick={onClick}
      className="group flex items-center gap-2.5 px-2 py-1.5 -mx-2 rounded-lg hover:bg-muted transition-colors"
    >
      <ToolIcon slug={slug} size={26} />
      <span className="text-[13px] font-medium text-foreground/90 group-hover:text-foreground truncate">{t.name}</span>
    </Link>
  );
}

function MegaMenu({ columns, onNavigate }: { columns: string[][]; onNavigate: () => void }) {
  return (
    <div className="grid gap-x-8 p-6" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(190px, 1fr))` }}>
      {columns.map((col) => (
        <div key={col.join()} className="space-y-6 min-w-0">
          {col.map((id) => {
            const c = categories.find((x) => x.id === id)!;
            return (
              <div key={id}>
                <p className="flex items-center gap-2 mb-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <CategoryIcon id={c.id} size={15} />
                  {c.label}
                </p>
                <div className="space-y-0.5">
                  {getToolsByCategory(c.id).map((t) => (
                    <ToolLink key={t.slug} slug={t.slug} onClick={onNavigate} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function NavSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const results = q.trim() ? searchTools(q).slice(0, 7) : [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const go = (slug: string) => {
    const url = getToolUrl(slug);
    setOpen(false);
    setQ("");
    inputRef.current?.blur();
    if (url.startsWith("http")) window.open(url, "_blank", "noopener");
    else router.push(url);
  };

  return (
    <div ref={boxRef} className="relative w-full">
      <div className="flex items-center gap-2 h-9 pl-3 pr-1.5 rounded-xl border border-border bg-muted/60 focus-within:bg-card focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10 transition">
        <Search className="w-4 h-4 text-muted-foreground" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && results[active]) go(results[active].slug);
            else if (e.key === "Escape") {
              setOpen(false);
              inputRef.current?.blur();
            }
          }}
          placeholder="Search tools…"
          aria-label="Search tools"
          className="flex-1 min-w-0 bg-transparent text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <kbd className="hidden lg:inline-flex items-center h-6 px-1.5 rounded-md border border-border bg-card text-[10.5px] font-semibold text-muted-foreground">⌘K</kbd>
      </div>
      {open && q.trim() && (
        <div className="absolute right-0 mt-2 w-[min(380px,92vw)] rounded-2xl border border-border bg-popover shadow-xl p-2 animate-fade-in z-50">
          {results.length === 0 ? (
            <p className="px-3 py-4 text-[13px] text-muted-foreground">No tools match “{q}”.</p>
          ) : (
            results.map((t, i) => (
              <button
                key={t.slug}
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(t.slug)}
                className={cn("w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left", i === active && "bg-muted")}
              >
                <ToolIcon slug={t.slug} size={30} />
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-semibold text-foreground">{t.name}</span>
                  <span className="block text-[11.5px] text-muted-foreground truncate">{t.description}</span>
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export function TopNav() {
  const pathname = usePathname();
  const [menu, setMenu] = useState<null | "tools" | "convert">(null);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenu(null);
    setMobile(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobile]);

  const openMenu = (m: "tools" | "convert") => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMenu(m);
  };
  const scheduleClose = () => {
    closeTimer.current = setTimeout(() => setMenu(null), 140);
  };

  const navLink = (href: string, label: string) => (
    <Link
      href={href}
      className={cn(
        "h-9 px-3 inline-flex items-center rounded-lg text-[13.5px] font-medium transition-colors",
        pathname === href ? "text-foreground bg-muted" : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
      )}
    >
      {label}
    </Link>
  );

  return (
    <header
      className={cn(
        "fixed top-0 inset-x-0 z-50 h-[58px] transition-all",
        scrolled || mobile ? "bg-background/85 backdrop-blur-xl border-b border-border shadow-[0_1px_12px_-6px_rgba(0,0,0,0.12)]" : "bg-background/60 backdrop-blur-md border-b border-transparent"
      )}
    >
      <div className="max-w-screen-xl mx-auto h-full px-4 sm:px-6 flex items-center gap-3">
        <Link href="/" aria-label="BloomPDF home" className="flex items-center flex-shrink-0 -ml-2 sm:-ml-1 mr-3 sm:mr-6 overflow-visible">
          <Logo variant="nav" />
        </Link>

        <nav className="hidden lg:flex items-center gap-0.5" aria-label="Main">
          {(["tools", "convert"] as const).map((m) => (
            <div key={m} className="relative" onMouseEnter={() => openMenu(m)} onMouseLeave={scheduleClose}>
              <button
                type="button"
                aria-expanded={menu === m}
                aria-haspopup="true"
                onClick={() => setMenu(menu === m ? null : m)}
                className={cn(
                  "h-9 px-3 inline-flex items-center gap-1 rounded-lg text-[13.5px] font-medium transition-colors",
                  menu === m ? "text-foreground bg-muted" : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                )}
              >
                {m === "tools" ? "All tools" : "Convert"}
                <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", menu === m && "rotate-180")} />
              </button>
              {menu === m && (
                <div className={cn("absolute top-full pt-2", m === "tools" ? "-left-28" : "left-0")}>
                  <div className="rounded-2xl border border-border bg-popover shadow-2xl animate-scale-in origin-top overflow-hidden">
                    <MegaMenu
                      columns={m === "tools" ? [["organize"], ["optimize", "intelligence"], ["edit"], ["security"]] : [["convert-to"], ["convert-from"]]}
                      onNavigate={() => setMenu(null)}
                    />
                    {m === "tools" && (
                      <div className="flex items-center justify-between px-6 py-3 border-t border-border bg-muted/40 text-[12.5px]">
                        <span className="text-muted-foreground">Every tool runs privately in your browser.</span>
                        <Link href="/#tools" onClick={() => setMenu(null)} className="font-semibold text-primary hover:underline">
                          Browse all {tools.length} tools →
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
          <a
            href={EDITOR_URL}
            target="_blank"
            rel="noopener"
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-[13.5px] font-medium text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
          >
            <Pencil size={15} className="text-primary" /> PDF Editor
            <ArrowUpRight className="w-3 h-3 opacity-60" />
          </a>
          {navLink("/about", "About")}
          {navLink("/blog", "Blog")}
          {navLink("/contact", "Contact")}
        </nav>

        <div className="flex-1" />
        <div className="hidden sm:block w-[200px] lg:w-[240px]">
          <NavSearch />
        </div>
        <ThemeToggle />
        <button
          type="button"
          className="lg:hidden w-9 h-9 inline-flex items-center justify-center rounded-lg text-foreground hover:bg-muted"
          aria-label={mobile ? "Close menu" : "Open menu"}
          aria-expanded={mobile}
          onClick={() => setMobile(!mobile)}
        >
          {mobile ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobile && (
        <div className="lg:hidden fixed inset-x-0 top-[58px] bottom-0 bg-background overflow-y-auto animate-fade-in">
          <div className="px-4 py-5 space-y-6">
            <div className="sm:hidden">
              <NavSearch />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                ["/", "Home"],
                ["/about", "About"],
                ["/blog", "Blog"],
                ["/contact", "Contact"],
              ].map(([href, label]) => (
                <Link key={href} href={href} className="h-11 px-4 flex items-center rounded-xl border border-border bg-card text-[14px] font-semibold text-foreground">
                  {label}
                </Link>
              ))}
              <a href={EDITOR_URL} target="_blank" rel="noopener" className="col-span-2 h-11 px-4 flex items-center gap-2 rounded-xl bg-primary text-primary-foreground text-[14px] font-semibold">
                <Pencil size={16} /> Open the PDF Editor <ArrowUpRight className="w-4 h-4 ml-auto" />
              </a>
            </div>
            {categories.map((c) => (
              <div key={c.id}>
                <p className="flex items-center gap-2 mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <CategoryIcon id={c.id} size={15} /> {c.label}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
                  {getToolsByCategory(c.id).map((t) => (
                    <ToolLink key={t.slug} slug={t.slug} onClick={() => setMobile(false)} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
