import { pageMetadata } from "@/lib/site";
import { PageHeader } from "@/components/layout/PageHeader";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata = pageMetadata({
  path: "/privacy-policy",
  title: "Privacy Policy | BloomPDF",
  description: "Your PDF files stay on your device. This policy explains that, what the optional AI is sent, and what we collect when you visit: analytics, cookies and ads.",
});

export default function PrivacyPolicyPage() {
  const lastUpdated = "December 25, 2026";

  return (
    <div>
      {/* ═══ HERO ═══ */}
      <PageHeader title="Privacy policy" eyebrow={`Last updated ${lastUpdated}`}>
        Your files stay on your device. The one exception is Ask AI in the editor, which is sent text only if you use it. This page explains both, and what we collect when you visit the site.
      </PageHeader>

      {/* ═══ CONTENT ═══ */}
      <div className="wrap border-t border-border pb-20 pt-12">
        <div className="max-w-[760px] space-y-14">
          {/* Section 1 */}
          <section className="space-y-4">
            <h2 className="text-[1.625rem] font-bold leading-tight">
                1. Overview
              </h2>
            <p className="text-[17px] text-muted-foreground ">
              This Privacy Policy explains how <strong className="text-foreground">BloomPDF</strong> (accessible at{" "}
              <a href="https://bloompdf.app" className="text-primary font-semibold hover:underline">bloompdf.app</a>), a product of{" "}
              <strong className="text-foreground">Stemlen Private Limited</strong> (CIN: U62011TS2026PTC210559), collects, uses, and protects information when you use our website and PDF tools. By using BloomPDF, you agree to the practices described in this policy.
            </p>
            <p className="text-[17px] text-muted-foreground ">
              BloomPDF is fundamentally different from traditional online PDF tools. All PDF processing operations — including merging, splitting, compressing, converting, OCR, editing, and encrypting — are executed <strong className="text-foreground">entirely within your web browser</strong> using WebAssembly and client-side JavaScript. Your files are never uploaded to or stored on our servers. Ask AI, an optional part of our AI PDF editor, is the one feature that sends text from a document. It is off until you turn it on, and section 3.3 explains it.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-4">
            <h2 className="text-[1.625rem] font-bold leading-tight">
                2. Information We Do NOT Collect
              </h2>
            <p className="text-[17px] text-muted-foreground ">
              We want to be transparent about what we <strong className="text-foreground">do not</strong> collect or access:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { title: "Your PDF Files", desc: "Your documents are processed locally in your browser memory. We never receive, store, cache, or have access to any file you load into BloomPDF." },
                { title: "Document Contents", desc: "The text, images, metadata, and structure of your PDFs remain exclusively on your device. The only exception is text you choose to send with Ask AI (section 3.3)." },
                { title: "Personal Accounts", desc: "BloomPDF does not require user registration, login, or account creation. We do not collect names, email addresses, or passwords through the tool." },
                { title: "File History", desc: "We do not maintain any history of documents you have processed. The tools forget your file when you close the tab. The editor keeps an open file in your own browser until you close it, so a reload doesn't lose your work." },
              ].map((item) => (
                <div
                  key={item.title}
                  className="border border-border rounded-xl p-5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <h3 className="text-[17px] font-semibold">{item.title}</h3>
                  </div>
                  <p className="text-[16px] text-muted-foreground ">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3 */}
          <section className="space-y-4">
            <h2 className="text-[1.625rem] font-bold leading-tight">
                3. Information We DO Collect
              </h2>
            <p className="text-[17px] text-muted-foreground ">
              We do not collect your PDF files. We do use certain services to improve the website experience and sustain the platform financially:
            </p>

            <div className="space-y-6 mt-4">
              {/* Analytics */}
              <div className="border border-border rounded-xl p-6 space-y-3">
                <h3 className="text-[19px] font-bold text-foreground">
                  3.1 Google Analytics
                </h3>
                <p className="text-[17px] text-muted-foreground ">
                  We use <strong className="text-foreground">Google Analytics</strong> (measurement ID: G-DT90DQL3XY) to understand how visitors interact with our website. Google Analytics collects anonymized usage data including:
                </p>
                <ul className="list-disc pl-6 space-y-1 text-[17px] text-muted-foreground">
                  <li>Pages visited and time spent on each page</li>
                  <li>Approximate geographic location (country/city level, not precise location)</li>
                  <li>Browser type, operating system, and device category</li>
                  <li>Referral source (how you arrived at our website)</li>
                  <li>General interaction events (e.g., which tools are used most frequently)</li>
                </ul>
                <p className="text-[17px] text-muted-foreground ">
                  This data is aggregated and anonymized. It does not include any personally identifiable information (PII) or any content from your documents. You can opt out of Google Analytics by installing the{" "}
                  <a
                    href="https://tools.google.com/dlpage/gaoptout"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary font-semibold hover:underline"
                  >
                    Google Analytics Opt-out Browser Add-on
                  </a>.
                </p>
              </div>

              {/* Advertising */}
              <div className="border border-border rounded-xl p-6 space-y-3">
                <h3 className="text-[19px] font-bold text-foreground">
                  3.2 Google AdSense (Advertising)
                </h3>
                <p className="text-[17px] text-muted-foreground ">
                  BloomPDF uses <strong className="text-foreground">Google AdSense</strong> to display advertisements on the website. Google AdSense may use cookies and web beacons to serve ads based on your prior visits to our website or other websites on the internet. Specifically:
                </p>
                <ul className="list-disc pl-6 space-y-1 text-[17px] text-muted-foreground">
                  <li>Google uses the <strong>DoubleClick cookie</strong> to serve ads based on your browsing activity across websites</li>
                  <li>You may opt out of personalized advertising by visiting{" "}
                    <a
                      href="https://www.google.com/settings/ads"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary font-semibold hover:underline"
                    >
                      Google Ads Settings
                    </a>
                  </li>
                  <li>Third-party vendors and ad networks may also use cookies and web beacons to serve and measure ads</li>
                  <li>You can opt out of third-party vendor cookies by visiting the{" "}
                    <a
                      href="https://www.aboutads.info/choices/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary font-semibold hover:underline"
                    >
                      Digital Advertising Alliance opt-out page
                    </a>
                  </li>
                </ul>
              </div>

              {/* Ask AI */}
              <div id="ask-ai" className="scroll-mt-24 border border-border rounded-xl p-6 space-y-3">
                <h3 className="text-[19px] font-bold text-foreground">
                  3.3 Ask AI in the AI PDF editor
                </h3>
                <p className="text-[17px] text-muted-foreground ">
                  The editor at editor.bloompdf.app has an optional AI. It is off until you agree to turn it on, and nothing is sent until you ask it something. When you do:
                </p>
                <ul className="list-disc pl-6 space-y-1 text-[17px] text-muted-foreground">
                  <li>Your question, the conversation so far and the text of the pages the AI reads pass through our server to <strong>Sarvam AI</strong>, a company in India. The PDF file itself is not sent.</li>
                  <li>We do not keep that text. Sarvam AI can keep it and use it to improve its AI, so please don&apos;t use the AI for private documents.</li>
                  <li>To share the free daily amount fairly, we count use with a code made from your network address and the date. The code can&apos;t be turned back into your address, and it is deleted within two days of your last request.</li>
                  <li>If you use your own key for another AI service, your key is kept in your browser. Your key and the text go directly from your browser to that service, under its own privacy policy, and not to us.</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Section 4 */}
          <section className="space-y-4">
            <h2 className="text-[1.625rem] font-bold leading-tight">
                4. Cookies & Local Storage
              </h2>
            <p className="text-[17px] text-muted-foreground ">
              BloomPDF uses the following cookies and browser storage mechanisms:
            </p>

            <div className="overflow-x-auto rounded-xl border border-border ">
              <table className="w-full text-left text-[16px] border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="p-4 font-semibold text-foreground">Type</th>
                    <th className="p-4 font-semibold text-foreground">Purpose</th>
                    <th className="p-4 font-semibold text-foreground">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  <tr>
                    <td className="p-4 font-medium text-foreground">Google Analytics Cookies</td>
                    <td className="p-4 text-muted-foreground">Measure website traffic and usage patterns</td>
                    <td className="p-4 text-muted-foreground">Up to 2 years</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-foreground">Google AdSense Cookies</td>
                    <td className="p-4 text-muted-foreground">Serve relevant advertisements and measure ad performance</td>
                    <td className="p-4 text-muted-foreground">Varies by cookie</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-foreground">Theme Preference</td>
                    <td className="p-4 text-muted-foreground">Remember your light/dark mode preference</td>
                    <td className="p-4 text-muted-foreground">Persistent (localStorage)</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-foreground">Favorites & Recent Tools</td>
                    <td className="p-4 text-muted-foreground">Store your favorited and recently used tools for convenience</td>
                    <td className="p-4 text-muted-foreground">Persistent (localStorage)</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-foreground">Editor: open file, saved signatures, AI key</td>
                    <td className="p-4 text-muted-foreground">Bring your work back after a reload, and remember signatures and an AI key you chose to save. Kept in your browser only</td>
                    <td className="p-4 text-muted-foreground">Until you close the file, delete them or clear your browser data</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="text-[17px] text-muted-foreground ">
              You can clear cookies and local storage at any time through your browser settings. Doing so will reset your theme preference and tool favorites. In the editor, it also removes a file you have open, saved signatures and a saved AI key, so download your work first.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-4">
            <h2 className="text-[1.625rem] font-bold leading-tight">
                5. Data Security
              </h2>
            <p className="text-[17px] text-muted-foreground ">
              Security is at the core of BloomPDF&apos;s architecture:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-[17px] text-muted-foreground ">
              <li>
                <strong className="text-foreground">SSL/TLS Encryption:</strong> All connections to bloompdf.app are encrypted using HTTPS with modern TLS protocols, preventing man-in-the-middle interception.
              </li>
              <li>
                <strong className="text-foreground">Client-Side Architecture:</strong> Our zero-upload architecture means there is no server-side attack surface for your documents. Files exist only in your browser&apos;s temporary memory.
              </li>
              <li>
                <strong className="text-foreground">Open Source Transparency:</strong> BloomPDF&apos;s source code is publicly available on{" "}
                <a
                  href="https://github.com/stemlen/bloompdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary font-semibold hover:underline"
                >
                  GitHub
                </a>{" "}
                for independent security review and auditing by anyone.
              </li>
              <li>
                <strong className="text-foreground">No Data Retention:</strong> Since documents are processed locally, we keep no copy of them. Text you send with Ask AI is passed on and not kept by us (see section 3.3 for what Sarvam AI may keep).
              </li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="space-y-4">
            <h2 className="text-[1.625rem] font-bold leading-tight">
                6. Your Rights (GDPR & CCPA)
              </h2>
            <p className="text-[17px] text-muted-foreground ">
              Depending on your jurisdiction, you may have the following rights regarding your personal data:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-[17px] text-muted-foreground ">
              <li>
                <strong className="text-foreground">Right of Access:</strong> You may request information about what personal data (if any) we hold about you.
              </li>
              <li>
                <strong className="text-foreground">Right to Erasure:</strong> You may request deletion of your personal data. Since we do not store document data or require accounts, there is minimal personal data to delete beyond analytics cookies.
              </li>
              <li>
                <strong className="text-foreground">Right to Opt Out:</strong> You may opt out of personalized advertising via Google Ads Settings and opt out of analytics via the Google Analytics opt-out add-on.
              </li>
              <li>
                <strong className="text-foreground">Do Not Track:</strong> We respect Do Not Track (DNT) browser signals where technically feasible.
              </li>
            </ul>
            <p className="text-[17px] text-muted-foreground ">
              To exercise any of these rights, please contact us at{" "}
              <a href="mailto:info@stemlen.com" className="text-primary font-semibold hover:underline">
                info@stemlen.com
              </a>.
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-4">
            <h2 className="text-[1.625rem] font-bold leading-tight">
                7. Third-Party Links
              </h2>
            <p className="text-[17px] text-muted-foreground ">
              BloomPDF may contain links to external websites such as our parent company (<a href="https://stemlen.com" target="_blank" rel="noopener noreferrer" className="text-primary font-semibold hover:underline">stemlen.com</a>), our GitHub repository, and other third-party resources. We are not responsible for the privacy practices or content of these external sites. We encourage you to review the privacy policies of any third-party websites you visit.
            </p>
          </section>

          {/* Section 8 */}
          <section className="space-y-4">
            <h2 className="text-[1.625rem] font-bold leading-tight">
                8. Children&apos;s Privacy
              </h2>
            <p className="text-[17px] text-muted-foreground ">
              BloomPDF is not directed at children under the age of 13 (or the applicable age of digital consent in your jurisdiction). We do not knowingly collect personal information from children. If we become aware that a child under 13 has provided us with personal data, we will take steps to delete such information promptly.
            </p>
          </section>

          {/* Section 9 */}
          <section className="space-y-4">
            <h2 className="text-[1.625rem] font-bold leading-tight">
                9. Changes to This Policy
              </h2>
            <p className="text-[17px] text-muted-foreground ">
              We may update this Privacy Policy from time to time to reflect changes in our practices, technologies, or legal requirements. Any updates will be posted on this page with a revised &quot;Last Updated&quot; date. We encourage you to periodically review this page for the latest information on our privacy practices.
            </p>
          </section>

          {/* Section 10 - Contact */}
          <section className="border-t border-border pt-10 space-y-4">
            <h2 className="text-[1.625rem] font-bold leading-tight">
                10. Contact Us
              </h2>
            <p className="text-[17px] text-muted-foreground ">
              If you have any questions, concerns, or requests regarding this Privacy Policy or our data handling practices, please contact us:
            </p>
            <div className="space-y-2 text-[17px]">
              <p className="text-foreground font-semibold">Stemlen Private Limited</p>
              <p className="text-muted-foreground">CIN: U62011TS2026PTC210559</p>
              <p className="text-muted-foreground">Telangana, India</p>
              <p className="text-muted-foreground">
                Email:{" "}
                <a href="mailto:info@stemlen.com" className="text-primary font-semibold hover:underline">
                  info@stemlen.com
                </a>
              </p>
              <p className="text-muted-foreground">
                Website:{" "}
                <a href="https://stemlen.com" target="_blank" rel="noopener noreferrer" className="text-primary font-semibold hover:underline">
                  stemlen.com
                </a>
              </p>
            </div>
          </section>

          {/* Related links */}
          <div className="flex flex-wrap gap-4 pt-4">
            <Link
              href="/terms-and-conditions"
              className="inline-flex items-center gap-2 text-[17px] font-semibold text-primary hover:underline"
            >
              Terms & Conditions <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 text-[17px] font-semibold text-primary hover:underline"
            >
              Contact Us <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 text-[17px] font-semibold text-primary hover:underline"
            >
              About BloomPDF <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
