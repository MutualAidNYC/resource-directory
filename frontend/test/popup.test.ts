import { expect, it } from 'vitest';

import { popupEntry } from '@/components/map/popup';

const PIN = { id: '1', latitude: 40.7, longitude: -73.9 };

it('escapes every field: popups are HTML built from Airtable text', () => {
    const attack = `"'><img src=x onerror=alert(1)>&`;
    const escaped = '&quot;&#39;&gt;&lt;img src=x onerror=alert(1)&gt;&amp;';
    const fields = { name: attack, orgName: attack, place: attack, address: attack, href: attack };

    const html = popupEntry({ ...PIN, ...fields });

    expect(html).not.toContain('<img');
    expect(html.split(escaped)).toHaveLength(6); // all five fields
});

it('has a link only with an href, and only the lines it has text for', () => {
    expect(popupEntry({ ...PIN, name: 'Fridge', href: '/services/1' })).toContain(
        '<a href="/services/1"',
    );
    const plain = popupEntry({ ...PIN, name: 'Fridge' });
    expect(plain).not.toContain('<a');
    expect(plain.match(/<p/g)).toHaveLength(1);
});
