import { useSyncExternalStore } from 'react';

/** The visitor's own list of services. */
export interface SavedList {
    ids: readonly string[];
    /** Its title when shared, printed or downloaded; empty if they didn't name it. */
    name: string;
    /** Labels of the `DETAILS` left out of the page and what's made from it. */
    hidden: readonly string[];
}

const KEY = 'my-list';

const EMPTY: SavedList = { ids: [], name: '', hidden: [] };

let current: SavedList | undefined;
const listeners = new Set<() => void>();

function stored(): SavedList {
    try {
        const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
        if (Array.isArray(saved?.ids)) return { ...EMPTY, ...saved };
    } catch {
        // Storage blocked or unreadable: start empty.
    }
    return EMPTY;
}

/** The list now. Browser only. */
function getList(): SavedList {
    return (current ??= stored());
}

export function updateList(change: Partial<SavedList>) {
    current = { ...getList(), ...change };
    try {
        sessionStorage.setItem(KEY, JSON.stringify(current));
    } catch {
        // Storage blocked: the list lasts until the page reloads.
    }
    listeners.forEach((listener) => listener());
}

/** Adds the service, or removes it if it's on the list. */
export function toggleService(id: string) {
    const { ids } = getList();
    updateList({ ids: ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id] });
}

export const clearList = () => updateList(EMPTY);

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/**
 * The visitor's list, kept in this browser tab only and never sent anywhere. Undefined in
 * the static page, until the browser reads it.
 */
export function useSavedList(): SavedList | undefined {
    return useSyncExternalStore(subscribe, getList, () => undefined);
}
