import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.APP_ORIGIN || "https://nightlantern.in";
  const lastModified = new Date("2026-12-28");

  const routes: {
    path: string;
    changeFrequency: "daily" | "weekly" | "monthly";
    priority: number;
  }[] = [
    { path: "", changeFrequency: "daily", priority: 1.0 },
    { path: "/about", changeFrequency: "monthly", priority: 0.8 },
    { path: "/safety", changeFrequency: "monthly", priority: 0.8 },
    { path: "/privacy", changeFrequency: "monthly", priority: 0.6 },
    { path: "/terms", changeFrequency: "monthly", priority: 0.6 },
    { path: "/guides", changeFrequency: "weekly", priority: 0.8 },
    {
      path: "/guides/anonymous-chat-vs-peer-support",
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      path: "/guides/how-to-choose-night-chat",
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      path: "/guides/late-night-loneliness",
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      path: "/guides/safe-omegle-alternative-for-venting",
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      path: "/guides/talk-when-you-cant-sleep-at-2am",
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
