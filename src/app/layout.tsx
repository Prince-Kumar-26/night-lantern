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
  title: "NightLantern — A Quiet Place to Talk When You Can't Sleep",
  description:
    "A 100% free, calm, anonymous, text-first space to talk, listen, or keep someone company—matched by intent, not profiles or gender.",
  keywords: [
    "late night chat",
    "anonymous peer support",
    "someone to talk to",
    "can't sleep",
    "loneliness support",
  ],
  openGraph: {
    title: "NightLantern — Anonymous Late-Night Peer Support",
    description:
      "100% free, text-first 1-on-1 conversations. Choose Talker, Mutual, or Listener—no profiles, no gender filters.",
    type: "website",
    siteName: "NightLantern",
  },
  twitter: {
    card: "summary_large_image",
    title: "NightLantern — Anonymous Late-Night Peer Support",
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

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://nightlantern.in/#organization",
      name: "NightLantern",
      url: "https://nightlantern.in",
      logo: "https://nightlantern.in/icon.svg",
      sameAs: ["https://github.com/Prince-Kumar-26/night-lantern"],
    },
    {
      "@type": "WebSite",
      "@id": "https://nightlantern.in/#website",
      url: "https://nightlantern.in",
      name: "NightLantern",
      description:
        "A 100% free, anonymous, text-first 1-on-1 peer support and late-night conversation platform.",
      publisher: { "@id": "https://nightlantern.in/#organization" },
    },
    {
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
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Do I need an account?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. You can start chatting anonymously in one click. Optional sign-in is only for saving chats and Memory Notes.",
          },
        },
        {
          "@type": "Question",
          name: "Who is Hearth?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Hearth is our transparent AI listener companion that joins after 9 seconds when no human listener is awake yet.",
          },
        },
        {
          "@type": "Question",
          name: "Are human conversations saved?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. 1-on-1 human chats are ephemeral and disappear as soon as you leave.",
          },
        },
        {
          "@type": "Question",
          name: "What if someone is rude or inappropriate?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Use the one-tap Report button to leave immediately and block re-matching, backed by automatic abuse and crisis guardrails.",
          },
        },
      ],
    },
  ],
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
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
        <LanternCursor />
        {children}
      </body>
    </html>
  );
}
