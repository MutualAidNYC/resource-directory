import { describe, expect, it } from 'vitest';

import {
    noMatchHelp,
    normalize,
    oneEditApart,
    queryWords,
    search,
    singular,
    synonymMap,
    type SearchField,
} from '../../frontend/src/lib/search';
import SEARCH_SYNONYMS from '../../frontend/src/search-synonyms.json';

interface Doc {
    name: string;
    tags?: string[];
    description?: string;
}

const FIELDS: readonly SearchField<Doc>[] = [
    { get: (d) => d.name, weight: 4 },
    { get: (d) => d.tags, weight: 3 },
    { get: (d) => d.description, weight: 1 },
];

const names = (docs: readonly Doc[], query: string) =>
    search(docs, query, FIELDS).map((d) => d.name);

describe('normalize', () => {
    it('lowercases, removes accents and apostrophes, and turns punctuation into spaces', () => {
        expect(normalize("Café  Women's-Health/HIV")).toBe('cafe womens health hiv');
        expect(normalize('Women’s')).toBe('womens');
    });
});

describe('queryWords', () => {
    it('drops stop words and repeats', () => {
        expect(queryWords('Food near the food pantry')).toEqual(['food', 'pantry']);
    });

    it('keeps at most 8 distinct words', () => {
        expect(queryWords('a1 b2 c3 d4 e5 f6 g7 h8 i9')).toHaveLength(8);
    });
});

describe('singular', () => {
    it.each([
        ['pantries', 'pantry'],
        ['shelters', 'shelter'],
        ['classes', 'class'],
        ['boxes', 'box'],
        ['churches', 'church'],
        ['challenges', 'challenge'],
        ['sizes', 'size'],
        ['lives', 'life'],
        ['children', 'child'],
        ['women', 'woman'],
        ['womens', 'woman'],
        ['men', 'man'],
    ])('%s → %s', (plural, one) => expect(singular(plural)).toBe(one));

    it.each(['aids', 'news', 'bus', 'crisis', 'campus', 'class', 'people', 'person', 'pantry'])(
        'leaves %s alone',
        (word) => expect(singular(word)).toBe(word),
    );
});

describe('synonyms', () => {
    it('are groups of single words, as search sees them', () => {
        for (const word of SEARCH_SYNONYMS.flat()) expect(normalize(word)).toBe(word);
        for (const word of SEARCH_SYNONYMS.flat()) expect(word).not.toContain(' ');
    });

    it('find every other word in their groups, by singular', () => {
        const map = synonymMap([
            ['lawyers', 'attorney'],
            ['attorney', 'counsel'],
        ]);
        expect(map.get('lawyer')).toEqual(['attorney']);
        expect(map.get('attorney')).toEqual(['lawyer', 'counsel']);
        expect(map.get('counsel')).toEqual(['attorney']);
    });
});

describe('search', () => {
    const docs: Doc[] = [
        { name: 'Tenant Help', description: 'Housing court support' },
        { name: 'Housing Works', tags: ['Medical'] },
        { name: 'Food Pantry', tags: ['Food', 'Housing'] },
    ];

    it('returns every record, in order, for an empty or stop-word query', () => {
        expect(names(docs, '')).toEqual(['Tenant Help', 'Housing Works', 'Food Pantry']);
        expect(names(docs, 'the and')).toEqual(['Tenant Help', 'Housing Works', 'Food Pantry']);
    });

    it('matches at the start of a word, not inside one', () => {
        expect(names(docs, 'hous')).toHaveLength(3);
        expect(names(docs, 'ousing')).toEqual([]);
    });

    it('needs every word to match', () => {
        expect(names(docs, 'housing food')).toEqual(['Food Pantry']);
        expect(names(docs, 'housing xyz')).toEqual([]);
    });

    it('ranks by the best field each word matches: name, then tags, then description', () => {
        expect(names(docs, 'housing')).toEqual(['Housing Works', 'Food Pantry', 'Tenant Help']);
    });

    it('searches a list field as one text', () => {
        expect(names(docs, 'medical')).toEqual(['Housing Works']);
    });

    it('ranks a whole-word match above a match at the start of a longer word', () => {
        const docs: Doc[] = [{ name: 'HIV/AIDS Care' }, { name: 'Mutual Aid Fund' }];
        expect(names(docs, 'aid')).toEqual(['Mutual Aid Fund', 'HIV/AIDS Care']);
    });

    it('then the query as typed in the name', () => {
        const docs: Doc[] = [
            { name: 'Health and Mental Wellness' },
            { name: 'Mental Health Line' },
            { name: 'Food for Families' },
            { name: 'Families Food Bank' },
        ];
        expect(names(docs.slice(0, 2), 'mental health')).toEqual([
            'Mental Health Line',
            'Health and Mental Wellness',
        ]);
        expect(names(docs.slice(2), 'food for families')[0]).toBe('Food for Families');
    });

    it('then the number of fields the words are in', () => {
        const docs: Doc[] = [
            { name: 'Food Bank' },
            { name: 'Food Pantry', tags: ['Food'], description: 'Free food' },
        ];
        expect(names(docs, 'food')).toEqual(['Food Pantry', 'Food Bank']);
    });

    it('ignores "i", "me" and "my"', () => {
        const docs: Doc[] = [{ name: 'Food Bank' }, { name: 'Free Meals', tags: ['Food'] }];
        expect(names(docs, 'food near me')).toEqual(['Food Bank', 'Free Meals']);
        expect(queryWords('I need my food')).toEqual(['need', 'food']);
    });

    it('matches singulars and plurals as whole words, ranked as whole-word matches', () => {
        const docs: Doc[] = [
            { name: 'Food Pantry' },
            { name: 'Emergency Shelters' },
            { name: 'Childcare' },
            { name: 'Help for Children' },
            { name: 'Manhattan Clinic' },
        ];
        expect(names(docs, 'pantries')).toEqual(['Food Pantry']);
        expect(names(docs, 'shelter')).toEqual(['Emergency Shelters']);
        expect(names(docs, 'child')).toEqual(['Help for Children', 'Childcare']);
        expect(names(docs, 'men')).toEqual([]); // never "manhattan"
    });

    it('finds synonyms as whole words, after what was typed', () => {
        const docs: Doc[] = [
            { name: 'Attorney Hotline' },
            { name: 'Lawyers Guild' },
            { name: 'Attorneyship Course' },
        ];
        // "lawyer" ↔ "attorney" is in src/search-synonyms.json.
        expect(names(docs, 'lawyer')).toEqual(['Lawyers Guild', 'Attorney Hotline']);
        // Synonym and partial word tie: the records' order.
        expect(names(docs, 'attorneys')).toEqual([
            'Attorney Hotline',
            'Lawyers Guild',
            'Attorneyship Course',
        ]);
    });

    it("keeps the records' order on a tie", () => {
        const tied: Doc[] = [{ name: 'Zeta Food' }, { name: 'Alpha Food' }];
        expect(names(tied, 'food')).toEqual(['Zeta Food', 'Alpha Food']);
    });

    it("doesn't change the records it's given", () => {
        const copy = [...docs];
        search(docs, 'housing', FIELDS);
        expect(docs).toEqual(copy);
    });
});

describe('oneEditApart', () => {
    it.each([
        ['housng', 'housing'], // one added
        ['housing', 'housng'], // one dropped
        ['hpusing', 'housing'], // one changed
        ['laywer', 'lawyer'], // two swapped
    ])('%s ↔ %s', (a, b) => expect(oneEditApart(a, b)).toBe(true));

    it.each([
        ['housing', 'housing'], // the same
        ['hsng', 'housing'], // three apart
        ['hpusng', 'housing'], // two edits
        ['lyawer', 'lawyer'], // swapped letters not side by side
    ])('not %s ↔ %s', (a, b) => expect(oneEditApart(a, b)).toBe(false));
});

describe('noMatchHelp', () => {
    const docs: Doc[] = [
        { name: 'Housing Court Help' },
        { name: 'Housing Works' },
        { name: 'Food Help' },
        { name: 'Bronx 10451 Clinic' },
    ];

    it('fixes a misspelled word of 5+ letters to the most common word one edit away', () => {
        const help = noMatchHelp(docs, 'housng for families', FIELDS);
        expect(help.unmatched).toEqual(['housng', 'families']);
        expect(help.didYouMean).toBe('housing for families');
    });

    it("doesn't fix short words or words with digits", () => {
        expect(noMatchHelp(docs, 'hlp', FIELDS).didYouMean).toBeUndefined();
        expect(noMatchHelp(docs, '10452', FIELDS).didYouMean).toBeUndefined();
    });

    it('keeps only the records matching the most words, best first', () => {
        const help = noMatchHelp(docs, 'housing help xyz', FIELDS);
        expect(help.someWords.map((d) => d.name)).toEqual(['Housing Court Help']);
        expect(help.unmatched).toEqual(['xyz']);
    });

    it('has no some-words results for one word', () => {
        expect(noMatchHelp(docs, 'xyz', FIELDS).someWords).toEqual([]);
    });
});
