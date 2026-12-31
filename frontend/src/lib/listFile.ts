import { compareNames, formatDate, phoneLink } from '@/lib/format';
import type { ListedService } from '@/lib/types';
import { site } from '@/site.config';

const filled = (...texts: (string | undefined)[]): string[] =>
    texts.flatMap((text) => text?.trim() || []);

export interface Detail {
    label: string;
    values: (service: ListedService) => string[];
    /** Kept with "Contact info only": whose it is, and how to reach it. */
    contact?: boolean;
    /** Not a choice in the Include menu. */
    always?: boolean;
    /** What the page links it as. */
    link?: 'phone' | 'email' | 'website';
}

/** What a list says about a service, after its name: on the page, in the text and in the CSV. */
export const DETAILS: Detail[] = [
    {
        label: 'Group / org',
        values: (s) => filled(s.organization_name),
        contact: true,
        always: true,
    },
    {
        label: 'Website',
        values: (s) => filled(s.website),
        contact: true,
        always: true,
        link: 'website',
    },
    { label: 'Description', values: (s) => filled(s.description) },
    ...site.categories.map(({ label, param }): Detail => ({
        label,
        values: ({ tags }) => {
            const names = tags.filter((tag) => tag.param === param).map(({ name }) => name);
            return filled(names.join(', '));
        },
    })),
    { label: 'Area it’s for', values: (s) => filled(s.service_areas.join(', ')) },
    {
        label: 'Phone',
        values: (s) => s.phones.map((phone) => phoneLink(phone).text),
        contact: true,
        link: 'phone',
    },
    { label: 'Email', values: (s) => filled(s.email), contact: true, link: 'email' },
    { label: 'Address', values: (s) => filled(...s.addresses), contact: true },
    { label: 'Last checked', values: (s) => filled(formatDate(s.assured_date)) },
];

export const CONTACT_DETAILS = DETAILS.filter(({ contact }) => contact);

/** A list's title and file name when it has no name. */
export const UNNAMED = 'My resources list';

/** Who to credit, in everything made from a list. */
export const LIBRARY = `${site.owner.name} ${site.name}`;

export const CHECK_FIRST = 'Details may have changed since they were last checked.';

/** A list's order: by organization, then name. No organization goes last. */
export const byOrganization = (a: ListedService, b: ListedService): number =>
    Number(!a.organization_name) - Number(!b.organization_name) ||
    compareNames(a.organization_name ?? '', b.organization_name ?? '') ||
    compareNames(a.name, b.name);

/** The list as plain text, for messages and email. */
export function toText(services: ListedService[], title: string, details: Detail[]): string {
    const entries = services.map((service, i) =>
        [
            `${i + 1}. ${service.name}`,
            ...details.flatMap(({ label, values }) => {
                const found = values(service);
                return found.length > 0 ? `• ${label}: ${found.join('; ')}` : [];
            }),
        ].join('\n'),
    );
    const license = site.dataLicense ? ` Shared under a ${site.dataLicense.name} license.` : '';
    const source = `Source: ${LIBRARY}, ${site.owner.url}\n${CHECK_FIRST}${license}`;
    return [title, source, ...entries].join('\n\n');
}
