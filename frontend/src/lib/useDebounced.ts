import { useEffect, useState } from 'react';

/** Fields where each key changes the value: a search box, not a checkbox or a select. */
const TYPING = 'input:not([type]), input[type="text"], input[type="search"], textarea';

/**
 * `value` for live-region text. While someone types in a text field, it waits until the
 * value stops changing for `delay` ms, so a screen reader announces the count once typing
 * stops, not after each key (the first one included). Anything else (a page link, "Did you
 * mean", a removed chip, a filter) gives it at once, so the count is ready when focus moves
 * to it.
 */
export function useDebounced<T>(value: T, delay = 500): T {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const typing = document.activeElement?.matches(TYPING) ?? false;
        const timer = setTimeout(() => setDebounced(value), typing ? delay : 0);
        return () => clearTimeout(timer);
    }, [value, delay]);
    return debounced;
}
