const INLINE_BUTTON = 'text-accent underline hover:no-underline';

interface NoMatchNoteProps {
    /** What the list holds, plural: "resources", "groups". */
    things: string;
    /** The trimmed search query. */
    searched: string;
    /** The query's words that nothing has (lib/search.ts `noMatchHelp`). */
    unmatched: string[];
    /** The query with misspellings fixed. */
    didYouMean?: string;
    /** True when the list shows what matches only some of the words. */
    someWords: boolean;
    onSearch: (q: string) => void;
    /** Removing the filters finds results: their count ("12 resources") and the button. */
    withoutFilters?: { count: string; onClick: () => void };
}

/**
 * What to try when nothing matches every word of a search: a spelling fix, which words
 * nothing has, and removing the filters. Above the list, which shows what matches some
 * of the words, if anything does.
 */
export function NoMatchNote({
    things,
    searched,
    unmatched,
    didYouMean,
    someWords,
    onSearch,
    withoutFilters,
}: NoMatchNoteProps) {
    return (
        <div className="mb-5 border-l-4 border-accent-bright bg-section-alt px-4 py-3">
            <p className="font-semibold">
                {someWords
                    ? `No ${things} match every word of “${searched}”. These match some of them.`
                    : `No ${things} match “${searched}”.`}
            </p>
            {didYouMean && (
                <p className="mt-1">
                    Did you mean{' '}
                    <button
                        type="button"
                        onClick={() => onSearch(didYouMean)}
                        className={INLINE_BUTTON}
                    >
                        {didYouMean}
                    </button>
                    ?
                </p>
            )}
            {/* With no results at all, every word is unmatched: the line above says so. */}
            {someWords && unmatched.length > 0 && (
                <p className="mt-1">
                    No {things} mention {unmatched.map((w) => `“${w}”`).join(', ')}.
                </p>
            )}
            {withoutFilters && (
                <p className="mt-1">
                    <button
                        type="button"
                        onClick={withoutFilters.onClick}
                        className={INLINE_BUTTON}
                    >
                        Remove filters to see {withoutFilters.count}
                    </button>{' '}
                    for “{searched}”.
                </p>
            )}
        </div>
    );
}
