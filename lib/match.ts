// So khớp từ khóa theo nguyên từ, không phân biệt hoa thường,
// để "AI" không khớp nhầm vào "said".
const cache = new Map<string, RegExp>();

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const WORD = /[\p{L}\p{N}]/u;

export function keywordRegex(keyword: string): RegExp {
  let re = cache.get(keyword);
  if (re) return re;
  const startsWord = WORD.test(keyword[0] ?? "");
  const endsWord = WORD.test(keyword[keyword.length - 1] ?? "");
  const before = startsWord ? "(?<![\\p{L}\\p{N}])" : "";
  const after = endsWord ? "(?![\\p{L}\\p{N}])" : "";
  re = new RegExp(before + escape(keyword) + after, "iu");
  cache.set(keyword, re);
  return re;
}

export function hasKeyword(text: string, keyword: string): boolean {
  return keywordRegex(keyword).test(text);
}

export function matchesAny(text: string, keywords: string[]): boolean {
  return keywords.some((k) => hasKeyword(text, k));
}
