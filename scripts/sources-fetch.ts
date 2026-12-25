// Tải tin thô từ từng loại nguồn: RSS, trang HTML, API Hacker News.
import Parser from "rss-parser";
import * as cheerio from "cheerio";
import type { SourceDef } from "../config/sources.ts";
import { rssImage } from "./images.ts";

export interface RawItem {
  title: string;
  url: string;
  publishedAt?: string;
  excerpt?: string;
  rssCategories?: string[];
  image?: string; // địa chỉ ảnh do nguồn đưa trong RSS
}

const USER_AGENT = "news-bot/0.1 (+https://github.com/nguyenduyhanh/news)";
const TIMEOUT_MS = 20_000;

async function get(url: string, accept: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} khi tải ${url}`);
  return res.text();
}

const parser = new Parser({
  customFields: {
    item: [
      ["media:content", "mediaContent", { keepArray: true }],
      ["media:thumbnail", "mediaThumbnail", { keepArray: true }],
      ["content:encoded", "contentEncoded"],
      ["description", "description"],
    ],
  },
});

export async function fetchRss(source: SourceDef): Promise<RawItem[]> {
  const xml = await get(source.url, "application/rss+xml, application/atom+xml, application/xml, text/xml");
  return parseRss(xml);
}

export async function parseRss(xml: string): Promise<RawItem[]> {
  const feed = await parser.parseString(xml);
  return (feed.items ?? [])
    .filter((it) => it.title && it.link)
    .map((it) => ({
      title: it.title!.trim(),
      url: it.link!.trim(),
      publishedAt: it.isoDate ?? it.pubDate,
      excerpt: it.contentSnippet ?? it.summary ?? it.content ?? "",
      rssCategories: (it.categories ?? []).map(String),
      image: rssImage(it, it.link) ?? undefined,
    }));
}

const MONTHS = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;

export async function fetchHtml(source: SourceDef): Promise<RawItem[]> {
  if (!source.selector) throw new Error("Nguồn html thiếu selector");
  const html = await get(source.url, "text/html");
  return parseHtml(html, source);
}

export function parseHtml(html: string, source: SourceDef): RawItem[] {
  const sel = source.selector!;
  const $ = cheerio.load(html);
  const seen = new Set<string>();
  const items: RawItem[] = [];
  $(sel.item).each((_, el) => {
    const a = $(el);
    const href = a.attr("href");
    const title = a.find(sel.title).first().text().replace(/\s+/g, " ").trim();
    // Link chỉ dẫn tới trang chuyên mục thì không có tiêu đề, bỏ qua.
    if (!href || !title || seen.has(href)) return;
    seen.add(href);
    let date = "";
    if (sel.date) {
      let node = a;
      for (let i = 0; i < 5 && !date; i++) {
        node = node.parent();
        const t = node.find(sel.date).first();
        date = (t.attr("datetime") ?? t.text()).trim();
      }
    }
    items.push({
      title,
      url: new URL(href, source.url).toString(),
      publishedAt: date && (MONTHS.test(date) || /\d{4}-\d{2}-\d{2}/.test(date)) ? date : undefined,
      excerpt: sel.excerpt ? a.find(sel.excerpt).first().text().trim() : "",
    });
  });
  return items;
}

interface HnItem {
  id: number;
  title?: string;
  url?: string;
  score?: number;
  time?: number;
  type?: string;
  dead?: boolean;
  deleted?: boolean;
}

// Hacker News: lấy 60 tin top, giữ tin đủ điểm và có link ngoài.
export async function fetchHn(source: SourceDef): Promise<RawItem[]> {
  const ids: number[] = JSON.parse(await get(`${source.url}/topstories.json`, "application/json"));
  const top = ids.slice(0, 60);
  const results: RawItem[] = [];
  // Tải tuần tự theo từng nhóm nhỏ để không gọi dồn dập.
  for (let i = 0; i < top.length; i += 10) {
    const batch = await Promise.all(
      top.slice(i, i + 10).map(async (id) => {
        try {
          return JSON.parse(await get(`${source.url}/item/${id}.json`, "application/json")) as HnItem;
        } catch {
          return null;
        }
      }),
    );
    for (const it of batch) {
      if (!it || it.dead || it.deleted || it.type !== "story" || !it.url || !it.title) continue;
      if ((it.score ?? 0) < (source.minScore ?? 100)) continue;
      results.push({
        title: it.title,
        url: it.url,
        publishedAt: it.time ? new Date(it.time * 1000).toISOString() : undefined,
        excerpt: `${it.score} điểm trên Hacker News`,
      });
    }
  }
  return results;
}

export async function fetchSource(source: SourceDef): Promise<RawItem[]> {
  switch (source.type) {
    case "rss":
      return fetchRss(source);
    case "html":
      return fetchHtml(source);
    case "hn-api":
      return fetchHn(source);
  }
}
