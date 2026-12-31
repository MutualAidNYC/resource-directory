import { Suspense } from 'react';
import { Metadata } from 'next';
import { getMapData } from '@/lib/data';
import ServicesPageClient, { ServiceGrid } from './ServicesPageClient';
import { CountLine } from '@/components/ui/CountLine';
import { SubmitSection } from '@/components/ui/ShareSection';
import { resources } from '@/lib/format';
import { BAR, PAGE } from '@/lib/styles';
import { site } from '@/site.config';

export const metadata: Metadata = {
    title: 'Resources',
    description: site.servicesDescription,
};

/**
 * Services page: the list with search and filters, or the map.
 * Suspense boundary required because ServicesPageClient uses useSearchParams(), so the built
 * HTML holds only the fallback. Its list is in <noscript>: without JavaScript the full
 * list shows; with it, only the heading, until the page with its filters takes over (no
 * flash of a different layout). It fills the screen, so the share section and footer don't
 * flash either.
 */
export default function ServicesPage() {
    const { services, categories, serviceAreas } = getMapData();

    return (
        <>
            <Suspense
                fallback={
                    <div className={`${PAGE} min-h-screen pt-10 pb-16`}>
                        <div className={`${BAR} mb-4`} />
                        <h1 className="mb-6">Resources</h1>
                        <noscript>
                            <h2 className="sr-only">Results</h2>
                            <div className="mb-4">
                                <CountLine text={`${resources(services.length)} found`} />
                            </div>
                            <ServiceGrid services={services} />
                        </noscript>
                    </div>
                }
            >
                <ServicesPageClient
                    services={services}
                    categories={categories}
                    serviceAreas={serviceAreas}
                />
            </Suspense>
            <SubmitSection />
        </>
    );
}
