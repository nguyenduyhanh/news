import type { APIRoute } from "astro";
import { allItems } from "../lib/data.ts";
import { feed } from "../lib/feed.ts";

export const GET: APIRoute = ({ site }) => feed(site, "News", "Tin công nghệ và AI tự cập nhật", allItems());
