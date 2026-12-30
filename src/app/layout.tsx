import type { Metadata } from "next";
import Script from "next/script";
import localFont from "next/font/local";
import "./globals.css";
import { TopNav } from "@/components/layout/TopNav";
import { Footer } from "@/components/layout/Footer";
import { ThemeProvider } from "@/components/providers/theme-provider";

export const metadata: Metadata = {
  metadataBase: new URL("https://bloompdf.app"),
  title: {
    default: "Free AI PDF Editor and PDF Tools | BloomPDF",
    template: "%s | BloomPDF",
  },
  description: "Edit a PDF by clicking or by telling the AI what to change. Free tools to merge, compress, convert and sign PDFs in your browser. No account, no watermark.",
  authors: [{ name: "BloomPDF Team & Stemlen", url: "https://bloompdf.app" }],
  creator: "BloomPDF",
  publisher: "BloomPDF",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

/**
 * Atkinson Hyperlegible Next, drawn by the Braille Institute so letters stay
 * easy to tell apart for people with low vision. Self-hosted.
 */
const sans = localFont({
  src: [
    { path: "../fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2", weight: "200 800", style: "normal" },
    { path: "../fonts/atkinson-hyperlegible-next-latin-wght-italic.woff2", weight: "200 800", style: "italic" },
  ],
  variable: "--font-sans",
  display: "swap",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Global Site & Organization Schema for Search & Answer Engines
  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "BloomPDF",
    "url": "https://bloompdf.app",
    "logo": "https://bloompdf.app/logo.png",
    "description": "Maker of a free, open-source AI PDF editor and PDF tools that run in the browser.",
    "sameAs": [
      "https://bloompdf.app",
      "https://github.com/stemlen/bloompdf",
    ],
  };

  const webSiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "BloomPDF",
    "url": "https://bloompdf.app",
    "description": "A free AI PDF editor and open-source PDF tools that run in your browser.",
  };

  const softwareAppSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "BloomPDF",
    "applicationCategory": "BusinessApplication",
    "operatingSystem": "All (Web Browser)",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD",
    },
    "isAccessibleForFree": true,
    "license": "https://opensource.org/licenses/MIT",
    "codeRepository": "https://github.com/stemlen/bloompdf",
    "description": "Free, open-source PDF tools and an AI PDF editor that run in the browser. Files are not uploaded. Only the optional AI is sent the text of the pages it reads.",
  };

  return (
    <html lang="en" suppressHydrationWarning className={sans.variable}>
      <head>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-DT90DQL3XY"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-DT90DQL3XY');
          `}
        </Script>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareAppSchema) }}
        />
      </head>
      <body className="bg-background text-foreground min-h-screen flex flex-col font-sans">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:font-semibold focus:text-primary-foreground"
          >
            Skip to content
          </a>
          <TopNav />
          <main id="main" className="flex-1">{children}</main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
