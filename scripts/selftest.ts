// Kiểm tra nhanh phần đọc RSS, chuẩn hóa, gắn nhãn và bỏ trùng mà không cần mạng.
// Chạy: npm test
import assert from "node:assert/strict";
import { parseRss, parseHtml } from "./sources-fetch.ts";
import { urlKey, makeExcerpt, normalizeTitle } from "./normalize.ts";
import { classify } from "./tag.ts";
import { jaccard } from "./dedupe.ts";
import { hasKeyword } from "../lib/match.ts";
import type { SourceDef } from "../config/sources.ts";
import { safeImageUrl, metaImage, snippetLimit } from "./images.ts";

const generic: SourceDef = {
  id: "test", name: "Test", type: "rss", url: "https://example.com/feed", enabled: true,
  tier: "press", lang: "en", section: "cong-nghe", requireKeyword: true,
};

// RSS 2.0
const rss = `<?xml version="1.0"?><rss version="2.0"><channel><title>T</title>
<item><title>Sample title one</title><link>https://example.com/a?utm_source=x</link>
<pubDate>Mon, 21 Dec 2026 14:00:00 GMT</pubDate><description>&lt;p&gt;Hello &amp;amp; world&lt;/p&gt;</description></item>
</channel></rss>`;
const r = await parseRss(rss);
assert.equal(r.length, 1);
assert.equal(r[0].title, "Sample title one");
assert.ok(r[0].publishedAt);

// Atom
const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>T</title>
<entry><title>Atom entry</title><link href="https://example.com/b"/><updated>2026-12-22T10:00:00Z</updated>
<summary>Short summary</summary></entry></feed>`;
const a = await parseRss(atom);
assert.equal(a[0].url, "https://example.com/b");

// HTML
const html = `<div><article><time>Dec 5, 2026</time><a href="/news/x"><h3>Title X</h3><p>Body</p></a></article>
<a href="/news/category">Category</a></div>`;
const h = parseHtml(html, { ...generic, type: "html", url: "https://example.com/news",
  selector: { item: "a[href^='/news/']", title: "h3", excerpt: "p", date: "time" } });
assert.equal(h.length, 1);
assert.equal(h[0].url, "https://example.com/news/x");
assert.equal(h[0].publishedAt, "Dec 5, 2026");

// Chuẩn hóa
assert.equal(urlKey("http://www.example.com/a/?utm_source=x&id=1#top"), "https://example.com/a/?id=1");
assert.equal(urlKey("https://example.com/a/"), "https://example.com/a");
assert.equal(normalizeTitle("Hello, World!"), "hello world");
assert.ok(makeExcerpt("x ".repeat(300)).length <= 201);

// So khớp nguyên từ: "AI" không khớp "said"
assert.equal(hasKeyword("He said hello", "AI"), false);
assert.equal(hasKeyword("New AI model", "AI"), true);
assert.equal(hasKeyword("GPT-5 is here", "GPT-"), true);
assert.equal(hasKeyword("Ứng dụng trí tuệ nhân tạo", "trí tuệ nhân tạo"), true);

// Gắn danh mục
const c1 = classify("Apple dùng Gemini cho Siri", "", generic);
assert.equal(c1.category, "ai");
assert.ok(c1.companies.includes("google") && c1.companies.includes("apple"));
const c2 = classify("Rust 2.0 compiler released", "The Rust team ships a new compiler", generic);
assert.equal(c2.category, "lap-trinh");
const c3 = classify("Đội tuyển bóng đá thắng lớn", "Trận đấu tối qua", generic);
assert.equal(c3.relevant, false);

// Bỏ trùng sự kiện
assert.ok(jaccard("OpenAI launches GPT-6 model", "OpenAI launches GPT-6 model today") >= 0.6);
assert.ok(jaccard("OpenAI launches GPT-6", "Rust compiler update") < 0.2);

// Ảnh: RSS media, og:image, lọc địa chỉ xấu
const mrss = `<?xml version="1.0"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>T</title>
<item><title>With image</title><link>https://example.com/i</link><media:content url="https://cdn.example.com/a.jpg" medium="image"/></item>
<item><title>Img in desc</title><link>https://example.com/j</link><description>&lt;img src="//cdn.example.com/b.jpg"&gt; text</description></item>
</channel></rss>`;
const mi = await parseRss(mrss);
assert.equal(mi[0].image, "https://cdn.example.com/a.jpg");
assert.equal(mi[1].image, "https://cdn.example.com/b.jpg");
assert.equal(metaImage(`<head><meta property="og:image" content="/og.png"></head>`, "https://site.com/post"), "https://site.com/og.png");
assert.equal(safeImageUrl("data:image/png;base64,xx"), null);
assert.equal(metaImage(`<head><meta name="robots" content="index, max-image-preview:none"><meta property="og:image" content="/og.png"></head>`, "https://site.com/p"), null);
assert.equal(safeImageUrl("https://x.com/silicon-valley.jpg"), "https://x.com/silicon-valley.jpg");
assert.equal(safeImageUrl("https://x.com/logo.svg"), null);
assert.equal(safeImageUrl("http://x.com/p.jpg"), "https://x.com/p.jpg");

assert.equal(snippetLimit("index, nosnippet"), 0);
assert.equal(snippetLimit("max-snippet:50, max-image-preview:large"), 50);
assert.equal(snippetLimit("index, follow"), -1);

console.log("Tất cả kiểm tra đều qua.");
