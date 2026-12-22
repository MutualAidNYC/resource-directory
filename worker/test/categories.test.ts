import { describe, expect, it } from 'vitest';

import { addCategories } from '../../frontend/src/lib/categories';
import type { Download, MapData } from '../../frontend/src/lib/types';

const NEED = { taxonomy: 'Need', param: 'category' } as const;
const COMMUNITY = { taxonomy: 'Community', param: 'community' } as const;

const service = (id: string, termIds: string[]) => ({
    id,
    name: id,
    status: 'active',
    attributes: termIds.map((term) => ({
        id: `${id}-${term}`,
        link_id: id,
        link_entity: 'service',
        taxonomy_term_id: term,
    })),
});

const DOWNLOAD: Download = {
    hsds_version: '3.3.1',
    built_at: '2026-10-10T00:00:00+00:00',
    services: [service('pantry', ['seniors', 'ramp', 'housing', 'food']), service('hotline', [])],
    organizations: [],
    taxonomies: [
        { id: 'need', name: 'Need' },
        { id: 'community', name: 'Community' },
        { id: 'access', name: 'Access' },
    ],
    taxonomy_terms: [
        { id: 'food', name: 'food', taxonomy_id: 'need' },
        { id: 'housing', name: 'Housing', taxonomy_id: 'need' },
        { id: 'seniors', name: 'Seniors', taxonomy_id: 'community' },
        { id: 'ramp', name: 'Ramp', taxonomy_id: 'access' },
    ],
};

/** The map data as map.json has it, with the categories added. */
function withCategories(filters: Parameters<typeof addCategories>[2]): MapData {
    const services = DOWNLOAD.services.map(({ id, name }) => ({ id, name, service_areas: [] }));
    const map = { services, serviceAreas: [] } as unknown as MapData;
    addCategories(map, DOWNLOAD, filters);
    return map;
}

describe('addCategories', () => {
    it('puts each category under its own taxonomy’s filter, A to Z', () => {
        const { services, categories } = withCategories([NEED, COMMUNITY]);

        expect(services[0].tags).toEqual([
            { param: 'category', name: 'food' },
            { param: 'category', name: 'Housing' },
            { param: 'community', name: 'Seniors' },
        ]);
        expect(services[1].tags).toEqual([]);
        expect(categories).toEqual({ category: ['food', 'Housing'], community: ['Seniors'] });
    });

    it('keeps categories without a filter for search', () => {
        const { services, categories } = withCategories([NEED]);

        expect(services[0].categories).toEqual(['Seniors', 'Ramp', 'Housing', 'food']);
        expect(categories.community).toEqual([]);
    });

    it('fails on a taxonomy that isn’t in the data', () => {
        expect(() => withCategories([{ ...NEED, taxonomy: 'Needs' }])).toThrow('"Needs"');
    });
});
