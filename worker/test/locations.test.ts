import { describe, expect, it } from 'vitest';

import { addLocations } from '../../frontend/src/lib/locations';
import type { Location, MapData, Service } from '../../frontend/src/lib/types';

const HALL: Location = {
    id: 'hall',
    latitude: 40.7,
    longitude: -73.9,
    addresses: [{ id: 'a1', address_1: '1 Main St', city: 'Queens' }],
};
const ANNEX: Location = {
    id: 'annex',
    latitude: 40.8,
    longitude: -73.8,
    addresses: [{ id: 'a2', address_1: '2 Side St', city: 'Bronx' }],
};

/** The map data for one service at these locations. */
function mapServiceAt(...locations: Location[]) {
    const service: Service = {
        id: 'pantry',
        name: 'Pantry',
        status: 'active',
        service_at_locations: locations.map((location) => ({ id: location.id, location })),
    };
    const map = { services: [{ id: 'pantry', name: 'Pantry' }] } as unknown as MapData;
    addLocations(map, [service]);
    return map.services[0];
}

describe('addLocations', () => {
    it('adds every address and a pin for each location, in link order', () => {
        const { addresses, pins } = mapServiceAt(HALL, ANNEX);

        expect(addresses).toEqual(['1 Main St, Queens', '2 Side St, Bronx']);
        expect(pins).toEqual([
            { address: '1 Main St, Queens', latitude: 40.7, longitude: -73.9 },
            { address: '2 Side St, Bronx', latitude: 40.8, longitude: -73.8 },
        ]);
    });

    it('gives a location without coordinates no pin, but keeps its address', () => {
        const { addresses, pins } = mapServiceAt({ id: 'hall', addresses: HALL.addresses });

        expect(addresses).toEqual(['1 Main St, Queens']);
        expect(pins).toEqual([]);
    });

    it("names a pin's location only when its address doesn't start with the name", () => {
        const { pins } = mapServiceAt(
            { ...HALL, name: 'Sample Park' },
            { ...ANNEX, name: ' 2 Side st' },
        );

        expect(pins.map((pin) => pin.place)).toEqual(['Sample Park', undefined]);
    });

    it('lists an address two locations share once', () => {
        expect(mapServiceAt(HALL, { ...HALL, id: 'room' }).addresses).toHaveLength(1);
    });

    it('gives a service with no location empty lists', () => {
        expect(mapServiceAt()).toMatchObject({ addresses: [], pins: [] });
    });
});
