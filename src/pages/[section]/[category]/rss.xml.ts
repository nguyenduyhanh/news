import type { APIRoute } from "astro";
import { sections } from "../../../../config/taxonomy.ts";
import { itemsInCategory } from "../../../lib/data.ts";
import { feed } from "../../../lib/feed.ts";

export function getStaticPaths() {
  return Object.entries(sections).flatMap(([section, s]) =>
    Object.keys(s.categories).map((category) => ({ params: { section, category } })),
  );
}

export const GET: APIRoute = ({ params, site }) => {
  const c = sections[params.section!].categories[params.category!];
  return feed(site, `News · ${c.name}`, c.description, itemsInCategory(params.section!, params.category!));
};
