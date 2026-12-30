/** The list pages, rendered from a URL: it holds all their state. */
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import OrganizationsPageClient from '@/app/organizations/OrganizationsPageClient';
import ServicesPageClient from '@/app/services/ServicesPageClient';
import { ServiceCard } from '@/components/services/ServiceCard';
import type { MapData, MapService } from '@/lib/types';

const url = vi.hoisted(() => ({ params: new URLSearchParams() }));
vi.mock('next/navigation', () => ({ useSearchParams: () => url.params }));
// Its own filters and no synonyms, so the tests pass whatever this deployment has.
vi.mock('@/search-synonyms.json', () => ({ default: [] }));
vi.mock('@/site.config', () => ({
    site: {
        categories: [
            { taxonomy: 'Need', param: 'category', label: 'Need', all: 'All needs' },
            { taxonomy: 'Community', param: 'community', label: 'Community', all: 'Everyone' },
        ],
    },
}));

/** The page at `?query`: its cards' names, its count line and its text. */
function render(page: ReactElement, query: string) {
    url.params = new URLSearchParams(query);
    const html = renderToStaticMarkup(page);
    return {
        cards: [...html.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)].map(([, name]) => name),
        count: html.match(/<p tabindex="-1"[^>]*><span aria-hidden="true">(.*?)<\/span>/)?.[1],
        text: html.split(/<[^>]+>/).join(''),
    };
}

describe('services page', () => {
    const service = (name: string, fields: Partial<MapService>): MapService => ({
        id: name,
        name,
        categories: fields.tags?.map((t) => t.name) ?? [],
        tags: [],
        addresses: [],
        pins: [],
        service_areas: [],
        ...fields,
    });
    const at = (address: string) => ({
        addresses: [address],
        pins: [{ address, latitude: 40.7, longitude: -73.9 }],
    });
    const FOOD = { param: 'category', name: 'Food' } as const;
    const LEGAL = { param: 'category', name: 'Legal' } as const;
    const SENIORS = { param: 'community', name: 'Seniors' } as const;

    const data: MapData = {
        // By name, as the build writes them.
        services: [
            service('Fridge', {
                ...at('1 Main St'),
                tags: [FOOD],
                service_areas: ['Brooklyn'],
                assured_date: '2026-01-02',
            }),
            service('Hotline', {
                tags: [LEGAL],
                service_areas: ['Bronx'],
                assured_date: '2026-05-01',
            }),
            service('Pantry', {
                ...at('2 Side St'),
                tags: [FOOD, SENIORS],
                service_areas: ['Bronx'],
            }),
        ],
        categories: { category: ['Food', 'Legal'], community: ['Seniors'] },
        serviceAreas: ['Bronx', 'Brooklyn'],
    };
    const visit = (query: string) => render(<ServicesPageClient {...data} />, query);

    it.each([
        ['', ['Fridge', 'Hotline', 'Pantry']],
        ['category=Food', ['Fridge', 'Pantry']],
        ['category=Food&category=Legal&area=Bronx', ['Hotline', 'Pantry']], // either category, and the area
        ['community=Seniors', ['Pantry']],
        ['address=Has an address', ['Fridge', 'Pantry']],
        ['address=No address listed', ['Hotline']],
        ['address=junk', ['Fridge', 'Hotline', 'Pantry']],
        ['sort=checked', ['Hotline', 'Fridge', 'Pantry']], // no date goes last
        ['q=pantries', ['Pantry']],
    ])('?%s', (query, cards) => expect(visit(query).cards).toEqual(cards));

    it('counts the results', () => {
        expect(visit('').count).toBe('3 resources found');
        expect(visit('q=pantries').count).toBe('1 resource for “pantries”');
    });

    it('shows what matches some words when nothing matches them all', () => {
        const { cards, text } = visit('q=pantry legal');
        expect(cards).toEqual(['Pantry', 'Hotline']);
        expect(text).toContain('No resources match every word of “pantry legal”.');
    });

    it('offers to remove filters that hide every match', () => {
        const { cards, text } = visit('q=fridge&category=Legal');
        expect(cards).toEqual([]);
        expect(text).toContain('Remove filters to see 1 resource');
    });

    it('shows the map instead of cards, and how many have no pin', () => {
        const { cards, text } = visit('view=map');
        expect(cards).toEqual([]);
        expect(text).toContain('Map showing 2 resources. 1 other has no address to map.');
    });
});

describe('service card', () => {
    it('links the email', () => {
        const card = <ServiceCard id="1" name="Pantry" email="pantry@example.org" />;
        expect(renderToStaticMarkup(card)).toContain('href="mailto:pantry@example.org"');
    });
});

describe('organizations page', () => {
    const organizations = Array.from({ length: 30 }, (_, i) => ({
        id: `${i}`,
        name: `Org ${i + 1}`,
        description: i === 6 ? 'Tenant support' : undefined,
        service_count: 1,
    }));
    const visit = (query: string) =>
        render(<OrganizationsPageClient organizations={organizations} />, query);

    it('searches names and descriptions', () => {
        expect(visit('q=tenant')).toMatchObject({
            cards: ['Org 7'],
            count: '1 group for “tenant”',
        });
    });

    it('shows the page in the URL', () => {
        const { cards, count } = visit('page=2');
        expect(cards).toEqual(['Org 25', 'Org 26', 'Org 27', 'Org 28', 'Org 29', 'Org 30']);
        expect(count).toBe('Showing 25–30 of 30 groups');
    });
});
