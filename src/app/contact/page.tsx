import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = {
  title: "Contact Us | BloomPDF — Get in Touch",
  description:
    "Contact the BloomPDF team at Stemlen Private Limited for support, bug reports, feature requests, enterprise inquiries, and partnership opportunities.",
  alternates: {
    canonical: "https://bloompdf.app/contact",
  },
};

const TOPICS = [
  { title: "Something isn't working", text: "Tell us which tool you used and what happened. Please don't attach private files.", action: "Report a problem", href: "https://github.com/stemlen/bloompdf/issues/new?template=bug_report.md", place: "Opens GitHub" },
  { title: "I have an idea", text: "Suggest a new tool, or a change to one you already use.", action: "Suggest something", href: "https://github.com/stemlen/bloompdf/issues/new?template=feature_request.md", place: "Opens GitHub" },
  { title: "I need help using a tool", text: "Ask anything about BloomPDF. No question is too simple.", action: "Email support", href: "mailto:info@stemlen.com?subject=Support%20Request%20-%20BloomPDF", place: "Opens your email" },
  { title: "Business and partnerships", text: "Custom work, using BloomPDF in your organisation, or press.", action: "Email the team", href: "mailto:info@stemlen.com?subject=Enterprise%20Inquiry%20-%20BloomPDF", place: "Opens your email" },
];

export default function ContactPage() {
  return (
    <>
      <PageHeader title="Contact us">
        Write to{" "}
        <a href="mailto:info@stemlen.com" className="link">
          info@stemlen.com
        </a>
        . We usually reply within one or two working days.
      </PageHeader>

      <section className="border-t border-border py-12 sm:py-16" aria-label="What do you need?">
        <div className="wrap">
          <ul className="divide-y divide-border">
            {TOPICS.map((t) => (
              <li key={t.title}>
                <a href={t.href} className="group grid items-center gap-x-10 gap-y-3 py-7 [li:first-child>&]:pt-0 md:grid-cols-[1fr_auto]">
                  <span>
                    <span className="block text-[21px] font-bold leading-snug">{t.title}</span>
                    <span className="mt-1 block text-[17px] text-muted-foreground">{t.text}</span>
                  </span>
                  <span className="md:text-right">
                    <span className="inline-flex items-center gap-2 text-[17px] font-semibold text-primary group-hover:underline underline-offset-4">
                      {t.action} <ArrowRight className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="block text-[15px] text-muted-foreground">{t.place}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-border bg-muted py-12 sm:py-16">
        <div className="wrap">
          <h2 className="h3">Company details</h2>
          <address className="mt-3 text-[17px] not-italic text-muted-foreground">
            Stemlen Private Limited
            <br />
            Telangana, India
            <br />
            CIN: U62011TS2026PTC210559
          </address>
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            <a href="https://stemlen.com" className="link">stemlen.com</a>
            <a href="https://github.com/stemlen/bloompdf" className="link">GitHub</a>
            <a href="https://www.linkedin.com/company/stemlen/" className="link">LinkedIn</a>
          </p>
        </div>
      </section>
    </>
  );
}
