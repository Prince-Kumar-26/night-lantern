import type { Metadata } from "next";
import { InsightsDashboard } from "@/components/InsightsDashboard";

export const metadata: Metadata = {
  title: "Creator Insights - NightLantern",
  robots: {
    index: false,
    follow: false,
  },
};

export default function InsightsPage() {
  return <InsightsDashboard />;
}
