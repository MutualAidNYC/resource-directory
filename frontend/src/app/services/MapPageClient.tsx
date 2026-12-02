'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { MapContainer } from '@/components/map/MapContainer';
import { ServiceCard } from '@/components/services/ServiceCard';
import { CountLine } from '@/components/ui/CountLine';
import { Icon } from '@/components/ui/Icon';
import { NoMatchNote } from '@/components/ui/NoMatchNote';
import { Pagination, PerPage, paginate } from '@/components/ui/Pagination';
import { rememberOnDetailClick } from '@/lib/listUrl';
import { noMatchHelp, search, SERVICE_FIELDS } from '@/lib/search';
import type { Category, MapService } from '@/lib/types';
import { BAR, FRAME, PAGE, TEXT_BUTTON } from '@/lib/styles';

// The filter labels and fields: square, like the theme's fields. 16px, so phones don't zoom.
const LABEL = 'block text-[15px] font-semibold mb-1.5';
const FIELD = 'w-full border border-muted bg-card-bg px-3 py-2 text-base';

/**
 * The URL's params, which are also the page's state: `/services?category=Food&view=map`.
 * The category and area filters take several values (`?category=Food&category=Housing`).
 */
const KEYS = ['q', 'address', 'view', 'page', 'per'] as const;
const MULTI = ['category', 'community', 'area'] as const;
type State = Record<(typeof KEYS)[number], string> & Record<(typeof MULTI)[number], string[]>;

const urlFor = (state: State) => {
    const params = new URLSearchParams();
    for (const k of MULTI) for (const v of state[k]) params.append(k, v);
    for (const k of KEYS) if (state[k]) params.set(k, state[k]);
    const qs = params.toString();
    return qs ? `/services?${qs}` : '/services';
};

const fromParams = (params: URLSearchParams) =>
    ({
        ...Object.fromEntries(KEYS.map((k) => [k, params.get(k) ?? ''])),
        ...Object.fromEntries(MULTI.map((k) => [k, [...new Set(params.getAll(k))].filter(Boolean)])),
    }) as State;

/** The dropdowns, with their labels (also the chips' names). */
const FILTERS = [
    { key: 'category', label: 'Type of aid' },
    { key: 'community', label: 'Community focus' },
    // The panel spells out what "area" means; chips keep it short.
    { key: 'area', label: 'Area', field: 'Who it’s for (area)' },
    { key: 'address', label: 'Address' },
] as const;
const [CATEGORY, COMMUNITY, AREA, ADDRESS] = FILTERS;

/** Every filter cleared: "Clear all" and "Remove filters" both use it. */
const EMPTY = fromParams(new URLSearchParams());
const NO_FILTERS = Object.fromEntries(FILTERS.map((f) => [f.key, EMPTY[f.key]])) as Partial<State>;

/** A filter's values as a list: none, one (a dropdown) or several (the category filters). */
const values = (value: string | string[]) => (Array.isArray(value) ? value : value ? [value] : []);

// The Address filter's options. "Has an address" means a pin, the same test as the map.
const HAS_ADDRESS = 'Has an address';
const NO_ADDRESS = 'No address listed';

const resources = (n: number) => `${n.toLocaleString()} ${n === 1 ? 'resource' : 'resources'}`;

interface MapPageClientProps {
    services: MapService[];
    needCategories: Category[];
    communityCategories: Category[];
    serviceAreas: string[];
}

/**
 * The resources list with search and filters, or the same results on a map (the Map
 * tab). Everything is in the URL (?q=, ?category=, ?community=, ?area=, ?address=, ?view=map, and
 * the list's ?page= and ?per=), so a filtered list or map can be shared, and a back link
 * returns to the same page of results.
 */
export default function MapPageClient({
    services,
    needCategories,
    communityCategories,
    serviceAreas,
}: MapPageClientProps) {
    const searchParams = useSearchParams();
    const countRef = useRef<HTMLParagraphElement>(null);
    const chipsRef = useRef<HTMLDivElement>(null);
    const mapNoteRef = useRef<HTMLParagraphElement>(null);

    const [state, setState] = useState(() => fromParams(searchParams));
    const [highlightedId, setHighlightedId] = useState<string | null>(null);
    const [isFiltersOpen, setIsFiltersOpen] = useState(false);

    // An open filter box closes on Escape (focus goes back to its box if it was inside) or
    // a click outside it. A click, not a pointer press, so scrolling a phone doesn't close it.
    useEffect(() => {
        const close = (e: KeyboardEvent | MouseEvent) => {
            if (e instanceof KeyboardEvent && e.key !== 'Escape') return;
            const open = document.querySelectorAll<HTMLDetailsElement>(
                '#filters-panel details[open]',
            );
            for (const box of open) {
                if (e instanceof MouseEvent && box.contains(e.target as Node)) continue;
                const hadFocus = box.contains(document.activeElement);
                box.open = false;
                if (hadFocus) box.querySelector('summary')?.focus();
            }
        };
        document.addEventListener('keydown', close);
        document.addEventListener('click', close);
        return () => {
            document.removeEventListener('keydown', close);
            document.removeEventListener('click', close);
        };
    }, []);

    // Sync state when URL params change (e.g. header SearchBar navigation). Done
    // while rendering, not in an effect, so the page never renders with stale filters
    const [prevSearchParams, setPrevSearchParams] = useState(searchParams);
    if (searchParams !== prevSearchParams) {
        setPrevSearchParams(searchParams);
        setState(fromParams(searchParams));
    }

    /**
     * Change the state and put it in the URL, so filtered views are bookmarkable and
     * sharable. history.replaceState, not router.replace: the router would download the
     * page's data again on every change; Next still updates useSearchParams. A new search,
     * filter or page size starts at page 1; switching List/Map keeps the page.
     */
    const update = (changes: Partial<State>) => {
        const keepPage = 'page' in changes || 'view' in changes;
        const next = { ...state, page: keepPage ? state.page : '', ...changes };
        setState(next);
        window.history.replaceState(null, '', urlFor(next));
    };

    const showView = (view: '' | 'map') => {
        setHighlightedId(null);
        update({ view });
    };

    // The list filters as you type and the URL is already up to date, so submitting
    // (Enter, or the phone keyboard's Search key) only closes the keyboard on touch
    // screens, so the results show. On a desktop, focus stays in the search box.
    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (window.matchMedia('(pointer: coarse)').matches) {
            (document.activeElement as HTMLElement | null)?.blur();
        }
    };

    // A removed chip takes focus with it: once the page redraws, put it on the chip that
    // took its place (or the one before), so several can go in a row; on the count when
    // none are left.
    const clear = (changes: Partial<State>, chip = 0) => {
        update(changes);
        requestAnimationFrame(() => {
            const left = chipsRef.current?.querySelectorAll<HTMLElement>('[data-remove]') ?? [];
            (left[Math.min(chip, left.length - 1)] ?? countRef.current)?.focus();
        });
    };
    const clearAll = () => clear({ q: '', ...NO_FILTERS });

    // Filters first (pass/fail), then search (lib/search.ts): every word must match, best
    // matches first. Within a filter any value picked matches; filters combine.
    const filtered = useMemo(
        () =>
            services.filter(
                (service) =>
                    (!state.category.length ||
                        service.needFocus.some((c) => state.category.includes(c))) &&
                    (!state.community.length ||
                        service.communityFocus.some((c) => state.community.includes(c))) &&
                    (!state.area.length ||
                        service.service_areas.some((a) => state.area.includes(a))) &&
                    (!state.address ||
                        state.address ===
                            (service.latitude && service.longitude ? HAS_ADDRESS : NO_ADDRESS)),
            ),
        [services, state.category, state.community, state.area, state.address],
    );
    const matches = useMemo(() => search(filtered, state.q, SERVICE_FIELDS), [filtered, state.q]);

    const searched = state.q.trim();
    /** Each value picked, with its filter: one chip each. */
    const applied = FILTERS.flatMap((f) => values(state[f.key]).map((value) => ({ ...f, value })));

    // Nothing matches every word: a spelling fix, the resources matching some of the
    // words (shown instead), and how many match with no filters.
    const help = useMemo(() => {
        if (matches.length > 0 || !searched) return undefined;
        const inFilters = noMatchHelp(filtered, state.q, SERVICE_FIELDS);
        if (!applied.length) return { ...inFilters, withoutFilters: 0 };
        const all = noMatchHelp(services, state.q, SERVICE_FIELDS);
        return {
            ...inFilters,
            unmatched: all.unmatched,
            didYouMean: all.didYouMean,
            withoutFilters: search(services, state.q, SERVICE_FIELDS).length,
        };
    }, [matches, filtered, services, state.q, searched, applied.length]);
    const someWords = help !== undefined && help.someWords.length > 0;
    const filteredServices = someWords ? help.someWords : matches;

    // Get locations for map
    const mapLocations = useMemo(() => {
        const locations = filteredServices
            .filter((s) => s.latitude && s.longitude)
            .map((s) => ({
                id: s.id,
                name: s.name,
                latitude: s.latitude!,
                longitude: s.longitude!,
                orgName: s.organization_name,
                href: `/services/${s.id}`,
            }));

        // Add jitter for overlapping coordinates (exact matches)
        const locationMap = new Map<string, number>();
        const jitterDegrees = 0.00005; // ~5 meters

        return locations.map((loc) => {
            const key = `${loc.latitude},${loc.longitude}`;
            const count = locationMap.get(key) || 0;
            locationMap.set(key, count + 1);

            if (count > 0) {
                // Apply a spiral or simple offset based on index to separate them visually
                const angle = (count * Math.PI) / 4; // Spread them around
                const radius = jitterDegrees * Math.ceil(count / 8);
                return {
                    ...loc,
                    latitude: loc.latitude + Math.sin(angle) * radius,
                    longitude: loc.longitude + Math.cos(angle) * radius,
                };
            }
            return loc;
        });
    }, [filteredServices]);

    const isMap = state.view === 'map';
    const total = filteredServices.length;
    const unmapped = total - mapLocations.length;
    // The list is paged; the map shows every result.
    const { shown, page, pageCount, range, perPage } = paginate(
        filteredServices,
        state.page,
        state.per,
    );

    const countText =
        !isMap && pageCount > 1
            ? `Showing ${range} of ${resources(total)}${searched ? ` for “${searched}”` : ''}`
            : `${resources(total)} ${searched ? `for “${searched}”` : 'found'}`;
    // The note above the results isn't announced, so its gist is.
    const countStatus =
        (someWords ? 'No resources match every word. ' : '') +
        countText +
        (applied.length
            ? `, filtered by ${applied.map((f) => `${f.label}: ${f.value}`).join(', ')}`
            : '');

    /** Search for the suggested spelling; its button goes, so focus moves to the count. */
    const searchFor = (q: string) => {
        update({ q });
        requestAnimationFrame(() => countRef.current?.focus());
    };

    const searchInput = (id: string, className: string) => (
        <input
            id={id}
            type="text"
            value={state.q}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Search resources"
            className={className}
        />
    );

    /**
     * A category or area filter: a box that opens into checkboxes, so several can be picked. A
     * native disclosure (<details>), so keyboards and screen readers get it for free.
     */
    const multi = (
        filter: typeof CATEGORY | typeof COMMUNITY | typeof AREA,
        all: string,
        options: string[],
        help?: string,
    ) => {
        const picked = state[filter.key];
        const name = 'field' in filter ? filter.field : filter.label;
        const helpId = `filter-${filter.key}-help`;
        return (
            <div className="mb-6">
                {/* The summary says it too, so the name a screen reader hears includes it. */}
                <span className={LABEL} aria-hidden="true">
                    {name}
                </span>
                <details className="group">
                    <summary
                        aria-describedby={help ? helpId : undefined}
                        className={`${FIELD} flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden`}
                    >
                        <span className="sr-only">{name}: </span>
                        <span className="min-w-0 flex-1 truncate">
                            {picked.length > 1 ? `${picked.length} selected` : (picked[0] ?? all)}
                        </span>
                        <Icon
                            name="chevron-down"
                            className="w-4 h-4 shrink-0 text-secondary group-open:rotate-180"
                        />
                    </summary>
                    <fieldset className="border border-t-0 border-muted bg-card-bg px-3 py-1">
                        <legend className="sr-only">{name}</legend>
                        {options.map((option) => (
                            <label
                                key={option}
                                className="flex cursor-pointer items-start gap-2 py-1.5"
                            >
                                <input
                                    type="checkbox"
                                    checked={picked.includes(option)}
                                    onChange={(e) =>
                                        update({
                                            [filter.key]: e.target.checked
                                                ? [...picked, option]
                                                : picked.filter((v) => v !== option),
                                        } as Partial<State>)
                                    }
                                    className="mt-0.5 size-4.5 shrink-0 accent-secondary"
                                />
                                {option}
                            </label>
                        ))}
                    </fieldset>
                </details>
                {help && (
                    <p id={helpId} className="mt-1 text-sm leading-tight">
                        {help}
                    </p>
                )}
            </div>
        );
    };

    const select = (
        filter: typeof ADDRESS,
        all: string,
        options: string[],
        help: string,
    ) => (
        <div className="mb-6 last:mb-0">
            <label htmlFor={`filter-${filter.key}`} className={LABEL}>
                {filter.label}
            </label>
            {/* The browser's arrow swapped for the checkbox boxes' chevron, so all match. */}
            <div className="relative">
                <select
                    id={`filter-${filter.key}`}
                    aria-describedby={`filter-${filter.key}-help`}
                    value={state[filter.key]}
                    onChange={(e) => update({ [filter.key]: e.target.value })}
                    className={`${FIELD} cursor-pointer appearance-none pr-9 leading-6`}
                >
                    <option value="">{all}</option>
                    {options.map((option) => (
                        <option key={option} value={option}>
                            {option}
                        </option>
                    ))}
                </select>
                <Icon
                    name="chevron-down"
                    className="pointer-events-none absolute right-3 top-1/2 w-4 h-4 -translate-y-1/2 text-secondary"
                />
            </div>
            <p id={`filter-${filter.key}-help`} className="mt-1 text-sm leading-tight">
                {help}
            </p>
        </div>
    );

    return (
        <div
            className={`${PAGE} pt-10 pb-16`}
            // So "Back to all resources" on a resource opened from here returns to this
            // search and these filters (the cards and the map's popups).
            onClickCapture={rememberOnDetailClick('/services')}
        >
            <div className={`${BAR} mb-4`} />
            <h1 className="mb-6">Resources</h1>

            {/* Phones: search on its own, then the Filters button for the dropdowns. */}
            <div className="md:hidden mb-4 bg-section-alt p-3">
                <form role="search" onSubmit={handleSearchSubmit}>
                    <label htmlFor="search-resources-phone" className="sr-only">
                        Search resources
                    </label>
                    {searchInput(
                        'search-resources-phone',
                        'w-full rounded-full border border-muted bg-card-bg px-4 py-2.5 text-base',
                    )}
                </form>
                <button
                    onClick={() => setIsFiltersOpen(!isFiltersOpen)}
                    aria-expanded={isFiltersOpen}
                    aria-controls="filters-panel"
                    className="mt-2.5 inline-flex items-center gap-2 px-3.5 py-2 border border-muted bg-card-bg"
                >
                    <Icon name="filter" className="w-4 h-4 shrink-0" />
                    {isFiltersOpen ? 'Hide filters' : 'Filters'}
                    {/* As text, so it doesn't rely on color. */}
                    {applied.length > 0 && ` (${applied.length})`}
                </button>
            </div>

            <div className="md:grid md:grid-cols-[16rem_minmax(0,1fr)] md:gap-8 md:items-start">
                <div
                    id="filters-panel"
                    className={`${isFiltersOpen ? 'block' : 'hidden'} md:block mb-4 md:mb-0 bg-section-alt p-5 md:sticky md:top-4 md:max-h-[calc(100vh-2rem)] md:overflow-y-auto`}
                >
                    <h2 className="text-xl mb-4">Filters</h2>
                    <form
                        role="search"
                        onSubmit={handleSearchSubmit}
                        className="hidden md:block mb-6"
                    >
                        <label htmlFor="search-resources" className={LABEL}>
                            Search
                        </label>
                        {searchInput('search-resources', FIELD)}
                    </form>
                    {multi(
                        CATEGORY,
                        'All types',
                        needCategories.map((c) => c.name),
                    )}
                    {multi(
                        COMMUNITY,
                        'All communities',
                        communityCategories.map((c) => c.name),
                    )}
                    {serviceAreas.length > 0 &&
                        multi(
                            AREA,
                            'All areas',
                            serviceAreas,
                            'Where a resource is offered, not where it is located.',
                        )}
                    {select(
                        ADDRESS,
                        'All resources',
                        [HAS_ADDRESS, NO_ADDRESS],
                        'Resources like hotlines and online programs have no address.',
                    )}
                </div>

                <section aria-labelledby="results-heading" className="min-w-0">
                    <h2 id="results-heading" className="sr-only">
                        Results
                    </h2>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                        <CountLine ref={countRef} text={countText} status={countStatus} />
                        <div className="ml-auto flex flex-wrap items-center gap-x-6 gap-y-3">
                            {/* The map shows every result, so no page size there. */}
                            {!isMap && (
                                <PerPage
                                    total={total}
                                    per={perPage}
                                    onPer={(per) => update({ per })}
                                />
                            )}
                            <div
                                role="group"
                                aria-label="Show results as"
                                className="flex border border-muted bg-card-bg"
                            >
                                {(['', 'map'] as const).map((view) => (
                                    <button
                                        key={view}
                                        onClick={() => showView(view)}
                                        aria-pressed={isMap === (view === 'map')}
                                        className={`px-4.5 py-2 font-semibold ${isMap === (view === 'map') ? 'bg-secondary text-white' : 'text-secondary'}`}
                                    >
                                        {view ? 'Map' : 'List'}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {(applied.length > 0 || searched) && (
                        <div
                            ref={chipsRef}
                            role="group"
                            aria-label="Applied search and filters"
                            className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2"
                        >
                            {applied.map((f, i) => {
                                const now = state[f.key];
                                return (
                                    <Chip
                                        key={`${f.key}:${f.value}`}
                                        label={`${f.label}: ${f.value}`}
                                        onRemove={() =>
                                            clear(
                                                {
                                                    [f.key]: Array.isArray(now)
                                                        ? now.filter((v) => v !== f.value)
                                                        : '',
                                                } as Partial<State>,
                                                i,
                                            )
                                        }
                                    />
                                );
                            })}
                            {searched && (
                                <Chip
                                    label={`Search: “${searched}”`}
                                    onRemove={() => clear({ q: '' }, applied.length)}
                                />
                            )}
                            <button type="button" onClick={clearAll} className={TEXT_BUTTON}>
                                Clear all
                            </button>
                        </div>
                    )}

                    {help && (
                        <NoMatchNote
                            things="resources"
                            searched={searched}
                            unmatched={help.unmatched}
                            didYouMean={help.didYouMean}
                            someWords={someWords}
                            onSearch={searchFor}
                            withoutFilters={
                                help.withoutFilters > 0
                                    ? {
                                          count: resources(help.withoutFilters),
                                          onClick: () => {
                                              update(NO_FILTERS);
                                              requestAnimationFrame(() =>
                                                  countRef.current?.focus(),
                                              );
                                          },
                                      }
                                    : undefined
                            }
                        />
                    )}

                    {isMap ? (
                        <>
                            <p ref={mapNoteRef} tabIndex={-1} className="mb-3">
                                Map showing {resources(mapLocations.length)}.
                                {unmapped > 0 &&
                                    ` ${unmapped.toLocaleString()} ${unmapped === 1 ? 'other has' : 'others have'} no address listed.`}
                            </p>
                            <div className={`h-[520px] md:h-[620px] ${FRAME}`}>
                                <MapContainer
                                    locations={mapLocations}
                                    highlightedId={highlightedId}
                                    showLocateButton
                                    onUseList={() => showView('')}
                                />
                            </div>
                        </>
                    ) : total > 0 ? (
                        <>
                            <ResourceGrid
                                services={shown}
                                onViewOnMap={(id) => {
                                    update({ view: 'map' });
                                    setHighlightedId(id);
                                    // The button is gone with the list: focus (and scroll) to the map's note.
                                    requestAnimationFrame(() => mapNoteRef.current?.focus());
                                }}
                            />
                            <Pagination
                                page={page}
                                pageCount={pageCount}
                                href={(page) => urlFor({ ...state, page, per: perPage })}
                                onPage={(page) => {
                                    update({ page, per: perPage });
                                    // The links are gone with the page: focus (and scroll) to "Showing x–y of n".
                                    requestAnimationFrame(() => countRef.current?.focus());
                                }}
                            />
                        </>
                    ) : (
                        <div className="py-10 text-center">
                            <p>Try another word{applied.length > 0 && ' or fewer filters'}.</p>
                            <button
                                type="button"
                                onClick={clearAll}
                                className="btn btn-secondary mt-3"
                            >
                                Clear all
                            </button>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

/** An applied filter or search, with a button that removes it. */
function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
    return (
        <span className="inline-flex items-center gap-1 rounded-full border border-muted bg-card-bg py-px pr-px pl-3 text-[15px] font-semibold text-secondary">
            {label}
            <button
                type="button"
                data-remove
                onClick={onRemove}
                aria-label={`Remove ${label}`}
                className="w-7 h-7 rounded-full text-sm hover:bg-highlight-alt-border"
            >
                ✕
            </button>
        </span>
    );
}

interface ResourceGridProps {
    services: MapService[];
    /** Shows "View on map" on cards with a pin; left out before JavaScript runs. */
    onViewOnMap?: (id: string) => void;
}

/** The cards: two equal columns only when each card gets at least 20rem, otherwise one. */
export function ResourceGrid({ services, onViewOnMap }: ResourceGridProps) {
    return (
        <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))]">
            {services.map((service) => (
                <ServiceCard
                    key={service.id}
                    id={service.id}
                    name={service.name}
                    description={service.description}
                    url={service.url}
                    address={service.address}
                    organizationName={service.organization_name}
                    needFocus={service.needFocus}
                    communityFocus={service.communityFocus}
                    // Only with a pin to go to: a location can have an address but no coordinates.
                    onViewOnMap={
                        onViewOnMap && service.latitude != null && service.longitude != null
                            ? () => onViewOnMap(service.id)
                            : undefined
                    }
                />
            ))}
        </div>
    );
}
