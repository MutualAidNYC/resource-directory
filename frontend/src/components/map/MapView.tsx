'use client';

import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { TITLE_LINK } from '@/lib/styles';
import { site } from '@/site.config';

// MapLibre runs its worker from a separate file; this lets Next.js bundle it
// as a hashed asset.
maplibregl.setWorkerUrl(
    new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString(),
);

/** One pin. Every map on the site passes these (via MapContainer). */
export interface MapLocation {
    /** What `highlightedId` matches: a service's pins all have its id. */
    id: string;
    /** The popup's title (the link, when there's an `href`). */
    name: string;
    latitude: number;
    longitude: number;
    /** The popup's second line: the service's organization. */
    orgName?: string;
    /** The popup's third line: this pin's location name. */
    place?: string;
    /** The popup's last line: this pin's address. */
    address?: string;
    /** The popup links here; no link without it. */
    href?: string;
}

interface MapViewProps {
    locations: MapLocation[];
    /** The service whose pins are highlighted ("View on map"). */
    highlightedId?: string | null;
    /**
     * Add MapLibre's "Show my location on the map" button (the /services map only). The
     * browser asks for the location only when it's pressed; the location stays in the
     * browser and isn't tracked as the visitor moves.
     */
    showLocateButton?: boolean;
    /**
     * Without WebGL, or when the basemap fails, shows a "Use the list" button that calls this
     * (the /services map).
     */
    onUseList?: () => void;
}

/** Past this zoom pins never cluster, so "View on map" zooms beyond it to show a single pin. */
const CLUSTER_MAX_ZOOM = 14;

/**
 * Basemap style. Defaults to OpenFreeMap "positron" (muted, so the pins stand out) — a free, open vector
 * basemap built from OpenStreetMap data with no API key, no registration,
 * no user tracking, and no request limits.
 *
 * OpenFreeMap can also be self-hosted; set NEXT_PUBLIC_BASEMAP_STYLE_URL to
 * point at our own instance (or an alternative style) without a code change.
 */
const BASEMAP_STYLE_URL =
    process.env.NEXT_PUBLIC_BASEMAP_STYLE_URL || 'https://tiles.openfreemap.org/styles/positron';

/** Escape text for the popup's HTML, which is built from Airtable data. */
function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * MapLibre needs WebGL2. Without it the Map constructor throws, which would
 * take the whole page down, so check first.
 */
function supportsWebGL2(): boolean {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return gl !== null;
}

/**
 * Build a GeoJSON FeatureCollection from locations.
 */
function toGeoJSON(locations: MapLocation[]): GeoJSON.FeatureCollection {
    return {
        type: 'FeatureCollection',
        features: locations.map((loc) => ({
            type: 'Feature' as const,
            geometry: {
                type: 'Point' as const,
                coordinates: [loc.longitude, loc.latitude],
            },
            properties: loc,
        })),
    };
}

/** One service in a popup: its title (a link when there's an href), organization, location name and address. */
function popupEntry(props: MapLocation): string {
    const name = escapeHtml(props.name);
    const title = props.href
        ? `<a href="${escapeHtml(props.href)}" class="popup-title ${TITLE_LINK}">${name}</a>`
        : `<p class="popup-title text-tertiary">${name}</p>`;
    const org = props.orgName ? `<p class="popup-org">${escapeHtml(props.orgName)}</p>` : '';
    const place = props.place ? `<p>${escapeHtml(props.place)}</p>` : '';
    const address = props.address ? `<p>${escapeHtml(props.address)}</p>` : '';
    return title + org + place + address;
}

/** Zoom the map to show every location. */
function fitToLocations(
    map: maplibregl.Map,
    locations: MapLocation[],
    options: maplibregl.FitBoundsOptions = { maxZoom: 14 },
) {
    if (locations.length === 0) return;
    const bounds = new maplibregl.LngLatBounds();
    locations.forEach((loc) => bounds.extend([loc.longitude, loc.latitude]));
    // More at the bottom, so the attribution doesn't cover a pin on the small maps.
    const padding = { top: 50, left: 50, right: 50, bottom: 85 };
    map.fitBounds(bounds, { padding, ...options });
}

/**
 * Highlight a service's pins and zoom to fit them (past the clusters, for one pin). With no
 * id, or none of its pins among the locations, zoom to show every location.
 */
function showPins(map: maplibregl.Map, id: string | null | undefined, locations: MapLocation[]) {
    const pins = locations.filter((l) => l.id === id);
    (map.getSource('pin-highlight') as maplibregl.GeoJSONSource).setData(toGeoJSON(pins));
    if (pins.length === 0) fitToLocations(map, locations);
    else fitToLocations(map, pins, { maxZoom: CLUSTER_MAX_ZOOM + 1.5, duration: 800 });
}

/**
 * Keyboard and screen reader access to the pins, which are only drawn on the canvas: an
 * invisible button over each pin and cluster on screen. They're one Tab stop, with arrow keys
 * between them, west to east. Pressing one clicks the map there, so the layers' click handlers
 * do the rest. The mouse goes through them to the canvas.
 */
function addPinButtons(map: maplibregl.Map, layers: string[]) {
    let markers: maplibregl.Marker[] = [];

    // Idle: the map has stopped moving and its pins are drawn.
    map.on('idle', () => {
        const spots: { at: maplibregl.Point; labels: Set<string> }[] = [];
        for (const { geometry, properties } of map.queryRenderedFeatures({ layers })) {
            const at = map.project((geometry as GeoJSON.Point).coordinates as [number, number]);
            const label = properties.point_count
                ? `${properties.point_count} locations, zoom in`
                : [properties.name, properties.place, properties.address]
                      .filter(Boolean)
                      .join(', ');
            // Pins at one address share a button, as they share a popup.
            const spot = spots.find((s) => s.at.dist(at) < 2);
            if (spot) spot.labels.add(label);
            else spots.push({ at, labels: new Set([label]) });
        }
        spots.sort((a, b) => a.at.x - b.at.x);

        const focused = markers.find((m) => m.getElement() === document.activeElement);
        markers.forEach((m) => m.remove());
        const buttons = spots.map(({ labels }, i) => {
            const button = document.createElement('button');
            button.className = 'pointer-events-none w-8 h-8 rounded-full';
            button.ariaLabel = [...labels].join('; ');
            button.tabIndex = -1;
            button.onclick = (e) => {
                e.stopPropagation(); // the map would read this as a second click
                const { left, top, width, height } = button.getBoundingClientRect();
                const center = { clientX: left + width / 2, clientY: top + height / 2 };
                map.fire(
                    new maplibregl.MapMouseEvent('click', map, new MouseEvent('click', center)),
                );
            };
            button.onkeydown = (e) => {
                const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
                // Alt or Cmd with an arrow is the browser's Back and Forward.
                if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
                e.preventDefault();
                e.stopPropagation(); // the map would pan
                const next = buttons[i + step];
                if (!next) return;
                button.tabIndex = -1;
                next.tabIndex = 0;
                next.focus();
            };
            return button;
        });
        markers = spots.map(({ at }, i) =>
            new maplibregl.Marker({ element: buttons[i] }).setLngLat(map.unproject(at)).addTo(map),
        );
        if (buttons.length === 0) {
            if (focused) map.getCanvas().focus();
            return;
        }

        // Keep the focus where it was: on the same pin, or the nearest when a cluster opened.
        const from = focused && map.project(focused.getLngLat());
        const distances = spots.map((s) => (from ? s.at.dist(from) : 0));
        const current = buttons[distances.indexOf(Math.min(...distances))];
        current.tabIndex = 0;
        if (focused) current.focus();
    });
}

/**
 * Interactive map using MapLibre GL. Pins are circle layers on the WebGL canvas (not DOM
 * elements), so they move in sync with the map; nearby pins cluster into a count.
 * MapLibre's flyTo/easeTo already jump instead of animating under prefers-reduced-motion.
 */
export default function MapView({
    locations,
    highlightedId,
    showLocateButton,
    onUseList,
}: MapViewProps) {
    const mapContainer = useRef<HTMLDivElement>(null);
    const mapRef = useRef<maplibregl.Map | null>(null);
    const popupRef = useRef<maplibregl.Popup | null>(null);
    // The latest pins, for when the map finishes loading.
    const locationsRef = useRef(locations);
    const highlightedIdRef = useRef(highlightedId);
    const [canRender] = useState(supportsWebGL2);
    // The basemap's style didn't load (OpenFreeMap down or blocked): 'load' never fires, so
    // there would be no pins, only an empty frame.
    const [styleFailed, setStyleFailed] = useState(false);

    // Initialize map once; pin changes go through setData below, not a new map.
    useEffect(() => {
        if (!canRender || !mapContainer.current) return;

        const map = new maplibregl.Map({
            container: mapContainer.current,
            style: BASEMAP_STYLE_URL,
            center: site.map.center,
            zoom: site.map.zoom,
            locale: {
                'GeolocateControl.FindMyLocation': 'Show my location on the map',
                'Map.Title': 'Map. Tab to its pins, then use the arrow keys to move between them.',
            },
        });

        map.addControl(new maplibregl.NavigationControl(), 'top-right');
        // Defaults: one position per press, no tracking, accuracy circle on.
        if (showLocateButton) map.addControl(new maplibregl.GeolocateControl({}), 'top-right');
        mapRef.current = map;

        // An error before the style is parsed means the style itself failed. Tile and sprite
        // errors come after, and the map still works without them.
        const onStyleError = () => setStyleFailed(true);
        map.on('error', onStyleError);
        map.once('styledata', () => map.off('error', onStyleError));

        map.on('load', () => {
            map.addSource('pins', {
                type: 'geojson',
                data: toGeoJSON(locationsRef.current),
                cluster: true,
                clusterRadius: 40,
                clusterMaxZoom: CLUSTER_MAX_ZOOM,
            });
            map.addLayer({
                id: 'clusters',
                type: 'circle',
                source: 'pins',
                filter: ['has', 'point_count'],
                paint: {
                    'circle-color': '#204045',
                    'circle-radius': ['step', ['get', 'point_count'], 14, 10, 18, 30, 24],
                    'circle-stroke-width': 3,
                    'circle-stroke-color': '#ffffff',
                },
            });
            map.addLayer({
                id: 'cluster-count',
                type: 'symbol',
                source: 'pins',
                filter: ['has', 'point_count'],
                layout: {
                    'text-field': ['get', 'point_count_abbreviated'],
                    'text-font': ['Noto Sans Bold'],
                    'text-size': 13,
                },
                paint: { 'text-color': '#ffffff' },
            });
            map.addLayer({
                id: 'pins-layer',
                type: 'circle',
                source: 'pins',
                filter: ['!', ['has', 'point_count']],
                paint: {
                    'circle-color': '#8f2d24',
                    'circle-radius': 8,
                    'circle-stroke-width': 2,
                    'circle-stroke-color': '#ffffff',
                },
            });
            // Brand yellow, with a teal edge so it shows on the basemap.
            map.addSource('pin-highlight', { type: 'geojson', data: toGeoJSON([]) });
            map.addLayer({
                id: 'pin-highlight-layer',
                type: 'circle',
                source: 'pin-highlight',
                paint: {
                    'circle-color': '#f7cf56',
                    'circle-radius': 12,
                    'circle-stroke-width': 3,
                    'circle-stroke-color': '#204045',
                },
            });

            // A cluster opens up to the zoom where it splits.
            map.on('click', 'clusters', async (e) => {
                const feature = e.features?.[0];
                if (!feature) return;
                // A highlighted pin can sit on a cluster: its popup opens instead.
                if (map.queryRenderedFeatures(e.point, { layers: ['pin-highlight-layer'] }).length)
                    return;
                const source = map.getSource('pins') as maplibregl.GeoJSONSource;
                const zoom = await source.getClusterExpansionZoom(feature.properties.cluster_id);
                map.easeTo({
                    center: (feature.geometry as GeoJSON.Point).coordinates as [number, number],
                    zoom,
                });
            });

            // Several services can share an address, so one pin may hide others: the popup
            // lists every pin under the click. A GeoJSON source can return a pin twice (once
            // per tile), and a highlighted pin is in both layers, so drop repeats.
            map.on('click', ['pins-layer', 'pin-highlight-layer'], (e) => {
                const feature = e.features?.[0];
                if (!feature) return;
                const coords = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
                const entries = [
                    ...new Set(e.features!.map((f) => popupEntry(f.properties as MapLocation))),
                ];
                const html =
                    entries.length === 1
                        ? entries[0]
                        : `<ul role="list" class="popup-list">${entries.map((x) => `<li>${x}</li>`).join('')}</ul>`;

                popupRef.current?.remove();
                const opener = document.activeElement as HTMLElement; // the popup takes the focus
                popupRef.current = new maplibregl.Popup({ offset: 10 })
                    .setLngLat(coords)
                    .setHTML(`<div class="popup-content">${html}</div>`)
                    .addTo(map);
                popupRef.current.on('close', () => {
                    if (document.activeElement !== document.body) return;
                    // The pin's button is replaced whenever the map redraws.
                    const target = opener.isConnected ? opener : map.getCanvas();
                    target.focus({ preventScroll: true });
                });
            });

            // One listener for all three: they overlap, and leaving one can still be on another.
            const clickable = ['pins-layer', 'clusters', 'pin-highlight-layer'];
            map.on('mouseenter', clickable, () => {
                map.getCanvas().style.cursor = 'pointer';
            });
            map.on('mouseleave', clickable, () => {
                map.getCanvas().style.cursor = '';
            });
            addPinButtons(map, clickable);

            // Opened from "View on map": go to its pins; otherwise show them all.
            showPins(map, highlightedIdRef.current, locationsRef.current);
        });

        return () => {
            map.remove();
            mapRef.current = null;
        };
    }, [canRender, showLocateButton]);

    // New pins (search or filters): swap the data and zoom to fit (or to the highlighted
    // pins), keeping the map.
    useEffect(() => {
        locationsRef.current = locations;
        const map = mapRef.current;
        const pins = map?.getSource('pins') as maplibregl.GeoJSONSource | undefined;
        if (!map || !pins) return; // not loaded yet: the load handler reads locationsRef
        pins.setData(toGeoJSON(locations));
        // Its service may be filtered out now.
        popupRef.current?.remove();
        // Zoom once typing pauses, so the map doesn't jump and reload tiles on every letter.
        const timer = setTimeout(() => showPins(map, highlightedIdRef.current, locations), 500);
        return () => clearTimeout(timer);
    }, [locations]);

    // "View on map" on another service while the map is open.
    useEffect(() => {
        highlightedIdRef.current = highlightedId;
        const map = mapRef.current;
        if (!map?.getSource('pin-highlight')) return; // not loaded yet: the load handler does it
        showPins(map, highlightedId, locationsRef.current);
    }, [highlightedId]);

    // Keyed, so React replaces the map's div (and the canvas MapLibre put in it) instead of
    // reusing it for this one.
    if (!canRender || styleFailed) {
        return (
            <div
                key="fallback"
                className="w-full h-full bg-section-alt flex flex-col items-center justify-center p-4 text-center"
            >
                <p className="text-muted">
                    {canRender ? 'The map didn’t load.' : 'This browser can’t show the map.'}
                </p>
                {onUseList && (
                    <button type="button" onClick={onUseList} className="btn btn-secondary mt-4">
                        Use the list
                    </button>
                )}
            </div>
        );
    }

    return <div key="map" ref={mapContainer} className="w-full h-full" />;
}
