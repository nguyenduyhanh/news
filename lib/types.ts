// Dạng dữ liệu một tin, dùng chung cho script lấy tin và giao diện.
export interface NewsItem {
  id: string;
  title: string;
  url: string;
  source: string; // id nguồn trong config/sources.ts
  sourceName: string;
  sourceTier: "official" | "press" | "community";
  attribution?: string;
  publishedAt: string; // ISO 8601, giờ UTC
  fetchedAt: string;
  excerpt: string;
  lang: "en" | "vi";
  section: string; // lĩnh vực, ví dụ "cong-nghe"
  category: string | null; // mục con chính, ví dụ "ai"; null nếu chỉ thuộc lĩnh vực
  extraCategories: string[]; // mục con phụ (nhãn phụ)
  companies: string[];
  topics: string[];
  clusterId: string; // các tin cùng sự kiện có chung clusterId
  image?: string; // địa chỉ ảnh do nguồn công bố (gắn lúc build từ data/images.json), không lưu ảnh
}

export interface SourceStatus {
  lastRun: string;
  lastOk: string | null;
  lastCount: number;
  emptyStreak: number;
  lastError: string | null;
}
