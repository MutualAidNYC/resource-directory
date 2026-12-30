import { describe, expect, it } from 'vitest';

import { externalHref, formatDate, formatMonth, phoneLink, websiteLabel } from '@/lib/format';

describe('externalHref', () => {
    it.each([
        ['https://example.org/a', 'https://example.org/a'],
        [' example.org ', 'https://example.org/'],
        ['example.org:8080', 'https://example.org:8080/'], // a port, not a scheme
        ['//example.org', 'https://example.org/'],
    ])('links "%s"', (url, href) => expect(externalHref(url)).toBe(href));

    it.each(['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,x', 'not a url', ''])(
        'has no link for "%s"',
        (url) => expect(externalHref(url)).toBeUndefined(),
    );
});

describe('formatDate', () => {
    it('writes out a date, without shifting the day', () => {
        expect(formatDate('2025-08-01')).toBe('August 1, 2025');
        expect(formatMonth('2025-08-01')).toBe('August 2025');
    });

    it.each([undefined, '', '8/1/2025', '2025-13-01'])('is undefined for %s', (date) =>
        expect(formatDate(date)).toBeUndefined(),
    );
});

describe('websiteLabel', () => {
    it.each([
        ['https://www.example.org/a', 'Visit website', 'example.org'],
        ['https://www.instagram.com/@fridge/', 'Instagram', '@fridge'],
        ['https://m.facebook.com/groups/123', 'Facebook', ''], // not an account name
    ])('%s', (href, text, detail) => expect(websiteLabel(href)).toEqual({ text, detail }));
});

describe('phoneLink', () => {
    it('dials only the digits, and keeps the text as typed', () => {
        expect(phoneLink(' (212) 555-0100 ')).toEqual({
            text: '(212) 555-0100',
            href: 'tel:2125550100',
        });
        expect(phoneLink('+1 212.555.0100').href).toBe('tel:+12125550100');
        expect(phoneLink('311').href).toBe('tel:311');
    });

    it.each(['ext. 100', 'EXT 100', 'x100'])('dials the extension after a pause: %s', (ext) => {
        expect(phoneLink(`212-555-0100 ${ext}`)).toEqual({
            text: '212-555-0100 ext. 100',
            href: 'tel:2125550100,100',
        });
    });

    it.each(['741741', 'Text HOME to 741741', '212-555-0100 / 212-555-0101', ''])(
        'has no link when it is not one number to call: "%s"',
        (text) => {
            expect(phoneLink(text)).toEqual({ text });
        },
    );
});
