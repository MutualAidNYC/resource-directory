import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMapService, getOrganization, getService, serviceIds } from '@/lib/data';
import { externalHref } from '@/lib/format';
import { locationsOf } from '@/lib/locations';
import { MapAside } from '@/components/map/MapAside';
import type { MapLocation } from '@/components/map/MapView';
import { ContactList } from '@/components/ui/ContactList';
import { ListButton } from '@/components/ui/ListButton';
import { SuggestChange } from '@/components/ui/SuggestChange';
import { TagList } from '@/components/ui/TagList';
import { Icon } from '@/components/ui/Icon';
import { BackLink } from '@/components/ui/BackLink';
import { BRAND_LABEL, PAGE, TEXT_BOX } from '@/lib/styles';
import { site } from '@/site.config';

interface ServiceDetailPageProps {
    params: Promise<{ id: string }>;
}

const SUBHEADING = `${BRAND_LABEL} text-sm font-normal mb-2`;

/** One page per published service; any other id is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
    return serviceIds().map((id) => ({ id }));
}

/**
 * Generate dynamic metadata for service detail page.
 */
export async function generateMetadata({ params }: ServiceDetailPageProps): Promise<Metadata> {
    const { id } = await params;
    const service = getService(id);
    if (!service) return { title: 'Resource not found' };
    return {
        title: service.name,
        description: service.description || `Details about ${service.name}`,
    };
}

/**
 * Service detail page: a full-width head (a button to add it to the visitor's list, name,
 * organization, contact information and when it was last checked), then "About this resource"
 * beside a map of its locations, and a section to suggest a change.
 * Services with no location (hotlines, online, citywide) get no map and one column.
 */
export default async function ServiceDetailPage({ params }: ServiceDetailPageProps) {
    const { id } = await params;

    const service = getService(id);
    if (!service) notFound();

    const { tags = [], service_areas: areas = [], pins = [] } = getMapService(id) ?? {};
    const categories = site.categories
        .map((c) => ({ ...c, tags: tags.filter((t) => t.param === c.param) }))
        .filter((c) => c.tags.length > 0);
    const organization = service.organization_id
        ? getOrganization(service.organization_id)
        : undefined;

    const mapLocations: MapLocation[] = pins.map((pin) => ({ ...pin, id, name: service.name }));

    return (
        <>
            <div className={`${PAGE} pt-10 pb-16`}>
                <div className="mb-2 flex items-center justify-between gap-4">
                    <p className={`${BRAND_LABEL} text-[15px]`}>Resource</p>
                    <ListButton id={id} name={service.name} withText />
                </div>
                <h1 className="detail-heading">{service.name}</h1>

                {/* Organization, linked to its page */}
                {organization && (
                    <p className="mt-3 flex items-start gap-2.5 text-xl font-semibold md:text-2xl">
                        <Icon name="group" className="mt-0.5 h-6 w-6 shrink-0 md:mt-1" />
                        <span>
                            <span className="sr-only">Group / Organization: </span>
                            <Link
                                href={`/organizations/${organization.id}`}
                                className="text-secondary underline hover:no-underline"
                            >
                                {organization.name}
                            </Link>
                        </span>
                    </p>
                )}

                <ContactList
                    name={service.name}
                    website={externalHref(service.url)}
                    phones={(service.phones ?? []).map((phone) => phone.number)}
                    email={service.email}
                    locations={locationsOf(service)}
                    checked={service.assured_date}
                />

                <div
                    className={`mt-10 grid gap-10 ${mapLocations.length > 0 ? 'lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-x-12' : ''}`}
                >
                    {/* The wrapper keeps the map in its column when there's nothing to say. */}
                    <div>
                        {(service.description || categories.length + areas.length > 0) && (
                            <section>
                                <h2 className="mb-4">About this resource</h2>
                                <div className={`${TEXT_BOX} space-y-6`}>
                                    {service.description && (
                                        <p className="max-w-prose text-lg whitespace-pre-wrap wrap-anywhere">
                                            {service.description}
                                        </p>
                                    )}
                                    {categories.map(({ param, label, tags }) => (
                                        <div key={param}>
                                            <h3 className={SUBHEADING}>{label}</h3>
                                            <TagList all name={service.name} tags={tags} />
                                        </div>
                                    ))}
                                    {areas.length > 0 && (
                                        <div>
                                            <h3 className={SUBHEADING}>Area it’s for</h3>
                                            <p className="text-lg">{areas.join(', ')}</p>
                                        </div>
                                    )}
                                </div>
                            </section>
                        )}
                    </div>

                    {mapLocations.length > 0 && <MapAside locations={mapLocations} />}
                </div>

                <div className="mt-10">
                    <BackLink list="/services">Back to resources</BackLink>
                </div>
            </div>
            <SuggestChange organization={organization?.name} service={service.name} />
        </>
    );
}
