import { formatAddress } from './format';
import type { Location, MapData, Service } from './types';

/** A service's locations, in link order. */
export const locationsOf = (service: Service | undefined): Location[] =>
    (service?.service_at_locations ?? []).flatMap((sal) => sal.location ?? []);

/** A location's addresses, one line each. */
const addressLines = (location: Location): string[] =>
    (location.addresses ?? []).map(formatAddress).filter(Boolean);

/** A location's name, unless the address starts with it: many are named after their street. */
export function placeName(name: string | undefined, address = ''): string | undefined {
    const place = name?.trim();
    return place && !address.toLowerCase().startsWith(place.toLowerCase()) ? place : undefined;
}

/**
 * Adds every service's addresses and pins to the map data, from its HSDS locations. A
 * location without coordinates gets no pin. Tested in worker/test/locations.test.ts.
 */
export function addLocations(map: MapData, services: Service[]): void {
    const byId = new Map(services.map((s) => [s.id, s]));
    for (const s of map.services) {
        const locations = locationsOf(byId.get(s.id));
        s.addresses = [...new Set(locations.flatMap(addressLines))];
        s.pins = locations.flatMap((loc) => {
            if (!loc.latitude || !loc.longitude) return [];
            const [address] = addressLines(loc);
            return {
                place: placeName(loc.name, address),
                address,
                latitude: loc.latitude,
                longitude: loc.longitude,
            };
        });
    }
}
