import { pageMetadata } from "@/lib/site";
import Link from "next/link";
import Image from "next/image";
import { PageHeader } from "@/components/layout/PageHeader";
import { tools } from "@/lib/tools";

export const metadata = pageMetadata({
  path: "/about",
  title: "About BloomPDF and Stemlen",
  description: "BloomPDF is a set of free, open-source PDF tools made by Stemlen Private Limited in India. Who we are, why files stay on your device, and how to reach us.",
});

const FACTS: [string, React.ReactNode][] = [
  ["Company", "Stemlen Private Limited"],
  ["Registered in", "Telangana, India"],
  ["CIN", "U62011TS2026PTC210559"],
  ["Website", <a key="w" href="https://stemlen.com" className="link">stemlen.com</a>],
  ["Source code", <a key="s" href="https://github.com/stemlen/bloompdf" className="link">GitHub, MIT licence</a>],
];

const PRODUCTS = [
  {
    name: "Fairlx",
    href: "https://fairlx.com",
    text: "Project management for engineering teams, with AI built in.",
    logo: <Image src="https://fairlx.com/Logo.png" alt="" width={40} height={40} className="h-10 w-10 object-contain" unoptimized />,
  },
  {
    name: "School Stacker",
    href: "https://schoolstacker.app",
    text: "Admissions, exams, fees and parent portals for schools.",
    logo: <Image src="https://schoolstacker.app/images/SchoolStackerLogo.svg" alt="" width={40} height={40} className="h-10 w-10 object-contain" unoptimized />,
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader title="PDF tools that respect your privacy">
        BloomPDF is a free set of {tools.length} PDF tools, made by Stemlen. It&apos;s built so that your documents never have to leave your device.
      </PageHeader>

      <section className="border-t border-border py-14 sm:py-20">
        <div className="wrap grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
          <h2 className="h2">Why we made it</h2>
          <div className="max-w-[62ch] space-y-5 text-[18px]">
            <p>Most online PDF sites work by copying your file to their computers, changing it there and sending it back. That&apos;s a lot of trust to ask for when the file is a contract, a tax form or a copy of your passport.</p>
            <p>Modern browsers are powerful enough to do that work themselves. BloomPDF opens, changes and saves your file inside the browser tab. We never receive it, so there&apos;s nothing for us to store or lose.</p>
            <p>There are no accounts, paid plans or watermarks. The code is open source, so anyone can check that it does what we say.</p>
            <p>
              <Link href="/#tools" className="btn-primary mt-2 no-underline">
                See all the tools
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-muted py-14 sm:py-20">
        <div className="wrap grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
          <div>
            <h2 className="h2">Who we are</h2>
            <p className="mt-4 max-w-[48ch] text-[17px] text-muted-foreground">Stemlen builds software for businesses and schools, along with browser-based tools like this one. We think software should be fast, clear and careful with people&apos;s privacy.</p>
          </div>
          <dl className="self-start border-t border-border">
            {FACTS.map(([label, value]) => (
              <div key={label} className="grid gap-x-6 border-b border-border py-4 text-[17px] sm:grid-cols-[180px_1fr]">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-t border-border py-14 sm:py-20">
        <div className="wrap grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
          <h2 className="h2">Our other work</h2>
          <ul className="-mx-3">
            {PRODUCTS.map((p) => (
              <li key={p.name}>
                <a href={p.href} className="flex items-center gap-5 rounded-xl p-3 hover:bg-muted">
                  <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-lg border border-border bg-white">{p.logo}</span>
                  <span>
                    <span className="block text-[18px] font-semibold">{p.name}</span>
                    <span className="block text-[16px] text-muted-foreground">{p.text}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-border py-14">
        <div className="wrap flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <p className="text-[20px] font-semibold">Questions, or want to work with us?</p>
          <Link href="/contact" className="btn-secondary">
            Contact us
          </Link>
        </div>
      </section>
    </>
  );
}
