import { Suspense } from 'react';
import { Metadata } from 'next';
import { listOrganizations } from '@/lib/data';
import { SubmitSection } from '@/components/ui/ShareSection';
import OrganizationsPageClient, { OrganizationGrid } from './OrganizationsPageClient';

export const metadata: Metadata = {
    title: 'Groups and Organizations',
    description: 'Browse groups providing community resources.',
};

/**
 * Organizations page: every organization, filtered in the browser as you type (`?q=`).
 * Suspense boundary required because the client component reads useSearchParams(), so
 * the built HTML holds only the fallback. Its list is in <noscript>, as on the services
 * page: the full list without JavaScript; with it, only the heading until the page takes over.
 */
export default function OrganizationsPage() {
    const organizations = listOrganizations();

    return (
        <>
            <Suspense fallback={<OrganizationGrid organizations={organizations} noscript />}>
                <OrganizationsPageClient organizations={organizations} />
            </Suspense>
            <SubmitSection />
        </>
    );
}
