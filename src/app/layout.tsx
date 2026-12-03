import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/react";
import "./globals.css";
import { FAQS } from "@/lib/content";
import { SITE_CONFIG } from "@/lib/monetization";

const TITLE = "ResumePulse - Free ATS Resume Checker & Brutal Resume Roaster";
const DESCRIPTION =
  "Find out if an ATS will reject your resume in 5 seconds. Free keyword match, impact audit and structure check. 100% browser-only: your resume never leaves your device.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.siteUrl),
  title: { default: TITLE, template: `%s | ${SITE_CONFIG.siteName}` },
  description: DESCRIPTION,
  applicationName: SITE_CONFIG.siteName,
  keywords: ["ATS resume checker", "resume scanner", "ATS score", "resume keywords", "job description match", "resume roast"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_CONFIG.siteUrl,
    siteName: SITE_CONFIG.siteName,
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4f46e5",
};

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_CONFIG.siteName,
    url: SITE_CONFIG.siteUrl,
    description: DESCRIPTION,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Any (web browser)",
    browserRequirements: "Requires JavaScript",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    featureList: [
      "ATS keyword match against a job description",
      "Impact and quantification audit",
      "Resume structure check",
      "Shareable PNG score card",
      "Runs 100% in the browser; no resume upload",
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="impact-site-verification" {...({ value: "3c9ab2e2-e22a-45b5-85b6-c41a40116ddb" } as Record<string, string>)} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
