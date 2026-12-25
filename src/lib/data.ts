// Đọc tin từ data/items/*.json khi build.
import type { NewsItem } from "../../lib/types.ts";
import { sections } from "../../config/taxonomy.ts";
import { companies, topics } from "../../config/tags.ts";
import { sources, showsExcerpt, showsImages } from "../../config/sources.ts";

const files = import.meta.glob<{ default: NewsItem[] }>("../../data/items/*.json", { eager: true });
// Ảnh do nguồn công bố, theo id tin ("" = không có hoặc nguồn không cho hiện).
const imageFiles = import.meta.glob<{ default: Record<string, string> }>("../../data/images.json", { eager: true });
const images: Record<string, string> = Object.values(imageFiles)[0]?.default ?? {};
// Giới hạn trích đoạn trang gốc cho phép (thẻ robots nosnippet / max-snippet), theo id tin.
const snippetFiles = import.meta.glob<{ default: Record<string, number> }>("../../data/snippets.json", { eager: true });
const snippets: Record<string, number> = Object.values(snippetFiles)[0]?.default ?? {};
const noExcerptSources = new Set(sources.filter((s) => !showsExcerpt(s)).map((s) => s.id));
const noImageSources = new Set(sources.filter((s) => !showsImages(s)).map((s) => s.id));

// Trích đoạn ngắn: tối đa 160 ký tự (như đoạn mô tả của Google News), và không dài hơn mức trang gốc cho phép.
export const EXCERPT_MAX = 160;
function shortExcerpt(item: NewsItem): string {
  if (noExcerptSources.has(item.source)) return "";
  const limit = snippets[item.id];
  const max = typeof limit === "number" && limit >= 0 ? Math.min(limit, EXCERPT_MAX) : EXCERPT_MAX;
  if (max === 0) return "";
  const text = item.excerpt.replace(/…$/, "");
  if (text.length <= max) return item.excerpt;
  const cut = text.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,.;:–-]+$/, "") + "…";
}

// Chỉ dùng vài tháng gần nhất để trang nhẹ.
const MONTHS_TO_SHOW = 3;

export function allItems(): NewsItem[] {
  const keys = Object.keys(files).sort().slice(-MONTHS_TO_SHOW);
  return keys
    .flatMap((k) => files[k].default)
    .map((i) => ({
      ...i,
      excerpt: shortExcerpt(i),
      ...(images[i.id] && !noImageSources.has(i.source) ? { image: images[i.id] } : {}),
    }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export interface Story {
  main: NewsItem;
  others: NewsItem[]; // các báo khác cùng đưa tin
}

const tierOrder = { official: 0, press: 1, community: 2 } as const;

// Gộp các tin cùng clusterId thành một sự kiện, tin chính thức làm tin chính.
export function toStories(items: NewsItem[]): Story[] {
  const groups = new Map<string, NewsItem[]>();
  for (const it of items) {
    if (!groups.has(it.clusterId)) groups.set(it.clusterId, []);
    groups.get(it.clusterId)!.push(it);
  }
  const stories: Story[] = [];
  for (const group of groups.values()) {
    group.sort(
      (a, b) => tierOrder[a.sourceTier] - tierOrder[b.sourceTier] || a.publishedAt.localeCompare(b.publishedAt),
    );
    stories.push({ main: group[0], others: group.slice(1) });
  }
  const latest = (s: Story) =>
    [s.main, ...s.others].reduce((m, i) => (i.publishedAt > m ? i.publishedAt : m), s.main.publishedAt);
  return stories.sort((a, b) => latest(b).localeCompare(latest(a)));
}

export function itemsInSection(section: string): NewsItem[] {
  return allItems().filter((i) => i.section === section);
}

export function itemsInCategory(section: string, category: string): NewsItem[] {
  return allItems().filter((i) => i.section === section && i.category === category);
}

export function sectionName(id: string): string {
  return sections[id]?.name ?? id;
}

export function categoryName(section: string, id: string | null): string | null {
  if (!id) return null;
  return sections[section]?.categories[id]?.name ?? id;
}

export function companyName(id: string): string {
  return companies[id]?.name ?? id;
}

export function topicName(id: string): string {
  return topics[id]?.name ?? id;
}

const TZ = "Asia/Ho_Chi_Minh";

export function dayKey(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(iso),
  );
}

export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: TZ, weekday: "long", day: "numeric", month: "long",
  }).format(new Date(iso));
}

// Ví dụ "23/12 · 14:15", giờ Việt Nam. Trình duyệt đổi thành "2 giờ trước" khi tải trang.
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, day: "2-digit", month: "2-digit" }).format(d);
  return `${day} · ${formatTime(iso)}`;
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function groupByDay(stories: Story[]): { day: string; label: string; stories: Story[] }[] {
  const out: { day: string; label: string; stories: Story[] }[] = [];
  for (const s of stories) {
    const day = dayKey(s.main.publishedAt);
    let g = out.find((x) => x.day === day);
    if (!g) {
      g = { day, label: formatDay(s.main.publishedAt), stories: [] };
      out.push(g);
    }
    g.stories.push(s);
  }
  return out;
}

// Lần lấy tin gần nhất (để hiện "Cập nhật lúc ...").
export function lastUpdated(): string | null {
  let max: string | null = null;
  for (const i of allItems()) if (!max || i.fetchedAt > max) max = i.fetchedAt;
  return max;
}

export function storyCompanies(s: Story): string[] {
  return [...new Set([s.main, ...s.others].flatMap((i) => i.companies))];
}
