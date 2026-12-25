// Danh sách nguồn tin. Mỗi nguồn có công tắc `enabled` để bật tắt.
// Trước khi thêm nguồn: mở thử địa chỉ RSS, đọc robots.txt và điều khoản sử dụng.

export type SourceType = "rss" | "html" | "hn-api";
export type SourceTier = "official" | "press" | "community";

export interface HtmlSelector {
  // Phần tử link tới bài viết, ví dụ a[href^='/news/'].
  item: string;
  // Tiêu đề, tìm bên trong link.
  title: string;
  // Trích đoạn (tùy chọn), tìm bên trong link.
  excerpt?: string;
  // Ngày đăng, tìm trong khối cha gần nhất của link.
  date?: string;
}

export interface SourceDef {
  id: string;
  name: string;
  type: SourceType;
  url: string;
  enabled: boolean;
  tier: SourceTier;
  lang: "en" | "vi";
  // Lĩnh vực trong taxonomy.ts.
  section: string;
  // Mục con mặc định khi nguồn chỉ đăng một loại tin.
  defaultCategory?: string;
  // Công ty mặc định (trang tin chính thức của công ty).
  company?: string;
  // true: chỉ giữ tin có ít nhất một từ khóa (dùng cho báo tổng hợp).
  requireKeyword?: boolean;
  // Dòng ghi nguồn bắt buộc khi dùng lại, ví dụ "Theo Genk.vn".
  attribution?: string;
  selector?: HtmlSelector;
  // Chỉ cho hn-api: điểm tối thiểu.
  minScore?: number;
  // Hiện ảnh xem trước của nguồn không. Mặc định: có, trừ báo Việt Nam (xem showsImages).
  images?: boolean;
  // Hiện trích đoạn không. Mặc định: có, trừ báo Việt Nam (xem showsExcerpt).
  excerpt?: boolean;
  note?: string;
}

export const sources: SourceDef[] = [
  // Nhóm 1: trang chính thức của công ty
  {
    id: "openai-news",
    name: "OpenAI News",
    type: "rss",
    url: "https://openai.com/news/rss.xml",
    enabled: true,
    tier: "official",
    lang: "en",
    section: "cong-nghe",
    defaultCategory: "ai",
    company: "openai",
  },
  {
    id: "google-deepmind",
    name: "Google DeepMind",
    type: "rss",
    url: "https://deepmind.google/blog/feed",
    enabled: true,
    tier: "official",
    lang: "en",
    section: "cong-nghe",
    defaultCategory: "ai",
    company: "google",
  },
  {
    id: "anthropic-news",
    name: "Anthropic News",
    type: "html",
    url: "https://www.anthropic.com/news",
    enabled: true,
    tier: "official",
    lang: "en",
    section: "cong-nghe",
    defaultCategory: "ai",
    company: "anthropic",
    selector: { item: "a[href^='/news/']", title: "h1, h2, h3, h4", excerpt: "p", date: "time" },
    note: "Không có RSS, đọc trang danh sách bằng cheerio (robots.txt cho phép).",
  },
  {
    id: "huggingface-blog",
    name: "Hugging Face Blog",
    type: "rss",
    url: "https://huggingface.co/blog/feed.xml",
    enabled: true,
    tier: "official",
    lang: "en",
    section: "cong-nghe",
    defaultCategory: "ai",
  },
  {
    id: "mistral-news",
    name: "Mistral AI",
    type: "rss",
    url: "https://mistral.ai/news/rss",
    enabled: false,
    tier: "official",
    lang: "en",
    section: "cong-nghe",
    defaultCategory: "ai",
    company: "mistral",
    note: "Chưa kiểm tra được địa chỉ RSS, bật sau khi thử.",
  },

  // Nhóm 2: báo công nghệ
  {
    id: "techcrunch-ai",
    name: "TechCrunch AI",
    type: "rss",
    url: "https://techcrunch.com/category/artificial-intelligence/feed/",
    enabled: true,
    tier: "press",
    lang: "en",
    section: "cong-nghe",
    defaultCategory: "ai",
  },
  {
    id: "the-verge-ai",
    name: "The Verge AI",
    type: "rss",
    url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
    enabled: false,
    tier: "press",
    lang: "en",
    section: "cong-nghe",
    defaultCategory: "ai",
    note: "Chưa kiểm tra được, bật sau khi thử.",
  },
  {
    id: "ars-technica",
    name: "Ars Technica",
    type: "rss",
    url: "https://feeds.arstechnica.com/arstechnica/index",
    enabled: true,
    tier: "press",
    lang: "en",
    section: "cong-nghe",
    requireKeyword: true,
  },
  {
    id: "vnexpress-khcn",
    name: "VnExpress Khoa học công nghệ",
    type: "rss",
    url: "https://vnexpress.net/rss/khoa-hoc-cong-nghe.rss",
    // Tắt từ 23/12/2026: GitHub Actions nhận lỗi 404, dù trang vnexpress.net/rss vẫn liệt kê địa chỉ này.
    // Thử chạy trên máy (npm run fetch) rồi bật lại nếu chạy được.
    enabled: false,
    tier: "press",
    lang: "vi",
    section: "cong-nghe",
    requireKeyword: true,
    note: "Điều khoản RSS: miễn phí cho cá nhân và phi lợi nhuận. Tắt nếu web có quảng cáo hay affiliate.",
  },
  {
    id: "genk-ai",
    name: "Genk AI",
    type: "rss",
    url: "https://genk.vn/rss/ai.rss",
    enabled: true,
    tier: "press",
    lang: "vi",
    section: "cong-nghe",
    defaultCategory: "ai",
    attribution: "Theo Genk.vn",
  },
  {
    id: "genk-cong-nghe",
    name: "Genk Công nghệ",
    type: "rss",
    url: "https://genk.vn/rss/cong-nghe.rss",
    // Tắt từ 23/12/2026: GitHub Actions nhận lỗi 404 (Genk AI cùng trang vẫn chạy tốt).
    // Thử lại địa chỉ này hoặc chọn mục khác ở genk.vn/rss.chn, ví dụ Tin ICT.
    enabled: false,
    tier: "press",
    lang: "vi",
    section: "cong-nghe",
    attribution: "Theo Genk.vn",
  },

  // Nhóm 3: cộng đồng
  {
    id: "hacker-news",
    name: "Hacker News",
    type: "hn-api",
    url: "https://hacker-news.firebaseio.com/v0",
    enabled: true,
    tier: "community",
    lang: "en",
    section: "cong-nghe",
    minScore: 150,
    requireKeyword: true,
  },
];

// Báo Việt Nam (tiếng Việt, loại "press"): mặc định chỉ hiện tiêu đề và link, không trích đoạn,
// không ảnh, vì Nghị định 174/2026/NĐ-CP phạt việc đăng lại tác phẩm báo chí khi chưa được đồng ý,
// còn chia sẻ link đơn thuần thì không. Chỉ đặt excerpt/images: true khi đã có thỏa thuận với tòa soạn.
function isVietnamesePress(s: SourceDef): boolean {
  return s.lang === "vi" && s.tier === "press";
}

export function showsExcerpt(s: SourceDef): boolean {
  return s.excerpt ?? !isVietnamesePress(s);
}

export function showsImages(s: SourceDef): boolean {
  return s.images ?? !isVietnamesePress(s);
}
