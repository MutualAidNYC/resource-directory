import { useEffect, useRef, useState } from 'react';

/**
 * A button that opens a menu (the disclosure pattern): put `containerRef` around both and
 * `buttonRef` on the button. Opens and closes on the button only (no hover: a mouse click
 * right after a hover-open would close it). Closes on Escape, a click outside, or focus
 * leaving it.
 */
export function useDisclosure() {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        const inside = (node: EventTarget | null) =>
            containerRef.current?.contains(node as Node) ?? false;
        // Escape from inside the menu goes back to the button, not to the page top.
        function onKeyDown(e: KeyboardEvent) {
            if (e.key !== 'Escape') return;
            if (inside(document.activeElement)) buttonRef.current?.focus();
            setOpen(false);
        }
        // Safari doesn't focus a button on click, so focusout alone misses clicks outside.
        // A click, not a pointer press, so scrolling a phone doesn't close it.
        function onClick(e: MouseEvent) {
            if (!inside(e.target)) setOpen(false);
        }
        // Focus going nowhere can be Safari's click on a button in the menu: keep it open.
        function onFocusOut(e: FocusEvent) {
            if (e.relatedTarget && !inside(e.relatedTarget)) setOpen(false);
        }
        const el = containerRef.current;
        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('click', onClick);
        el?.addEventListener('focusout', onFocusOut);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.removeEventListener('click', onClick);
            el?.removeEventListener('focusout', onFocusOut);
        };
    }, [open]);

    return { open, setOpen, containerRef, buttonRef };
}
