/**
 * The site's data, read from disk when the site builds (static export: nothing
 * is fetched at runtime). Server-only: pages call these, then pass plain data
 * to client components.
 *
 * Two files, both written by `python build_dataset.py` (repo root):
 * - api/download.json: every published HSDS record (organizations, services, categories…)
 * - site-data/map.json: the site's own data (search fields, areas)
 *
 * They're read from the build's output folder, `SITE_DATA_DIR` (default `../dist`).
 * Missing files fail the site build, so it never quietly builds from the wrong data.
 */
import fs from 'node:fs';
import path from 'node:path';
import { site } from '@/site.config';
import { addCategories } from './categories';
import { compareNames } from './format';
import { addLocations } from './locations';
import type {
    Download,
    MapData,
    MapService,
    Organization,
    OrganizationListItem,
    Service,
} from './types';

function dataFiles(): { download: string; map: string } {
    const dir = path.resolve(process.cwd(), process.env.SITE_DATA_DIR || '../dist');
    return {
        download: path.join(dir, 'api', 'download.json'),
        map: path.join(dir, 'site-data', 'map.json'),
    };
}

const HOW_TO_FIX =
    'From the repo root, run `python build_dataset.py`, or download production data with `bash worker/scripts/fetch-data.sh`.';

function readJson<T>(file: string): T {
    let text: string;
    try {
        text = fs.readFileSync(file, 'utf8');
    } catch (e) {
        throw new Error(`Site data not found: ${file}. ${HOW_TO_FIX}`, { cause: e });
    }
    return JSON.parse(text) as T;
}

interface SiteData {
    download: Download;
    map: MapData;
    servicesById: Map<string, Service>;
    organizationsById: Map<string, Organization>;
    mapById: Map<string, MapService>;
}

let cached: SiteData | undefined;

/** Both files, read once per build process. */
function siteData(): SiteData {
    if (!cached) {
        const files = dataFiles();
        const download = readJson<Download>(files.download);
        const map = readJson<MapData>(files.map);
        const servicesById = new Map(download.services.map((s) => [s.id, s]));
        for (const s of map.services) s.assured_date = servicesById.get(s.id)?.assured_date;
        addCategories(map, download, site.categories);
        addLocations(map, download.services);
        // The list and its sort rely on name order, which an older build's data may not have.
        map.services.sort((a, b) => compareNames(a.name, b.name));
        cached = {
            download,
            map,
            servicesById,
            organizationsById: new Map(download.organizations.map((o) => [o.id, o])),
            mapById: new Map(map.services.map((s) => [s.id, s])),
        };
    }
    return cached;
}

/** Every published service for the map and search, plus the filter values. */
export function getMapData(): MapData {
    return siteData().map;
}

/** One service's map entry: its categories, addresses, pins and search fields. */
export function getMapService(id: string): MapService | undefined {
    return siteData().mapById.get(id);
}

export function serviceIds(): string[] {
    return siteData().download.services.map((s) => s.id);
}

export function getService(id: string): Service | undefined {
    return siteData().servicesById.get(id);
}

export function organizationIds(): string[] {
    return siteData().download.organizations.map((o) => o.id);
}

export function getOrganization(id: string): Organization | undefined {
    return siteData().organizationsById.get(id);
}

/** Every published organization with its number of services, sorted by name ignoring case. */
export function listOrganizations(): OrganizationListItem[] {
    const { download } = siteData();
    const counts = new Map<string, number>();
    for (const s of download.services) {
        if (s.organization_id)
            counts.set(s.organization_id, (counts.get(s.organization_id) ?? 0) + 1);
    }
    return download.organizations
        .map((o) => ({ ...o, service_count: counts.get(o.id) ?? 0 }))
        .sort((a, b) => compareNames(a.name, b.name));
}

/** An organization's published services, sorted by name ignoring case. */
export function servicesOf(organizationId: string): Service[] {
    return siteData()
        .download.services.filter((s) => s.organization_id === organizationId)
        .sort((a, b) => compareNames(a.name, b.name));
}

/** How many services and organizations are published. */
export function counts(): { services: number; organizations: number } {
    const { download } = siteData();
    return { services: download.services.length, organizations: download.organizations.length };
}
