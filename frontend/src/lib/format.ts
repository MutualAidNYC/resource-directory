import type { Address } from './types';

/** An address as one line: street, unit, city, state, ZIP. Empty parts are left out. */
export function formatAddress(address: Address): string {
    return [
        address.address_1,
        address.address_2,
        address.city,
        address.state_province,
        address.postal_code,
    ]
        .map((part) => part?.replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .join(', ');
}

const LONG_DATE = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });
const MONTH = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
});

/**
 * A YYYY-MM-DD date from Airtable as "August 17, 2025", or undefined if it isn't one.
 * Read as UTC so the day doesn't shift with the build machine's time zone.
 */
export function formatDate(
    date: string | undefined | null,
    format = LONG_DATE,
): string | undefined {
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
    const parsed = new Date(`${date}T00:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? undefined : format.format(parsed);
}

/** The same, as "August 2025". */
export const formatMonth = (date: string | undefined | null) => formatDate(date, MONTH);

// Letters, digits, + and - before a colon. Dots aren't allowed, so "example.org:8080"
// is read as a host with a port, not a scheme.
const SCHEME = /^[a-z][a-z0-9+-]*:/i;

/**
 * A safe link for a website from Airtable, or undefined if there is none.
 * Adds https:// when the scheme is missing ("example.org"), and allows only
 * http and https, so a value like "javascript:…" never becomes a link.
 */
export function externalHref(url: string | undefined | null): string | undefined {
    const value = url?.trim();
    if (!value) return undefined;
    const withScheme = SCHEME.test(value) ? value : `https://${value.replace(/^\/+/, '')}`;
    try {
        const parsed = new URL(withScheme);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:'
            ? parsed.href
            : undefined;
    } catch {
        return undefined;
    }
}

// Social sites, by host without "www." or "m.". A link to one names the platform.
const SOCIAL: Record<string, string> = {
    'instagram.com': 'Instagram',
    'facebook.com': 'Facebook',
    'x.com': 'X',
    'twitter.com': 'X',
    'tiktok.com': 'TikTok',
};

// First path segments that aren't an account name ("facebook.com/groups/…").
const NOT_A_HANDLE = new Set(['groups', 'pages', 'profile.php', 'share', 'p', 'reel']);

/**
 * How to show a website link (an `externalHref` result): the link text, and plain
 * text to put after it. "Visit website" + the domain without "www."; for a social
 * site, the platform + "@handle".
 */
export function websiteLabel(href: string): { text: string; detail: string } {
    const url = new URL(href);
    const host = url.hostname.replace(/^(www\d*|m)\./, '');
    const platform = SOCIAL[host];
    if (!platform) return { text: 'Visit website', detail: host };
    const segment = url.pathname.split('/')[1] ?? '';
    const handle = segment && !NOT_A_HANDLE.has(segment) ? `@${segment.replace(/^@/, '')}` : '';
    return { text: platform, detail: handle };
}

// Nothing but a number, and maybe an extension: "ext. 100", "EXT 100", "x100".
const PHONE = /^(\+?[\d\s().-]+?)\s*(?:(?:ext\.?|x)\s*(\d+))?$/i;

/**
 * A phone number from Airtable: its text, with any extension written "ext. 100", and the
 * link that dials it (the comma pauses before the extension). No link when the text is
 * more than a number ("Text HOME to 741741"), or a number of 4 to 6 digits, for texting.
 */
export function phoneLink(number: string): { text: string; href?: string } {
    const text = number.trim();
    const [, main, extension] = PHONE.exec(text) ?? [];
    const digits = main?.replace(/[^\d+]/g, '') ?? '';
    if (!/^(\d{3}|\+?\d{7,15})$/.test(digits)) return { text };
    if (!extension) return { text, href: `tel:${digits}` };
    return { text: `${main} ext. ${extension}`, href: `tel:${digits},${extension}` };
}

/** "1 resource", "1,234 resources". */
export const resources = (n: number) =>
    `${n.toLocaleString()} ${n === 1 ? 'resource' : 'resources'}`;

/** Like the build's `sorted(key=name.lower())`, so the site and the API list agree. */
export function compareNames(a: string, b: string): number {
    const x = a.toLowerCase();
    const y = b.toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
}
