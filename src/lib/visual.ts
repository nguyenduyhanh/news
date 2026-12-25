// Ảnh bìa tự tạo cho mỗi tin, dùng khi nguồn không công bố ảnh hoặc không cho hiện ảnh.
// Màu theo công ty, nếu không có thì theo mục con.
import type { NewsItem } from "../../lib/types.ts";
import { companies } from "../../config/tags.ts";
import { sections } from "../../config/taxonomy.ts";

interface Cover {
  gradient: string;
  text: string; // màu chữ trên ảnh bìa
  label: string;
}

const companyStyle: Record<string, { gradient: string; text: string }> = {
  anthropic: { gradient: "from-[#e8c4a8] via-[#d97757] to-[#a8502f]", text: "text-white" },
  openai: { gradient: "from-emerald-500 via-teal-700 to-slate-900", text: "text-white" },
  google: { gradient: "from-sky-400 via-blue-600 to-indigo-800", text: "text-white" },
  xai: { gradient: "from-zinc-500 via-zinc-800 to-black", text: "text-white" },
  meta: { gradient: "from-cyan-400 via-blue-600 to-blue-900", text: "text-white" },
  microsoft: { gradient: "from-cyan-400 via-sky-600 to-blue-800", text: "text-white" },
  nvidia: { gradient: "from-lime-400 via-green-600 to-green-900", text: "text-white" },
  mistral: { gradient: "from-amber-300 via-orange-500 to-red-600", text: "text-white" },
  apple: { gradient: "from-slate-300 via-slate-500 to-slate-800", text: "text-white" },
};

const categoryStyle: Record<string, { gradient: string; text: string }> = {
  ai: { gradient: "from-violet-400 via-fuchsia-600 to-purple-900", text: "text-white" },
  "lap-trinh": { gradient: "from-slate-600 via-slate-800 to-slate-950", text: "text-emerald-300" },
};

const fallback = { gradient: "from-sky-500 via-cyan-700 to-slate-900", text: "text-white" };

export function coverFor(item: NewsItem): Cover {
  const company = item.companies[0];
  if (company && companyStyle[company]) {
    return { ...companyStyle[company], label: companies[company]?.name ?? company };
  }
  if (item.category && categoryStyle[item.category]) {
    const name = sections[item.section]?.categories[item.category]?.name ?? item.category;
    return { ...categoryStyle[item.category], label: name };
  }
  return { ...fallback, label: sections[item.section]?.name ?? "Tin" };
}

export function categoryAccent(category: string | null): string {
  if (category === "ai") return "text-violet-700 dark:text-violet-300";
  if (category === "lap-trinh") return "text-emerald-700 dark:text-emerald-300";
  return "text-sky-700 dark:text-sky-300";
}

// Ghi nguồn ảnh: tên miền của bài gốc (ảnh thuộc về trang đó, kể cả tin dẫn qua Hacker News).
export function imageCredit(item: NewsItem): string {
  try {
    return new URL(item.url).hostname.replace(/^www\./, "");
  } catch {
    return item.sourceName;
  }
}
