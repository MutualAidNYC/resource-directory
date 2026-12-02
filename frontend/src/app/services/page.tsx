import { Suspense } from 'react';
import { Metadata } from 'next';
import { getMapData } from '@/lib/data';
import MapPageClient, { ResourceGrid } from './MapPageClient';
import { CountLine } from '@/components/ui/CountLine';
import { resources } from '@/lib/format';
import { BAR, PAGE } from '@/lib/styles';
import { site } from '@/site.config';

export const metadata: Metadata = {
    title: 'Resources',
    description: site.servicesDescription,
};

/**
 * Services page: the list with search and filters, or the map.
 * Suspense boundary required because MapPageClient uses useSearchParams(); until it
 * loads (or without JavaScript), the full list shows.
 */
export default function ServicesPage() {
    const { services, needCategories, communityCategories, serviceAreas } = getMapData();

    return (
        <Suspense
            fallback={
                <div className={`${PAGE} pt-10 pb-16`}>
                    <div className={`${BAR} mb-4`} />
                    <h1 className="mb-6">Resources</h1>
                    <h2 className="sr-only">Results</h2>
                    <div className="mb-4">
                        <CountLine text={`${resources(services.length)} found`} />
                    </div>
                    <ResourceGrid services={services} />
                </div>
            }
        >
            <MapPageClient
                services={services}
                needCategories={needCategories}
                communityCategories={communityCategories}
                serviceAreas={serviceAreas}
            />
        </Suspense>
    );
}
