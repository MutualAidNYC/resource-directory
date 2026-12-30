import type { BrandIcon } from '@/components/ui/Icon';
import type { CategoryParam } from '@/lib/types';

/**
 * This deployment's names, copy, links and map start. The rest of what a deployment
 * changes: "Your own site" in the frontend README.
 */

export interface SiteLink {
    label: string;
    href: string;
}

/** A header nav entry: a link, or a submenu of links. */
export type NavEntry = SiteLink | { label: string; items: SiteLink[] };

/** A category filter: one HSDS taxonomy, whose terms are the filter's values and tags. */
export interface CategoryFilter {
    /** The taxonomy's name in the data. */
    taxonomy: string;
    param: CategoryParam;
    label: string;
    /** What the filter says when nothing is picked. */
    all: string;
}

export interface SiteConfig {
    /** The directory's name: home page heading, nav links and page titles. */
    name: string;
    /** The organization running the directory. `name` starts the home page title and is the
     * logo's alt text; the logo (`public/logo.png`) links to `url`. Visitors' lists credit both. */
    owner: { name: string; url: string };
    /** Under the home page heading. `\n` starts a new line. */
    tagline: string;
    /** Search-result descriptions: the home page's, and the services list's. */
    description: string;
    servicesDescription: string;
    /** Describes `public/share-preview.png`, the image shown when someone shares a link. */
    shareImageAlt: string;
    /** Where people submit a new service or a change. Leave out to hide its links. */
    submitUrl?: string;
    suggestUrl?: string;
    /** The change form, filled in for the service or organization whose page it's embedded on.
     * Leave out to link to `suggestUrl` there instead. */
    suggestFormUrl?: (organization?: string, service?: string) => string;
    /** In the order the site shows them. The home page's category tiles come from the first. */
    categories: CategoryFilter[];
    /** Header links after the directory's own home link. */
    nav: NavEntry[];
    /** Footer links after the directory's own lists. */
    footerLinks: SiteLink[];
    newsletterUrl?: string;
    /** The data's license, in the footer, the API docs and visitors' lists. The API's own copy is
     * in `api.toml`: change both. Leave out to hide it. */
    dataLicense?: { name: string; url: string };
    social: { icon: BrandIcon; label: string; href: string }[];
    /** Where the map starts before pins load: [longitude, latitude] and zoom. */
    map: { center: [number, number]; zoom: number };
}

const ABOUT = 'https://mutualaid.nyc/about/';

/** In both the header and the footer. */
const SITE_LINKS: SiteLink[] = [
    { label: 'Mutual aid groups', href: 'https://mutualaid.nyc/mutual-aid-groups/' },
    { label: 'For groups + organizers', href: 'https://mutualaid.nyc/for-groups-organizers/' },
    { label: 'Volunteer', href: 'https://mutualaid.nyc/get-involved/' },
];

export const site: SiteConfig = {
    name: 'Community Resources Library',
    owner: { name: 'Mutual Aid NYC', url: 'https://mutualaid.nyc' },
    tagline:
        'Find what you need. Share what you know.\nResources for New Yorkers, gathered by community members and maintained by volunteers.',
    description:
        'Community-sourced information about free and low-cost resources for New Yorkers: food, housing, legal help, and more. Make your own list to share or print.',
    servicesDescription: 'Search community resources in New York, as a list or on a map.',
    shareImageAlt: 'Mutual Aid NYC logo above the words “Community Resources Library”',
    submitUrl: 'https://mutualaid.nyc/submit-a-resource/',
    suggestUrl: 'https://mutualaid.nyc/suggest-a-change/',
    // The suggest form. The names after `prefill_` are the form's questions.
    suggestFormUrl: (organization = '', service) =>
        'https://airtable.com/embed/appf8AVgep0UHZGBw/shrIYPvMhnJwcTZoT' +
        `?prefill_Group%20name=${encodeURIComponent(organization)}` +
        (service ? `&prefill_Suggestion=${encodeURIComponent(`Resource: ${service}\n\n`)}` : ''),
    categories: [
        {
            taxonomy: 'MANYC Need',
            param: 'category',
            label: 'Type of aid',
            all: 'All types',
        },
        {
            taxonomy: 'MANYC Community Focus',
            param: 'community',
            label: 'Community focus',
            all: 'All communities',
        },
    ],
    nav: [
        ...SITE_LINKS,
        {
            label: 'About',
            items: [
                { label: 'About Mutual Aid NYC', href: ABOUT },
                { label: 'Guiding principles', href: 'https://mutualaid.nyc/about/principles/' },
            ],
        },
    ],
    footerLinks: [...SITE_LINKS, { label: 'About', href: ABOUT }],
    newsletterUrl: 'https://mutualaidnyc.substack.com',
    dataLicense: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
    social: [
        { icon: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/mutualaidnyc/' },
        { icon: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/MutualAidNY' },
        { icon: 'github', label: 'GitHub', href: 'https://github.com/MutualAidNYC' },
    ],
    map: { center: [-74.006, 40.7128], zoom: 10 },
};
