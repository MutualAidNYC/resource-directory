/**
 * Search, shared by the resources page, the groups page and the API Worker's lists.
 * On the site it runs in the browser. `noMatchHelp` (a spelling fix, and what matches
 * some of the words) is the site's only: the API's `search` means every word.
 *
 * `search(records, query, fields)` returns the records that match every word of
 * the query, best matches first. Words match at the start of a word, so "hous"
 * finds "housing" and "aid" doesn't find "said". A word also matches its singular
 * or plural as a whole word (`singular`): "pantries" finds "pantry", "child" finds
 * "children". And it finds its synonyms as whole words (`src/search-synonyms.json`):
 * "lawyer" finds "attorney". Records are ranked by, in order:
 *   1. score: each word scores the weight of the best field it matches
 *   2. how many words match a whole word or its plural ("aid" over "AIDS"), not
 *      a synonym, so what was typed comes first
 *   3. the query as typed found in the first field (the name: "mental health")
 *   4. how many fields the words are found in
 *   5. the records' own order (both the site and the API pass them by name)
 *
 * Text is normalized the same way on both sides: lowercase, accents removed
 * ("café" → "cafe"), apostrophes dropped ("women's" → "womens"), other punctuation
 * treated as a space.
 */
import SEARCH_SYNONYMS from '../search-synonyms.json';
import type { MapService, Organization } from './types';

export interface SearchField<T> {
    /** The field's text; a list is searched as one text. */
    get: (record: T) => string | readonly string[] | undefined | null;
    weight: number;
}

/**
 * The map data's fields that resources are searched on. The build sends the API's
 * search only these (SEARCH_FIELDS in static_build/worker_data.py; a test checks),
 * so SERVICE_FIELDS can't read a field without it being listed here.
 */
export const SERVICE_SEARCH_KEYS = [
    'id',
    'name',
    'description',
    'address',
    'needFocus',
    'communityFocus',
    'organization_name',
    'service_areas',
] as const;

export type ServiceSearchRecord = Pick<MapService, (typeof SERVICE_SEARCH_KEYS)[number]>;

/** Resources (the map data): name, then categories and group, then places, then description. */
export const SERVICE_FIELDS: readonly SearchField<ServiceSearchRecord>[] = [
    { get: (s) => s.name, weight: 4 },
    { get: (s) => [...s.needFocus, ...s.communityFocus], weight: 3 },
    { get: (s) => s.organization_name, weight: 3 },
    { get: (s) => s.address, weight: 2 },
    { get: (s) => s.service_areas, weight: 2 },
    { get: (s) => s.description, weight: 1 },
];

/** Groups: name, then description. */
export const ORGANIZATION_FIELDS: readonly SearchField<Organization>[] = [
    { get: (o) => o.name, weight: 4 },
    { get: (o) => o.description, weight: 1 },
];

/** Words too common to narrow a search. */
const STOP_WORDS = new Set([
    'in',
    'the',
    'a',
    'an',
    'and',
    'or',
    'for',
    'of',
    'to',
    'at',
    'on',
    'near',
    'by',
    'with',
    'i',
    'me',
    'my',
]);

/** Lowercase, no accents, apostrophes dropped, other punctuation as spaces. */
export function normalize(text: string): string {
    return text
        .normalize('NFKD')
        .replace(/\p{M}+/gu, '')
        .toLowerCase()
        .replace(/['’]/g, '')
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();
}

/**
 * Irregular plurals. Not "people" → "person": most resources that say "person" mean
 * "in-person", so "person" would find every resource for people.
 */
const IRREGULAR_PLURALS: Readonly<Record<string, string>> = {
    children: 'child',
    women: 'woman',
    womens: 'woman',
    men: 'man',
    lives: 'life', // not "live": "people who live in…"
};

/**
 * A normalized word's singular, by rule: words of 5+ letters only, so "aids", "news"
 * and "bus" stay as they are. "-ies" → "-y"; "-es" dropped after ch, sh, ss, x (not z:
 * "sizes" is "size"); "-s" dropped except after us, ss, is ("campus", "class", "crisis").
 */
export function singular(word: string): string {
    const irregular = IRREGULAR_PLURALS[word];
    if (irregular) return irregular;
    if (word.length < 5) return word;
    if (word.endsWith('ies') && !/[ae]ies$/.test(word)) return `${word.slice(0, -3)}y`;
    if (/(ch|sh|ss|x)es$/.test(word)) return word.slice(0, -2);
    if (word.endsWith('s') && !/(us|ss|is)$/.test(word)) return word.slice(0, -1);
    return word;
}

/**
 * Synonyms, per deployment: `src/search-synonyms.json` is a list of groups of single
 * words, and each word finds the others in its groups. Keyed by singular, so
 * "lawyers" finds "attorney" too.
 */
const SYNONYMS = synonymMap(SEARCH_SYNONYMS);

/** Each word's synonyms (made singular), from groups of words that find each other. */
export function synonymMap(groups: readonly (readonly string[])[]): Map<string, string[]> {
    const map = new Map<string, Set<string>>();
    for (const group of groups) {
        const words = group.map((w) => singular(normalize(w)));
        for (const word of words) {
            const others = map.get(word) ?? new Set<string>();
            for (const other of words) if (other !== word) others.add(other);
            map.set(word, others);
        }
    }
    return new Map([...map].map(([word, others]) => [word, [...others]]));
}

/** At most this many query words count: each one is checked against every record. */
const MAX_QUERY_WORDS = 8;

/** The query's distinct words, normalized, without stop words. */
export function queryWords(query: string): string[] {
    const words = normalize(query)
        .split(' ')
        .filter((w) => w.length > 0 && !STOP_WORDS.has(w));
    return [...new Set(words)].slice(0, MAX_QUERY_WORDS);
}

export function search<T extends object>(
    records: readonly T[],
    query: string,
    fields: readonly SearchField<T>[],
): T[] {
    if (queryWords(query).length === 0) return [...records];
    return rank(records, query, fields, true).map((r) => r.record);
}

/** Help when a search finds nothing; see `noMatchHelp`. */
export interface NoMatchHelp<T> {
    /** The query's words that no record has. */
    unmatched: string[];
    /** The query with misspelled words fixed ("housng" → "housing"), if any could be. */
    didYouMean?: string;
    /** For a query of 2+ words: the records matching the most of them, best first. */
    someWords: T[];
}

/**
 * For a search with no results (on the site only: the API's `search` keeps "every
 * word"). A word of 5+ letters, no digits, that no record has is fixed to the most
 * common word in the records one edit away (a letter added, dropped, changed, or two
 * swapped). The records' words are only gathered here, after a search finds nothing.
 */
export function noMatchHelp<T extends object>(
    records: readonly T[],
    query: string,
    fields: readonly SearchField<T>[],
): NoMatchHelp<T> {
    const words = queryWords(query);
    const texts = records.map((r) => fieldTexts(r, fields));
    const unmatched = words.filter((w) => !texts.some((t) => matchWord(t, w, fields).best > 0));

    const counts = new Map<string, number>();
    for (const t of texts)
        for (const { plain } of t)
            for (const w of plain.split(' ')) if (w) counts.set(w, (counts.get(w) ?? 0) + 1);
    const fixes = new Map<string, string>();
    for (const w of unmatched) {
        if (w.length < 5 || /\d/.test(w)) continue;
        let best: string | undefined;
        for (const [candidate, n] of counts)
            if (oneEditApart(w, candidate) && n > (best ? counts.get(best)! : 0)) best = candidate;
        if (best) fixes.set(w, best);
    }
    const didYouMean = fixes.size
        ? normalize(query)
              .split(' ')
              .map((w) => fixes.get(w) ?? w)
              .join(' ')
        : undefined;

    let someWords: T[] = [];
    if (words.length > 1) {
        const ranked = rank(records, query, fields, false);
        const most = ranked[0]?.matched ?? 0;
        someWords = ranked.filter((r) => r.matched === most && most > 0).map((r) => r.record);
    }
    return { unmatched, didYouMean, someWords };
}

/** What a record is ranked by, most important first. */
interface Rank {
    matched: number;
    score: number;
    whole: number;
    phrase: number;
    fields: number;
    index: number;
}

/** The records matching every word (`all`), or at least one, best first. */
function rank<T extends object>(
    records: readonly T[],
    query: string,
    fields: readonly SearchField<T>[],
    all: boolean,
): (Rank & { record: T })[] {
    const words = queryWords(query);
    // The query as typed, stop words kept, for a match in the name ("food for families").
    const phrase = words.length > 1 ? ` ${normalize(query)}` : '';

    const ranked: (Rank & { record: T })[] = [];
    records.forEach((record, index) => {
        const texts = fieldTexts(record, fields);
        const r: Rank = { matched: 0, score: 0, whole: 0, phrase: 0, fields: 0, index };
        for (const word of words) {
            const m = matchWord(texts, word, fields);
            if (m.best === 0) {
                if (all) return;
                continue;
            }
            r.matched++;
            r.score += m.best;
            r.fields += m.fields;
            if (m.whole) r.whole++;
        }
        if (r.matched === 0) return;
        if (phrase && texts[0]?.plain.includes(phrase)) r.phrase = 1;
        ranked.push({ ...r, record });
    });
    return ranked.sort(
        (a, b) =>
            b.matched - a.matched ||
            b.score - a.score ||
            b.whole - a.whole ||
            b.phrase - a.phrase ||
            b.fields - a.fields ||
            a.index - b.index,
    );
}

/** How one word matches a record: its best field's weight (0: no match), whole or not. */
function matchWord<T>(texts: FieldText[], word: string, fields: readonly SearchField<T>[]) {
    const one = singular(word);
    const synonyms = SYNONYMS.get(one) ?? [];
    let best = 0;
    let whole = false;
    let found = 0;
    for (let i = 0; i < fields.length; i++) {
        // Singulars and synonyms match whole words only: "men" mustn't find "manhattan".
        // Synonyms don't count as whole: what was typed ranks first. " word" in the text
        // (it starts with a space) is a match at the start of a word.
        const { plain, words } = texts[i];
        const wholeHere = words.has(word) || words.has(one);
        if (!wholeHere && !plain.includes(` ${word}`) && !synonyms.some((s) => words.has(s)))
            continue;
        best = Math.max(best, fields[i].weight);
        whole ||= wholeHere;
        found++;
    }
    return { best, whole, fields: found };
}

/** One letter added, dropped or changed, or two next to each other swapped. */
export function oneEditApart(a: string, b: string): boolean {
    if (a === b || Math.abs(a.length - b.length) > 1) return false;
    if (a.length > b.length) [a, b] = [b, a];
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (a.length < b.length) return a.slice(i) === b.slice(i + 1); // one added
    return (
        a.slice(i + 1) === b.slice(i + 1) || // one changed
        (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)) // swapped
    );
}

/**
 * A field's normalized text, and its words with their singulars: a lookup, not a scan
 * per synonym (considering CPU per API request).
 */
interface FieldText {
    plain: string;
    words: Set<string>;
}

// Normalized field texts per record, per field list: the records don't change
// while someone types, so each is normalized once.
const textCache = new WeakMap<readonly SearchField<never>[], WeakMap<object, FieldText[]>>();

function fieldTexts<T extends object>(record: T, fields: readonly SearchField<T>[]): FieldText[] {
    let byRecord = textCache.get(fields);
    if (!byRecord) {
        byRecord = new WeakMap();
        textCache.set(fields, byRecord);
    }
    let texts = byRecord.get(record);
    if (!texts) {
        texts = fields.map((f) => {
            const value = f.get(record);
            const text = typeof value === 'string' ? value : (value ?? []).join(' ');
            const plain = normalize(text);
            const words = plain.split(' ');
            return { plain: ` ${plain} `, words: new Set([...words, ...words.map(singular)]) };
        });
        byRecord.set(record, texts);
    }
    return texts;
}
