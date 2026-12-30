/** The visitor's list, as kept in the browser tab's storage. */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'my-list';
const EMPTY = { ids: [], name: '', contactOnly: false };

let storage: Map<string, string>;
const saved = () => JSON.parse(storage.get(KEY)!);
/** The module as a newly loaded page has it: it reads storage once. */
const load = () => {
    vi.resetModules();
    return import('@/lib/savedList');
};

beforeEach(() => {
    storage = new Map();
    vi.stubGlobal('sessionStorage', {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
    });
});

describe('saved list', () => {
    it('adds services in order, and removes one that is on it', async () => {
        const { toggleService } = await load();
        for (const id of ['b', 'a', 'c', 'a']) toggleService(id);
        expect(saved().ids).toEqual(['b', 'c']);
    });

    it('keeps the list and its settings when the page reloads', async () => {
        const first = await load();
        first.toggleService('a');
        first.updateList({ name: 'Food', contactOnly: true });
        (await load()).toggleService('b');
        expect(saved()).toEqual({ ids: ['a', 'b'], name: 'Food', contactOnly: true });
    });

    it('clears everything', async () => {
        const { clearList, toggleService, updateList } = await load();
        toggleService('a');
        updateList({ name: 'Food' });
        clearList();
        expect(saved()).toEqual(EMPTY);
    });

    it.each(['not json', '{"ids":"a"}'])('starts empty when storage has %s', async (junk) => {
        storage.set(KEY, junk);
        (await load()).toggleService('a');
        expect(saved()).toEqual({ ...EMPTY, ids: ['a'] });
    });

    it('works when storage is blocked', async () => {
        const blocked = () => {
            throw new Error('blocked');
        };
        vi.stubGlobal('sessionStorage', { getItem: blocked, setItem: blocked });
        const { toggleService } = await load();
        expect(() => toggleService('a')).not.toThrow();
    });
});
