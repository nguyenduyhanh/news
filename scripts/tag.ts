// Gắn lĩnh vực, mục con, công ty và chủ đề bằng quy tắc từ khóa (không tốn token).
import { sections, CATEGORY_MIN_SCORE } from "../config/taxonomy.ts";
import { companies, topics } from "../config/tags.ts";
import type { SourceDef } from "../config/sources.ts";
import { hasKeyword, matchesAny } from "../lib/match.ts";

export interface Classified {
  category: string | null;
  extraCategories: string[];
  companies: string[];
  topics: string[];
  relevant: boolean;
}

function score(title: string, excerpt: string, keywords: string[]): number {
  let s = 0;
  for (const k of keywords) {
    if (hasKeyword(title, k)) s += 3;
    if (hasKeyword(excerpt, k)) s += 1;
  }
  return s;
}

export function classify(title: string, excerpt: string, source: SourceDef): Classified {
  const text = `${title} ${excerpt}`;
  const section = sections[source.section];
  const categoryDefs = section ? section.categories : {};

  // Chấm điểm từng mục con.
  const scores = Object.entries(categoryDefs)
    .map(([id, def]) => ({ id, score: score(title, excerpt, def.keywords) }))
    .sort((a, b) => b.score - a.score);

  let category: string | null = null;
  if (source.defaultCategory && categoryDefs[source.defaultCategory]) {
    // Nguồn chỉ đăng một loại tin: gán luôn.
    category = source.defaultCategory;
  } else if (scores[0] && scores[0].score >= CATEGORY_MIN_SCORE) {
    category = scores[0].id;
  }
  const extraCategories = scores
    .filter((s) => s.id !== category && s.score >= CATEGORY_MIN_SCORE)
    .map((s) => s.id);

  const companyTags = Object.entries(companies)
    .filter(([, def]) => matchesAny(text, def.keywords))
    .map(([id]) => id);
  if (source.company && !companyTags.includes(source.company)) companyTags.unshift(source.company);

  const topicTags = Object.entries(topics)
    .filter(([, def]) => matchesAny(text, def.keywords))
    .map(([id]) => id);

  // Báo tổng hợp: chỉ giữ tin có ít nhất một từ khóa công ty, chủ đề hoặc mục con.
  const anyCategoryKeyword = scores.some((s) => s.score > 0);
  const relevant =
    !source.requireKeyword || anyCategoryKeyword || companyTags.length > 0 || topicTags.length > 0;

  return { category, extraCategories, companies: companyTags, topics: topicTags, relevant };
}
