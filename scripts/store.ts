// Đọc và ghi dữ liệu JSON trong thư mục data/.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { NewsItem, SourceStatus } from "../lib/types.ts";

export const DATA_DIR = join(import.meta.dirname, "..", "data");
export const ITEMS_DIR = join(DATA_DIR, "items");
const SEEN_FILE = join(DATA_DIR, "seen.json");
const STATUS_FILE = join(DATA_DIR, "source-status.json");

// Giữ tối đa chừng này link trong seen.json để file không phình mãi.
const SEEN_LIMIT = 20_000;

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch (err: any) {
    if (err?.code === "ENOENT") return fallback;
    throw err;
  }
}

async function writeJson(file: string, value: unknown): Promise<void> {
  await writeFile(file, JSON.stringify(value, null, 2) + "\n", "utf8");
}

export interface Seen {
  urls: string[];
  titles: string[];
}

export async function loadSeen(): Promise<Seen> {
  return readJson<Seen>(SEEN_FILE, { urls: [], titles: [] });
}

export async function saveSeen(seen: Seen): Promise<void> {
  await writeJson(SEEN_FILE, {
    urls: seen.urls.slice(-SEEN_LIMIT),
    titles: seen.titles.slice(-SEEN_LIMIT),
  });
}

export async function loadStatus(): Promise<Record<string, SourceStatus>> {
  return readJson(STATUS_FILE, {});
}

export async function saveStatus(status: Record<string, SourceStatus>): Promise<void> {
  await writeJson(STATUS_FILE, status);
}

export function monthOf(iso: string): string {
  return iso.slice(0, 7); // YYYY-MM
}

export async function loadMonth(month: string): Promise<NewsItem[]> {
  return readJson<NewsItem[]>(join(ITEMS_DIR, `${month}.json`), []);
}

export async function saveMonth(month: string, items: NewsItem[]): Promise<void> {
  await mkdir(ITEMS_DIR, { recursive: true });
  items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  await writeJson(join(ITEMS_DIR, `${month}.json`), items);
}

export async function listMonths(): Promise<string[]> {
  try {
    return (await readdir(ITEMS_DIR))
      .filter((f) => /^\d{4}-\d{2}\.json$/.test(f))
      .map((f) => f.slice(0, 7))
      .sort();
  } catch {
    return [];
  }
}
