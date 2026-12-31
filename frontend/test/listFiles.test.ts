/** The visitor's list: its order, its Include menu, and its CSV and plain text. */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { DetailsMenu } from '@/app/list/DetailsMenu';
import { toCsv } from '@/lib/csv';
import { byOrganization, CONTACT_DETAILS, DETAILS, toText } from '@/lib/listFile';

vi.mock('@/site.config', () => ({
    site: {
        name: 'Library',
        owner: { name: 'Org', url: 'https://example.org' },
        dataLicense: { name: 'CC BY 4.0', url: 'https://example.org/license' },
        categories: [
            { param: 'category', label: 'Need' },
            { param: 'community', label: 'Community' },
        ],
    },
}));

const service = { id: '1', name: 'Pantry', tags: [], service_areas: [], phones: [], addresses: [] };
const tags = [
    { param: 'category', name: 'Food' },
    { param: 'community', name: 'Youth' },
    { param: 'category', name: 'Legal' },
];
const rows = (...services: object[]) =>
    toCsv(
        services.map((fields) => ({ ...service, ...fields })),
        DETAILS,
    ).split('\r\n');

it('orders by organization, then name, with no organization last', () => {
    const services = [
        { ...service, name: 'pantry', organization_name: 'B' },
        { ...service, name: 'Fridge' },
        { ...service, name: 'Clinic', organization_name: 'b' },
        { ...service, name: 'Hotline', organization_name: 'A' },
    ];
    expect(services.sort(byOrganization).map((s) => s.name)).toEqual([
        'Hotline',
        'Clinic',
        'pantry',
        'Fridge',
    ]);
});

const choices = DETAILS.filter((d) => !d.always).length;
it.each([
    [[], 'All details'],
    [DETAILS.filter((d) => !d.contact).map((d) => d.label), 'Contact info only'],
    [['Community'], `${choices - 1} of ${choices} details`],
])('says what the list includes with %j hidden', (hidden, says) => {
    const html = renderToStaticMarkup(createElement(DetailsMenu, { hidden, onChange: () => {} }));
    expect(html.split(/<[^>]+>/).join('')).toBe(`Include ${says}`);
});

describe('toCsv', () => {
    it('has a header row and a row per service', () => expect(rows({}, {})).toHaveLength(3));

    it('has the website right after the organization', () =>
        expect(rows()[0]).toContain('"Resource","Group / org","Website","Description",'));

    it('says where it came from on every row', () => {
        const [header, ...services] = rows({}, {});
        expect(header).toMatch(/,"Source","Source URL"$/);
        for (const row of services)
            expect(row).toMatch(/,"Org Library, CC BY 4.0","https:\/\/example.org"$/);
    });

    it('keeps several values in one cell', () => {
        expect(rows({ phones: ['311', '211'] })[1]).toContain(',"311; 211",');
    });

    it('has a column for each category, after the description', () => {
        const [header, row] = rows({ description: 'Meals', tags });
        expect(header).toContain('"Description","Need","Community",');
        expect(row).toContain('"Meals","Food, Legal","Youth",');
    });

    it('escapes quotes, and keeps commas and line breaks inside the cell', () => {
        expect(rows({ description: 'Say "hi",\nthen wait' })[1]).toContain(
            '"Say ""hi"",\nthen wait"',
        );
    });

    it.each(['=1+1', '+1 718', '- item', '@name'])('makes %s text, not a formula', (value) => {
        expect(rows({ description: value })[1]).toContain(`"'${value}"`);
    });
});

describe('toText', () => {
    const text = (fields: object, details = DETAILS) =>
        toText([{ ...service, ...fields }], 'Food', details);

    it('has the title, where the list is from and each service', () => {
        const [title, source, entry] = text({ phones: ['311', '211'] }).split('\n\n');
        expect(title).toBe('Food');
        expect(entry).toBe('1. Pantry\n• Phone: 311; 211');
        for (const credit of ['Org Library', 'https://example.org', 'CC BY 4.0'])
            expect(source).toContain(credit);
    });

    it('leaves out all but whose it is and how to reach it when it is contact info only', () => {
        const full = {
            organization_name: 'Fridge Friends',
            phones: ['311'],
            description: 'Meals',
            assured_date: '2026-01-02',
            service_areas: ['Bronx'],
            tags,
        };
        expect(text(full)).toMatch(/Meals[^]*January 2, 2026/);
        const short = text(full, CONTACT_DETAILS);
        expect(short).not.toMatch(/Meals|2026|Bronx|Food, Legal|Youth/);
        expect(short).toContain('• Group / org: Fridge Friends\n• Phone: 311');
    });

    it('has every category', () => {
        expect(text({ tags })).toContain('• Need: Food, Legal\n• Community: Youth');
    });
});
