import { describe, expect, it } from 'vitest';

import { phoneLink } from '../../frontend/src/lib/format';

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
