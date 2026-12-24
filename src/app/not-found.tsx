import Link from "next/link";
import { getToolBySlug } from "@/lib/tools";
import { ToolRow } from "@/components/landing/ToolDirectory";
import { PageHeader } from "@/components/layout/PageHeader";

const SUGGESTED = ["merge-pdf", "compress-pdf", "pdf-to-word", "jpg-to-pdf"];

export default function NotFound() {
  return (
    <>
      <PageHeader title="We can't find that page">The address may be mistyped, or the page may have moved. One of these might be what you were after.</PageHeader>
      <div className="wrap pb-24">
        <ul className="grid max-w-3xl gap-x-10 border-t border-border pt-6 sm:grid-cols-2">
          {SUGGESTED.map((slug) => (
            <li key={slug}>
              <ToolRow tool={getToolBySlug(slug)!} />
            </li>
          ))}
        </ul>
        <Link href="/#tools" className="btn-primary mt-8">
          See all the tools
        </Link>
      </div>
    </>
  );
}
