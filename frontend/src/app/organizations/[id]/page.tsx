import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMapService, getOrganization, organizationIds, servicesOf } from '@/lib/data';
import { externalHref } from '@/lib/format';
import { ServiceCard } from '@/components/services/ServiceCard';
import { MapAside } from '@/components/map/MapAside';
import type { MapLocation } from '@/components/map/MapView';
import { ContactList } from '@/components/ui/ContactList';
import { BackLink } from '@/components/ui/BackLink';
import { SuggestChange } from '@/components/ui/SuggestChange';
import { BRAND_LABEL, PAGE, TEXT_BOX } from '@/lib/styles';

interface OrganizationDetailPageProps {
    params: Promise<{ id: string }>;
}

/** One page per published organization; any other id is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
    return organizationIds().map((id) => ({ id }));
}

/**
 * Generate dynamic metadata for organization detail page.
 */
export async function generateMetadata({ params }: OrganizationDetailPageProps): Promise<Metadata> {
    const { id } = await params;
    const organization = getOrganization(id);
    if (!organization) return { title: 'Group / Organization not found' };
    return {
        title: organization.name,
        description: organization.description || `Resources provided by ${organization.name}`,
    };
}

/**
 * Organization detail page: a full-width head (name, contact information with the
 * organization's own address), then "About this group" and its services beside a map of them,
 * and a section to suggest a change.
 */
export default async function OrganizationDetailPage({ params }: OrganizationDetailPageProps) {
    const { id } = await params;

    const organization = getOrganization(id);
    if (!organization) notFound();

    const relatedServices = servicesOf(id);

    // Pins: every location of the organization's services, as on the main map.
    let mapLocations: MapLocation[] = relatedServices.flatMap((s) =>
        (getMapService(s.id)?.pins ?? []).map((pin) => ({
            ...pin,
            id: s.id,
            name: s.name,
            href: `/services/${s.id}`,
        })),
    );

    // Fallback: if none of its services has a pin, pin the organization's own locations.
    if (mapLocations.length === 0 && organization.locations?.length) {
        mapLocations = organization.locations
            .filter((loc) => loc.latitude && loc.longitude)
            .map((loc) => ({
                id: loc.id,
                name: organization.name,
                latitude: loc.latitude!,
                longitude: loc.longitude!,
            }));
    }

    return (
        <>
            <div className={`${PAGE} pt-10 pb-16`}>
                <p className={`${BRAND_LABEL} text-[15px] mb-2`}>Group / Organization</p>
                <h1 className="detail-heading">{organization.name}</h1>

                <ContactList
                    name={organization.name}
                    website={externalHref(organization.website)}
                    phones={(organization.phones ?? []).map((phone) => phone.number)}
                    email={organization.email}
                    // The organization's own addresses only; never one borrowed from its services.
                    locations={organization.locations ?? []}
                />

                <div
                    className={`mt-10 grid gap-10 ${mapLocations.length > 0 ? 'lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-x-12' : ''}`}
                >
                    <div className="space-y-10">
                        {organization.description && (
                            <section>
                                <h2 className="mb-4">About this group</h2>
                                <div className={TEXT_BOX}>
                                    <p className="max-w-prose text-lg whitespace-pre-wrap wrap-anywhere">
                                        {organization.description}
                                    </p>
                                </div>
                            </section>
                        )}

                        <section>
                            <h2 className="mb-4">Resources ({relatedServices.length})</h2>

                            {relatedServices.length > 0 ? (
                                <ul role="list" className="flex flex-col gap-4">
                                    {relatedServices.map((service) => (
                                        <li key={service.id}>
                                            <ServiceCard
                                                id={service.id}
                                                name={service.name}
                                                description={service.description}
                                                url={service.url}
                                                addresses={getMapService(service.id)?.addresses}
                                                phones={service.phones?.map(
                                                    (phone) => phone.number,
                                                )}
                                                email={service.email}
                                                assuredDate={service.assured_date}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <div className="text-center py-12 bg-panel">
                                    <p className="text-muted">
                                        No resources listed for this group yet.
                                    </p>
                                </div>
                            )}
                        </section>
                    </div>

                    {mapLocations.length > 0 && <MapAside locations={mapLocations} />}
                </div>

                <div className="mt-10">
                    <BackLink list="/organizations">Back to groups</BackLink>
                </div>
            </div>
            <SuggestChange organization={organization.name} />
        </>
    );
}
