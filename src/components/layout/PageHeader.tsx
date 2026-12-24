import type { ReactNode } from "react";

/** The plain title block at the top of every content page. */
export function PageHeader({ title, children, eyebrow }: { title: string; children?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <header className="wrap pb-10 pt-12 sm:pb-14 sm:pt-20">
      {eyebrow && <div className="mb-3 text-[16px] text-muted-foreground">{eyebrow}</div>}
      <h1 className="h1 max-w-[20ch]">{title}</h1>
      {children && <div className="lede mt-4 max-w-[58ch]">{children}</div>}
    </header>
  );
}
