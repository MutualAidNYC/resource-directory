import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getMapService, getOrganization, getService, serviceIds } from '@/lib/data';
import { externalHref, formatDate } from '@/lib/format';
import { MapAside } from '@/components/map/MapAside';
import type { MapLocation } from '@/components/map/MapView';
import { ContactList } from '@/components/ui/ContactList';
import { SuggestChange } from '@/components/ui/SuggestChange';
import { TagList } from '@/components/ui/TagList';
import { Icon } from '@/components/ui/Icon';
import { BackLink } from '@/components/ui/BackLink';
import { BRAND_LABEL, PAGE } from '@/lib/styles';
import { site } from '@/site.config';

interface ServiceDetailPageProps {
    params: Promise<{ id: string }>;
}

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
 * Service detail page: a full-width head (name, organization, contact information, when
 * the details were last checked, a form to suggest a change), then
 * "About this resource" and "Who it's for" beside a map of its locations. Services with
 * no location (hotlines, online, citywide) get no map and one column.
 */
export default async function ServiceDetailPage({ params }: ServiceDetailPageProps) {
    const { id } = await params;

    const service = getService(id);
    if (!service) notFound();

    const { tags = [], service_areas: areas = [] } = getMapService(id) ?? {};
    const categories = site.categories
        .map((c) => ({ ...c, tags: tags.filter((t) => t.param === c.param) }))
        .filter((c) => c.tags.length > 0);
    // When someone last confirmed the details (HSDS assured_date), not when the record changed.
    const checked = formatDate(service.assured_date);
    const organization = service.organization_id
        ? getOrganization(service.organization_id)
        : undefined;

    // Every location in link order (the build leaves out service_at_locations that
    // link no location), for the addresses and a pin for each with coordinates.
    const locations = (service.service_at_locations ?? []).flatMap((sal) =>
        sal.location ? [sal.location] : [],
    );
    const pins: MapLocation[] = locations.flatMap((loc) =>
        loc.latitude && loc.longitude
            ? [
                  {
                      id: loc.id,
                      name: loc.name || service.name,
                      latitude: loc.latitude,
                      longitude: loc.longitude,
                  },
              ]
            : [],
    );

    return (
        <div className={`${PAGE} pt-10 pb-16`}>
            <p className={`${BRAND_LABEL} text-[15px] mb-2`}>Resource</p>
            <h1>{service.name}</h1>

            {/* Organization, linked to its page */}
            {organization && (
                <p className="mt-4 text-lg flex items-start gap-2">
                    <Icon name="group" className="w-5 h-5 mt-1 shrink-0" />
                    <span>
                        Group:{' '}
                        <Link
                            href={`/organizations/${organization.id}`}
                            className="text-accent hover:text-accent-hover underline hover:no-underline"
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
                locations={locations}
            />

            {checked && (
                <p className="mt-4 text-lg flex items-start gap-2 text-secondary">
                    <Icon name="calendar-check" className="w-5 h-5 mt-1 shrink-0" />
                    <span>
                        Details last checked: <time dateTime={service.assured_date}>{checked}</time>
                    </span>
                </p>
            )}

            <SuggestChange organization={organization?.name} service={service.name} />

            <div
                className={`mt-10 grid gap-10 ${pins.length > 0 ? 'lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-x-12' : ''}`}
            >
                <div className="space-y-10">
                    {service.description && (
                        <section>
                            <h2 className="mb-4">About this resource</h2>
                            <p className="max-w-prose text-lg whitespace-pre-wrap wrap-anywhere">
                                {service.description}
                            </p>
                        </section>
                    )}

                    {categories.length + areas.length > 0 && (
                        <section>
                            <h2 className="mb-4">Who it&apos;s for</h2>
                            <div className="space-y-6">
                                {categories.map(({ param, label, tags }) => (
                                    <div key={param}>
                                        <p className={`${BRAND_LABEL} text-sm mb-2`}>{label}</p>
                                        <TagList all name={service.name} tags={tags} />
                                    </div>
                                ))}
                                {areas.length > 0 && (
                                    <div>
                                        <p className={`${BRAND_LABEL} text-sm mb-2`}>Area</p>
                                        <p className="text-lg">{areas.join(', ')}</p>
                                    </div>
                                )}
                            </div>
                        </section>
                    )}

                    <BackLink list="/services">Back to resources</BackLink>
                </div>

                {pins.length > 0 && <MapAside locations={pins} />}
            </div>
        </div>
    );
}
