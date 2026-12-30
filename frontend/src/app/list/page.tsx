import { Metadata } from 'next';
import { getMapData, getService } from '@/lib/data';
import { externalHref } from '@/lib/format';
import { BAR, PAGE } from '@/lib/styles';
import type { ListedService } from '@/lib/types';
import { ListPageClient } from './ListPageClient';

export const metadata: Metadata = {
    title: 'My resources list',
    description: 'Make your own list of resources to share, print, or download.',
};

/**
 * The visitor's own list. The page holds every service, and the browser shows the ones they
 * picked, so what's on a list is never sent anywhere.
 */
export default function ListPage() {
    const services = getMapData().services.map((entry): ListedService => {
        const service = getService(entry.id);
        return {
            id: entry.id,
            name: entry.name,
            organization_name: entry.organization_name,
            description: entry.description,
            tags: entry.tags,
            service_areas: entry.service_areas,
            phones: (service?.phones ?? []).map((phone) => phone.number),
            email: service?.email,
            addresses: entry.addresses,
            website: externalHref(entry.url),
            assured_date: entry.assured_date,
        };
    });
    return (
        <div id="my-list" className={`${PAGE} pt-10 pb-16 print:p-0`}>
            <div className={`${BAR} mb-4 print:hidden`} />
            <h1 className="print:hidden">My resources list</h1>
            <noscript>
                <p className="mt-4 text-lg">Making a list needs JavaScript.</p>
            </noscript>
            <ListPageClient services={services} />
        </div>
    );
}
