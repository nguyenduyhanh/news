import rss from "@astrojs/rss";
import type { NewsItem } from "../../lib/types.ts";

export function feed(site: URL | undefined, title: string, description: string, items: NewsItem[]) {
  return rss({
    title,
    description,
    site: site ?? "https://news.pages.dev",
    items: items.slice(0, 50).map((i) => ({
      title: i.title,
      link: i.url,
      pubDate: new Date(i.publishedAt),
      description: [i.excerpt, `Nguồn: ${i.sourceName}`, i.attribution].filter(Boolean).join(" · "),
    })),
    customData: "<language>vi</language>",
  });
}
