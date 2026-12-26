import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { LanternCursor } from "@/components/LanternCursor";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const SITE_URL =
  process.env.APP_ORIGIN ||
  (process.env.NODE_ENV === "production"
    ? "https://nightlantern.in"
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: "/",
  },
  title: "NightLantern - A Quiet Place to Talk When You Can't Sleep",
  description:
    "A 100% free, calm, anonymous, text-first space to talk, listen, or keep someone company - matched by intent, not profiles or gender.",
  keywords: [
    "late night chat",
    "anonymous peer support",
    "someone to talk to",
    "can't sleep",
    "loneliness support",
  ],
  openGraph: {
    title: "NightLantern - Anonymous Late-Night Peer Support",
    description:
      "100% free, text-first 1-on-1 conversations. Choose Talker, Mutual, or Listener - no profiles, no gender filters.",
    url: "/",
    type: "website",
    siteName: "NightLantern",
  },
  twitter: {
    card: "summary_large_image",
    title: "NightLantern - Anonymous Late-Night Peer Support",
    description:
      "A 100% free, calm, text-first space to open up when you can't sleep.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#09090b",
};

const ORG_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://nightlantern.in/#organization",
  name: "NightLantern",
  url: "https://nightlantern.in",
  logo: {
    "@type": "ImageObject",
    url: "https://nightlantern.in/opengraph-image",
    width: 1200,
    height: 630,
  },
  sameAs: ["https://github.com/Prince-Kumar-26/night-lantern"],
};

const WEBSITE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://nightlantern.in/#website",
  url: "https://nightlantern.in",
  name: "NightLantern",
  description:
    "A 100% free, anonymous, text-first 1-on-1 peer support and late-night conversation platform.",
  publisher: { "@id": "https://nightlantern.in/#organization" },
};

const WEBAPP_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "NightLantern",
  url: "https://nightlantern.in",
  applicationCategory: "SocialNetworkingApplication",
  operatingSystem: "Any",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  featureList:
    "Intent-based matching (Talker, Mutual, Listener), anonymous text-only 1-on-1 chat, Hearth AI listener fallback, 10-category crisis and safety guardrails",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${plusJakarta.variable}`}>
      <body className="min-h-dvh-safe bg-[#09090b] font-sans text-[#f5f2eb] antialiased selection:bg-amber-500/30 selection:text-amber-100">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_SCHEMA) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBSITE_SCHEMA) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBAPP_SCHEMA) }}
        />
        <LanternCursor />
        {children}
      </body>
    </html>
  );
}
