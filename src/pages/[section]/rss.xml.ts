import type { APIRoute } from "astro";
import { sections } from "../../../config/taxonomy.ts";
import { itemsInSection } from "../../lib/data.ts";
import { feed } from "../../lib/feed.ts";

export function getStaticPaths() {
  return Object.keys(sections).map((section) => ({ params: { section } }));
}

export const GET: APIRoute = ({ params, site }) => {
  const s = sections[params.section!];
  return feed(site, `News · ${s.name}`, s.description, itemsInSection(params.section!));
};
