import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.APP_ORIGIN || "https://nightlantern.in";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/insights"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
