// Bỏ trùng 3 lớp: cùng link, cùng tiêu đề, cùng sự kiện.
import type { NewsItem } from "../lib/types.ts";
import { normalizeTitle } from "./normalize.ts";

const STOPWORDS = new Set([
  "the", "a", "an", "of", "to", "in", "on", "for", "and", "with", "is", "are", "its", "at", "by",
  "from", "new", "how", "what", "why", "và", "của", "cho", "với", "là", "các", "những", "một",
  "được", "trong", "có", "này", "khi", "để",
]);

function words(title: string): Set<string> {
  return new Set(
    normalizeTitle(title)
      .split(" ")
      .filter((w) => w.length > 1 && !STOPWORDS.has(w)),
  );
}

export function jaccard(a: string, b: string): number {
  const A = words(a);
  const B = words(b);
  if (A.size === 0 || B.size === 0) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  return inter / (A.size + B.size - inter);
}

const CLUSTER_WINDOW_MS = 48 * 60 * 60 * 1000;
const CLUSTER_MIN_SIMILARITY = 0.6;

// Lớp 3: gán clusterId của tin cũ cho tin mới nếu cùng sự kiện
// (trong 48 giờ, chung ít nhất một công ty, tiêu đề giống trên 60%).
export function assignCluster(item: NewsItem, pool: NewsItem[]): string {
  const t = new Date(item.publishedAt).getTime();
  for (const other of pool) {
    if (other.id === item.id) continue;
    if (Math.abs(new Date(other.publishedAt).getTime() - t) > CLUSTER_WINDOW_MS) continue;
    if (!item.companies.some((c) => other.companies.includes(c))) continue;
    if (jaccard(item.title, other.title) >= CLUSTER_MIN_SIMILARITY) return other.clusterId;
  }
  return item.id;
}

export function titleKey(title: string): string {
  return normalizeTitle(title);
}
