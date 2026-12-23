// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Đổi thành địa chỉ thật sau khi nối Cloudflare Pages, ví dụ https://news-abc.pages.dev
  site: process.env.SITE_URL ?? "https://news.pages.dev",
  trailingSlash: "ignore",
  vite: {
    plugins: [tailwindcss()],
  },
});
