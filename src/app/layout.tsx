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

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.APP_ORIGIN || "http://localhost:3000",
  ),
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${plusJakarta.variable}`}>
      <body className="min-h-dvh-safe bg-[#09090b] font-sans text-[#f5f2eb] antialiased selection:bg-amber-500/30 selection:text-amber-100">
        <LanternCursor />
        {children}
      </body>
    </html>
  );
}
