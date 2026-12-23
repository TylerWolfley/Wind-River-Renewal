import { site } from "@/content/site";

export const dynamic = "force-static";

export default function robots() {
  if (process.env.WRR_PRIVATE_PREVIEW === "1") return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/"
    },
    sitemap: `${site.url}/sitemap.xml`
  };
}
