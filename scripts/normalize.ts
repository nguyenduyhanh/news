import { createHash } from "node:crypto";

const TRACKING_PARAMS = /^(utm_|fbclid$|gclid$|mc_cid$|mc_eid$|ref$|ref_src$|cmpid$)/i;

// Link để hiện cho người đọc: link tuyệt đối, bỏ tham số theo dõi và phần #.
export function cleanUrl(raw: string, base?: string): string {
  let u: URL;
  try {
    u = new URL(raw.trim(), base);
  } catch {
    return raw.trim();
  }
  u.hash = "";
  for (const key of [...u.searchParams.keys()]) {
    if (TRACKING_PARAMS.test(key)) u.searchParams.delete(key);
  }
  return u.toString();
}

// Khóa để so trùng link: như cleanUrl, thêm http thành https, bỏ www và dấu / cuối.
export function urlKey(raw: string, base?: string): string {
  let s = cleanUrl(raw, base);
  s = s.replace(/^http:/, "https:").replace(/^https:\/\/www\./, "https://");
  if (s.endsWith("/")) s = s.slice(0, -1);
  return s;
}

// Chuẩn hóa tiêu đề để so trùng: chữ thường, bỏ dấu câu, gộp khoảng trắng.
export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'", "&nbsp;": " ",
};

export function stripHtml(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&[a-z]+;|&#39;/gi, (m) => ENTITIES[m.toLowerCase()] ?? " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Cắt trích đoạn còn khoảng `max` ký tự, cắt ở ranh giới từ.
export function makeExcerpt(text: string, max = 200): string {
  const clean = stripHtml(text);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:–-]+$/, "") + "…";
}

export function toIsoDate(value: string | undefined, fallback: Date): string {
  if (value) {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return fallback.toISOString();
}

export function itemId(url: string): string {
  return createHash("sha1").update(url).digest("hex").slice(0, 12);
}
