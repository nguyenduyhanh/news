// Nhãn phụ: công ty và chủ đề, gắn bằng từ khóa (không tốn token).
// Từ khóa có lúc gắn sai, sửa dần ở file này.

export interface TagDef {
  name: string;
  keywords: string[];
}

export const companies: Record<string, TagDef> = {
  anthropic: { name: "Anthropic", keywords: ["Anthropic", "Claude"] },
  openai: { name: "OpenAI", keywords: ["OpenAI", "ChatGPT", "GPT-", "Sora", "Codex"] },
  google: { name: "Google", keywords: ["Google", "Gemini", "DeepMind"] },
  xai: { name: "xAI", keywords: ["xAI", "Grok"] },
  meta: { name: "Meta", keywords: ["Meta AI", "Llama", "Meta"] },
  microsoft: { name: "Microsoft", keywords: ["Microsoft", "Copilot", "Azure"] },
  nvidia: { name: "Nvidia", keywords: ["Nvidia", "Blackwell", "CUDA"] },
  mistral: { name: "Mistral", keywords: ["Mistral"] },
  apple: { name: "Apple", keywords: ["Apple", "iPhone", "Siri", "macOS", "iOS"] },
};

export const topics: Record<string, TagDef> = {
  "model-moi": {
    name: "Model mới",
    keywords: ["introducing", "launch", "launches", "release", "releases", "ra mắt", "phiên bản mới", "new model"],
  },
  "san-pham": {
    name: "Sản phẩm",
    keywords: ["app", "feature", "features", "tính năng", "cập nhật", "update", "rollout"],
  },
  "nghien-cuu": {
    name: "Nghiên cứu",
    keywords: ["research", "paper", "benchmark", "study", "nghiên cứu"],
  },
  "cong-cu-dev": {
    name: "Công cụ cho dev",
    keywords: ["API", "SDK", "open source", "open-source", "mã nguồn mở", "developer", "developers"],
  },
  "chinh-sach": {
    name: "Chính sách và an toàn",
    keywords: ["policy", "safety", "law", "regulation", "luật", "security", "an toàn", "bảo mật"],
  },
};
