import type { MetadataRoute } from "next";
import { airlines, bags, genrank, siteUrl } from "@/lib/data";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/data", "/table", ...airlines.flatMap((a) => [`/${a.slug}`, `/${a.slug}/my-bag`, ...bags.map((b) => `/${a.slug}/${b.slug}`)])];
  return paths.map((p) => ({ url: siteUrl + p, lastModified: genrank.week }));
}
