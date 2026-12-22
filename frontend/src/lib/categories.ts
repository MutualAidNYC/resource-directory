import { compareNames } from './format';
import type { CategoryParam, Download, MapData } from './types';

/**
 * Adds each resource's categories to the map data, from its HSDS attributes (attribute →
 * term → taxonomy), and the category filters' values. `filters` is site.config.ts's
 * `categories`: which taxonomies have a filter. One that isn't in the data fails the site
 * build, so a taxonomy renamed in Airtable never publishes a site without its filter.
 * Tested in worker/test/categories.test.ts.
 */
export function addCategories(
    map: MapData,
    { services, taxonomies, taxonomy_terms }: Download,
    filters: readonly { taxonomy: string; param: CategoryParam }[],
): void {
    for (const { taxonomy } of filters) {
        if (!taxonomies.some((t) => t.name === taxonomy))
            throw new Error(
                `No published taxonomy is named "${taxonomy}". Fix its name in \`categories\` in frontend/src/site.config.ts, or remove it.`,
            );
    }

    const taxonomyNames = new Map(taxonomies.map((t) => [t.id, t.name]));
    const terms = new Map(taxonomy_terms.map((t) => [t.id, t]));
    const attributes = new Map(services.map((s) => [s.id, s.attributes ?? []]));
    for (const s of map.services) {
        const linked = (attributes.get(s.id) ?? []).flatMap(
            (a) => terms.get(a.taxonomy_term_id) ?? [],
        );
        s.categories = linked.map((t) => t.name);
        s.tags = filters.flatMap(({ taxonomy, param }) =>
            aToZ(
                linked
                    .filter((t) => taxonomyNames.get(t.taxonomy_id ?? '') === taxonomy)
                    .map((t) => t.name),
            ).map((name) => ({ param, name })),
        );
    }

    const valuesOf = (param: CategoryParam) =>
        aToZ(
            map.services.flatMap((s) => s.tags.filter((t) => t.param === param).map((t) => t.name)),
        );
    map.categories = { category: valuesOf('category'), community: valuesOf('community') };
}

/** Each name once, A to Z ignoring case. */
const aToZ = (names: string[]) => [...new Set(names)].sort(compareNames);
