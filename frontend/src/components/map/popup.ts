import { TITLE_LINK } from '@/lib/styles';
import type { MapLocation } from './MapView';

/** Escape text for the popup's HTML, which is built from Airtable data. */
function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/** One service in a popup: its title (a link when there's an href), organization, location name and address. */
export function popupEntry(props: MapLocation): string {
    const name = escapeHtml(props.name);
    const title = props.href
        ? `<a href="${escapeHtml(props.href)}" class="popup-title ${TITLE_LINK}">${name}</a>`
        : `<p class="popup-title text-tertiary">${name}</p>`;
    const org = props.orgName ? `<p class="popup-org">${escapeHtml(props.orgName)}</p>` : '';
    const place = props.place ? `<p>${escapeHtml(props.place)}</p>` : '';
    const address = props.address ? `<p>${escapeHtml(props.address)}</p>` : '';
    return title + org + place + address;
}
