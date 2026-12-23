// Danh mục hai tầng: lĩnh vực (section) -> mục con (category).
// Muốn mở lĩnh vực mới (ví dụ Tài chính): thêm một khối vào `sections`,
// thêm nguồn có `section` tương ứng trong sources.ts, rồi build lại.
// Các trang /<lĩnh-vực> và /<lĩnh-vực>/<mục-con> tự sinh ra.

export interface CategoryDef {
  name: string;
  description: string;
  // Từ khóa so khớp theo nguyên từ, không phân biệt hoa thường.
  // Trong tiêu đề được 3 điểm, trong trích đoạn được 1 điểm.
  keywords: string[];
}

export interface SectionDef {
  name: string;
  description: string;
  // Ghi chú hiện dưới tiêu đề trang (ví dụ cảnh báo cho tin tài chính).
  notice?: string;
  categories: Record<string, CategoryDef>;
}

// Dưới ngưỡng này, tin chỉ nằm ở trang lĩnh vực, không vào mục con nào.
export const CATEGORY_MIN_SCORE = 3;

export const sections: Record<string, SectionDef> = {
  "cong-nghe": {
    name: "Công nghệ",
    description: "Tin công nghệ trong nước và quốc tế, gồm cả AI và Lập trình.",
    categories: {
      ai: {
        name: "AI",
        description: "Model mới, công cụ AI, nghiên cứu AI.",
        keywords: [
          "AI", "A.I.", "LLM", "LLMs", "GPT", "ChatGPT", "OpenAI", "Claude", "Anthropic",
          "Gemini", "DeepMind", "Grok", "xAI", "Llama", "Mistral", "Copilot", "chatbot",
          "machine learning", "deep learning", "neural network", "generative",
          "model AI", "mô hình AI", "trí tuệ nhân tạo", "học máy", "agent", "agents",
          "Hugging Face", "Sora", "Codex", "transformer",
        ],
      },
      "lap-trinh": {
        name: "Lập trình",
        description: "Framework, ngôn ngữ, công cụ cho dev, mã nguồn mở.",
        keywords: [
          "JavaScript", "TypeScript", "Python", "Rust", "Golang", "Java", "Kotlin",
          "Swift", "C++", "WebAssembly", "Node.js", "Deno", "Bun", "React", "Vue",
          "Svelte", "Astro", "Next.js", "framework", "compiler", "open source",
          "open-source", "GitHub", "GitLab", "API", "SDK", "CLI", "Linux", "kernel",
          "database", "Postgres", "SQLite", "Docker", "Kubernetes", "programming",
          "developer", "developers", "lập trình", "lập trình viên", "mã nguồn mở",
        ],
      },
    },
  },
  // Ví dụ thêm lĩnh vực Tài chính sau này:
  // "tai-chinh": {
  //   name: "Tài chính",
  //   description: "Tin tài chính tổng hợp.",
  //   notice: "Tin tổng hợp, không phải lời khuyên đầu tư.",
  //   categories: {
  //     "chung-khoan": { name: "Chứng khoán", description: "...", keywords: ["cổ phiếu", "VN-Index"] },
  //     "tien-so": { name: "Tiền số", description: "...", keywords: ["Bitcoin", "crypto"] },
  //   },
  // },
};

export function sectionIds(): string[] {
  return Object.keys(sections);
}
