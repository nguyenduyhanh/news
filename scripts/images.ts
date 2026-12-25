// Ảnh minh họa cho tin: chỉ lấy ĐỊA CHỈ ảnh do chính nguồn công bố (ảnh trong RSS,
// hoặc thẻ og:image/twitter:image mà trang gốc đặt ra để chia sẻ). Không tải về, không lưu ảnh.
// Trang hiện ảnh nhỏ, ghi nguồn và dẫn link về bài gốc.
import * as cheerio from "cheerio";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { DATA_DIR } from "./store.ts";
import type { NewsItem } from "../lib/types.ts";

const IMAGES_FILE = join(DATA_DIR, "images.json");
const USER_AGENT = "news-bot/0.1 (+https://github.com/nguyenduyhanh/news)";

// id tin -> địa chỉ ảnh; "" nghĩa là đã thử mà không có ảnh.
export type ImageMap = Record<string, string>;

export async function loadImages(): Promise<ImageMap> {
  try {
    return JSON.parse(await readFile(IMAGES_FILE, "utf8"));
  } catch (err: any) {
    if (err?.code === "ENOENT") return {};
    throw err;
  }
}

// id tin -> số ký tự trích tối đa trang gốc cho phép: -1 không giới hạn, 0 không cho trích (nosnippet).
export type SnippetMap = Record<string, number>;
const SNIPPETS_FILE = join(DATA_DIR, "snippets.json");

export async function loadSnippets(): Promise<SnippetMap> {
  try {
    return JSON.parse(await readFile(SNIPPETS_FILE, "utf8"));
  } catch (err: any) {
    if (err?.code === "ENOENT") return {};
    throw err;
  }
}

export async function saveSnippets(map: SnippetMap, keepIds: Set<string>): Promise<void> {
  const out: SnippetMap = {};
  for (const id of Object.keys(map).sort()) if (keepIds.has(id)) out[id] = map[id];
  await writeFile(SNIPPETS_FILE, JSON.stringify(out, null, 2) + "\n", "utf8");
}

// Đọc giới hạn trích đoạn trong thẻ robots, như Google tôn trọng: nosnippet, max-snippet:N.
export function snippetLimit(robots: string | null | undefined): number {
  if (!robots) return -1;
  if (/(^|[\s,])nosnippet/i.test(robots)) return 0;
  const m = robots.match(/max-snippet\s*:\s*(-?\d+)/i);
  return m ? Math.max(-1, Number(m[1])) : -1;
}

export async function saveImages(map: ImageMap, keepIds: Set<string>): Promise<void> {
  // Bỏ mục của tin đã không còn trong dữ liệu để file không phình.
  const out: ImageMap = {};
  for (const id of Object.keys(map).sort()) if (keepIds.has(id)) out[id] = map[id];
  await writeFile(IMAGES_FILE, JSON.stringify(out, null, 2) + "\n", "utf8");
}

// Chỉ nhận ảnh https (trang chạy https), bỏ ảnh dạng data:, svg, ảnh theo dõi 1x1, logo/icon.
export function safeImageUrl(raw: string | undefined | null, base?: string): string | null {
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw.trim(), base);
  } catch {
    return null;
  }
  if (u.protocol === "http:") u.protocol = "https:";
  if (u.protocol !== "https:") return null;
  const s = u.toString();
  if (s.length > 1000) return null;
  if (/\.svg(\?|$)/i.test(u.pathname)) return null;
  if (/(^|[/_.-])(pixel|spacer|blank|1x1|logo|favicon|icons?|avatar|gravatar)([/_.-]|$)/i.test(u.pathname)) return null;
  return s;
}

// Ảnh trong một mục RSS: media:content, media:thumbnail, enclosure, rồi <img> đầu tiên trong nội dung.
export function rssImage(it: any, base?: string): string | null {
  const media = [it.mediaContent, it.mediaThumbnail].flat().filter(Boolean);
  for (const m of media) {
    const attrs = m?.$ ?? m;
    const type = String(attrs?.type ?? attrs?.medium ?? "image");
    if (/image/i.test(type)) {
      const ok = safeImageUrl(attrs?.url, base);
      if (ok) return ok;
    }
  }
  if (it.enclosure?.url && /^image\//i.test(it.enclosure.type ?? "image/")) {
    const ok = safeImageUrl(it.enclosure.url, base);
    if (ok) return ok;
  }
  for (const html of [it.contentEncoded, it.content, it.description, it.summary]) {
    if (typeof html !== "string" || !html.includes("<img")) continue;
    const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    const ok = safeImageUrl(m?.[1], base);
    if (ok) return ok;
  }
  return null;
}

// Trang gốc có thể cấm hiện ảnh xem trước (cách Google News và các trang gom tin tôn trọng):
// thẻ robots/googlebot có "max-image-preview:none" hoặc "noimageindex".
const NO_IMAGE = /max-image-preview\s*:\s*none|noimageindex/i;

export function imagesForbidden(robots: string | null | undefined): boolean {
  return !!robots && NO_IMAGE.test(robots);
}

function robotsOf($: cheerio.CheerioAPI): string {
  return $('meta[name="robots"], meta[name="googlebot"]').map((_, el) => $(el).attr("content") ?? "").get().join(",");
}

// Giới hạn trích đoạn đọc từ <head> của trang.
export function metaSnippetLimit(html: string): number {
  return snippetLimit(robotsOf(cheerio.load(html)));
}

// Đọc thẻ ảnh chia sẻ trong phần <head> của trang. Trả về null nếu trang cấm hiện ảnh.
export function metaImage(html: string, base: string): string | null {
  const $ = cheerio.load(html);
  const robots = robotsOf($);
  if (imagesForbidden(robots)) return null;
  const pick = (sel: string) => $(sel).first().attr("content");
  return (
    safeImageUrl(pick('meta[property="og:image:secure_url"]'), base) ??
    safeImageUrl(pick('meta[property="og:image"]'), base) ??
    safeImageUrl(pick('meta[name="og:image"]'), base) ??
    safeImageUrl(pick('meta[name="twitter:image"]'), base) ??
    safeImageUrl(pick('meta[name="twitter:image:src"]'), base)
  );
}

async function fetchHead(url: string): Promise<{ html: string; robotsHeader: string } | null> {
  try {
    const res = await fetch(url, {
      headers: { "user-agent": USER_AGENT, accept: "text/html" },
      signal: AbortSignal.timeout(8_000),
      redirect: "follow",
    });
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html") || !res.body) return null;
    const robotsHeader = res.headers.get("x-robots-tag") ?? "";
    // Chỉ đọc đầu trang (thẻ meta nằm trong <head>), tối đa 300 KB.
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (size < 300_000) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
      if (new TextDecoder().decode(value).includes("</head>")) break;
    }
    reader.cancel().catch(() => {});
    return { html: new TextDecoder().decode(Buffer.concat(chunks)), robotsHeader };
  } catch {
    return null;
  }
}

// Mỗi tin mới: đọc phần đầu trang gốc một lần để biết trang cho trích bao nhiêu chữ và có
// cho hiện ảnh xem trước không. Mới nhất trước, tối đa `limit` tin mỗi lần chạy.
export async function enrichImages(
  items: NewsItem[], map: ImageMap, snippets: SnippetMap, limit: number, noImageSources: Set<string>, maxAgeDays = 14,
): Promise<number> {
  const minDate = new Date(Date.now() - maxAgeDays * 86_400_000).toISOString();
  const todo = items
    .filter((i) => !(i.id in snippets) && !noImageSources.has(i.source) && i.publishedAt >= minDate)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, limit);
  let found = 0;
  for (let i = 0; i < todo.length; i += 6) {
    await Promise.all(
      todo.slice(i, i + 6).map(async (item) => {
        const page = await fetchHead(item.url);
        if (!page) {
          snippets[item.id] = -1;
          if (!(item.id in map)) map[item.id] = "";
          return;
        }
        const headerLimit = snippetLimit(page.robotsHeader);
        const metaLimit = metaSnippetLimit(page.html);
        const limits = [headerLimit, metaLimit].filter((n) => n >= 0);
        snippets[item.id] = limits.length ? Math.min(...limits) : -1;
        if (imagesForbidden(page.robotsHeader) || /max-image-preview\s*:\s*none|noimageindex/i.test(page.html.match(/<meta[^>]+name=["'](?:robots|googlebot)["'][^>]*>/gi)?.join(" ") ?? "")) {
          map[item.id] = ""; // trang không cho hiện ảnh: bỏ cả ảnh từ RSS
          return;
        }
        if (!map[item.id]) {
          const img = metaImage(page.html, item.url);
          map[item.id] = img ?? "";
          if (img) found++;
        }
      }),
    );
  }
  for (const i of items) if (noImageSources.has(i.source)) map[i.id] = "";
  console.log(`Trang gốc: đọc ${todo.length} tin, thêm ${found} ảnh.`);
  return found;
}
