/**
 * The shapes of the data the site is built from (see data.ts).
 *
 * HSDS records come from the build's full download (api/download.json). Fields
 * with no value are left out, never null.
 */

export interface Phone {
    id: string;
    number: string;
}

export interface Address {
    id: string;
    address_1?: string;
    address_2?: string;
    city?: string;
    state_province?: string;
    postal_code?: string;
    region?: string;
    country?: string;
    address_type?: string;
}

export interface Location {
    id: string;
    name?: string;
    location_type?: string;
    latitude?: number;
    longitude?: number;
    addresses?: Address[];
}

export interface ServiceAtLocation {
    id: string;
    service_id?: string;
    location_id?: string;
    location?: Location;
}

export interface Language {
    id: string;
    name?: string;
    code?: string;
}

export interface Attribute {
    id: string;
    link_id: string;
    link_entity: string;
    taxonomy_term_id: string;
}

export interface Service {
    id: string;
    /** Left out when the service's organization isn't published. */
    organization_id?: string;
    name: string;
    status: string;
    description?: string;
    url?: string;
    email?: string;
    assured_date?: string;
    phones?: Phone[];
    languages?: Language[];
    service_at_locations?: ServiceAtLocation[];
    attributes?: Attribute[];
}

export interface Organization {
    id: string;
    name: string;
    description?: string;
    email?: string;
    website?: string;
    phones?: Phone[];
    locations?: Location[];
}

/** An organization in the organizations list, with its number of published services (counted
 * by the site). */
export interface OrganizationListItem extends Organization {
    service_count: number;
}

export interface Taxonomy {
    id: string;
    name: string;
    description?: string;
}

export interface TaxonomyTerm {
    id: string;
    name: string;
    description?: string;
    taxonomy?: string;
    taxonomy_id?: string;
}

/** api/download.json: every published record. */
export interface Download {
    hsds_version: string;
    built_at: string;
    services: Service[];
    organizations: Organization[];
    taxonomies: Taxonomy[];
    taxonomy_terms: TaxonomyTerm[];
}

/** A category filter's URL param. Also sets its tags' color (TagLink). */
export type CategoryParam = 'category' | 'community';

/** A category with a filter: a tag that links to the list filtered by it. */
export interface Tag {
    param: CategoryParam;
    name: string;
}

/** A pin on the map: one of a service's locations. */
export interface Pin {
    /** The location's name, when the address doesn't already say it. */
    place?: string;
    address?: string;
    latitude: number;
    longitude: number;
}

/**
 * One entry per published service, for the map, search and category tags. The site's own
 * data, not HSDS: it starts as site-data/map.json (application_layer/map.py), and when the
 * site builds, data.ts fills in the fields marked + from download.json.
 */
export interface MapService {
    id: string;
    name: string;
    description?: string;
    /** Every address as one text, for search. To show them, use `addresses`. */
    address?: string;
    url?: string;
    /** + Its taxonomy terms' names, whatever their taxonomy: what search looks in. */
    categories: string[];
    /** + The ones with a filter, in the filters' order, then A to Z. */
    tags: Tag[];
    /** + Every location's addresses, one line each. */
    addresses: string[];
    /** + One for each location with coordinates. */
    pins: Pin[];
    organization_name?: string;
    /** Who the service is for, not where it is. */
    service_areas: string[];
    /** + When the details were last confirmed. */
    assured_date?: string;
}

/** A service as the visitor's list shows it. */
export interface ListedService extends Pick<
    MapService,
    | 'id'
    | 'name'
    | 'organization_name'
    | 'description'
    | 'tags'
    | 'service_areas'
    | 'addresses'
    | 'assured_date'
> {
    phones: string[];
    email?: string;
    /** A safe link from `externalHref`. */
    website?: string;
}

export interface MapData {
    services: MapService[];
    /** + Each category filter's values, A to Z. Empty for a param with no filter. */
    categories: Record<CategoryParam, string[]>;
    serviceAreas: string[];
}
