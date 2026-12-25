// Lấy tin từ mọi nguồn đang bật, chuẩn hóa, bỏ trùng, gắn nhãn rồi lưu JSON.
// Chạy: npm run fetch
import { sources, showsImages, type SourceDef } from "../config/sources.ts";
import { sections } from "../config/taxonomy.ts";
import type { NewsItem } from "../lib/types.ts";
import { fetchSource, type RawItem } from "./sources-fetch.ts";
import { cleanUrl, urlKey, makeExcerpt, toIsoDate, itemId } from "./normalize.ts";
import { classify } from "./tag.ts";
import { assignCluster, titleKey } from "./dedupe.ts";
import { loadImages, saveImages, enrichImages, loadSnippets, saveSnippets } from "./images.ts";
import {
  loadSeen, saveSeen, loadStatus, saveStatus, loadMonth, saveMonth, listMonths, monthOf,
} from "./store.ts";

// Nguồn không có tin mới bao nhiêu lần liền thì cảnh báo.
const EMPTY_STREAK_WARN = 3;
// Bỏ tin cũ hơn số ngày này (tránh lần chạy đầu kéo về cả kho tin cũ).
const MAX_AGE_DAYS = 30;

function toItem(raw: RawItem, source: SourceDef, now: Date): NewsItem | null {
  const url = cleanUrl(raw.url, source.url);
  const excerpt = makeExcerpt(raw.excerpt ?? "");
  const c = classify(raw.title, excerpt, source);
  if (!c.relevant) return null;
  const publishedAt = toIsoDate(raw.publishedAt, now);
  // Không lấy ngày ở tương lai (lỗi múi giờ của nguồn).
  const published = new Date(publishedAt) > now ? now.toISOString() : publishedAt;
  const id = itemId(urlKey(url));
  return {
    id,
    title: raw.title,
    url,
    source: source.id,
    sourceName: source.name,
    sourceTier: source.tier,
    ...(source.attribution ? { attribution: source.attribution } : {}),
    publishedAt: published,
    fetchedAt: now.toISOString(),
    excerpt,
    lang: source.lang,
    section: source.section,
    category: c.category,
    extraCategories: c.extraCategories,
    companies: c.companies,
    topics: c.topics,
    clusterId: id,
  };
}

async function main() {
  const now = new Date();
  const minDate = new Date(now.getTime() - MAX_AGE_DAYS * 24 * 60 * 60 * 1000);
  const seen = await loadSeen();
  const seenUrls = new Set(seen.urls);
  const seenTitles = new Set(seen.titles);
  const status = await loadStatus();

  // Tin của 2 tháng gần nhất, dùng để gộp sự kiện.
  const months = (await listMonths()).slice(-2);
  const recent: NewsItem[] = (await Promise.all(months.map(loadMonth))).flat();

  const enabled = sources.filter((s) => s.enabled);
  const fresh: NewsItem[] = [];
  const images = await loadImages();
  const snippets = await loadSnippets();
  const warnings: string[] = [];

  for (const source of enabled) {
    if (!sections[source.section]) {
      warnings.push(`${source.id}: lĩnh vực "${source.section}" không có trong taxonomy.ts`);
      continue;
    }
    const st = status[source.id] ?? { lastRun: "", lastOk: null, lastCount: 0, emptyStreak: 0, lastError: null };
    st.lastRun = now.toISOString();
    let added = 0;
    try {
      const raws = await fetchSource(source);
      if (raws.length === 0) throw new Error("Nguồn không trả về tin nào (có thể đổi địa chỉ hoặc giao diện)");
      for (const raw of raws) {
        const item = toItem(raw, source, now);
        if (!item) continue;
        if (new Date(item.publishedAt) < minDate) continue;
        const uKey = urlKey(item.url);
        const tKey = titleKey(item.title);
        if (seenUrls.has(uKey) || seenTitles.has(tKey)) continue; // lớp 1 và 2
        seenUrls.add(uKey);
        seenTitles.add(tKey);
        seen.urls.push(uKey);
        seen.titles.push(tKey);
        fresh.push(item);
        if (raw.image && showsImages(source)) images[item.id] = raw.image;
        added++;
      }
      st.lastOk = now.toISOString();
      st.lastError = null;
      console.log(`✓ ${source.id}: ${raws.length} tin trong nguồn, ${added} tin mới`);
    } catch (err: any) {
      st.lastError = String(err?.message ?? err) + (err?.cause ? ` (${err.cause.code ?? err.cause.message ?? err.cause})` : "");
      console.error(`✗ ${source.id}: ${st.lastError}`);
    }
    st.lastCount = added;
    st.emptyStreak = added === 0 ? st.emptyStreak + 1 : 0;
    if (st.emptyStreak >= EMPTY_STREAK_WARN && st.lastError) {
      warnings.push(`${source.id}: ${st.emptyStreak} lần liền không lấy được tin. Lỗi gần nhất: ${st.lastError}`);
    }
    status[source.id] = st;
  }

  // Lớp 3: gộp sự kiện. Tin chính thức xét trước để làm tin chính của nhóm.
  const tierOrder = { official: 0, press: 1, community: 2 } as const;
  fresh.sort((a, b) => tierOrder[a.sourceTier] - tierOrder[b.sourceTier]);
  const pool = [...recent];
  for (const item of fresh) {
    item.clusterId = assignCluster(item, pool);
    pool.push(item);
  }

  // Ghi theo tháng.
  const byMonth = new Map<string, NewsItem[]>();
  for (const item of fresh) {
    const m = monthOf(item.publishedAt);
    if (!byMonth.has(m)) byMonth.set(m, []);
    byMonth.get(m)!.push(item);
  }
  for (const [month, items] of byMonth) {
    const existing = await loadMonth(month);
    const ids = new Set(existing.map((i) => i.id));
    await saveMonth(month, [...existing, ...items.filter((i) => !ids.has(i.id))]);
  }

  await saveSeen(seen);
  await saveStatus(status);

  // Đọc phần đầu bài gốc: giới hạn trích đoạn, có cho hiện ảnh không, thẻ ảnh chia sẻ (tối đa 80 tin mỗi lần).
  const allRecent = [...recent, ...fresh];
  try {
    await enrichImages(allRecent, images, snippets, 80, new Set(sources.filter((s) => !showsImages(s)).map((s) => s.id)));
  } catch (err) {
    console.error("Ảnh: lỗi khi tìm ảnh", err);
  }
  const keep = new Set(allRecent.map((i) => i.id));
  await saveImages(images, keep);
  await saveSnippets(snippets, keep);

  console.log(`\nTổng cộng ${fresh.length} tin mới từ ${enabled.length} nguồn.`);
  if (warnings.length) {
    console.warn("\nCảnh báo nguồn:");
    for (const w of warnings) console.warn(`- ${w}`);
  }
  const okCount = enabled.filter((s) => status[s.id]?.lastError == null).length;
  // Chỉ báo lỗi (exit 1) khi không nguồn nào chạy được, để lịch chạy không dừng vì một nguồn hỏng.
  if (okCount === 0) {
    console.error("Không nguồn nào chạy được.");
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
