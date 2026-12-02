'use client';

import { useState, useRef, useEffect } from 'react';
import { Icon } from './Icon';

export interface NavSubmenuItem {
    label: string;
    href: string;
}

interface NavSubmenuProps {
    /** The button label shown in the nav bar. */
    label: string;
    /** Links shown in the dropdown. */
    items: NavSubmenuItem[];
}

/**
 * Accessible nav submenu using the disclosure pattern. Opens and closes on the button only
 * (no hover: a mouse click right after a hover-open would close it). Closes on Escape, a
 * click outside, or focus leaving it.
 */
export function NavSubmenu({ label, items }: NavSubmenuProps) {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        const inside = (node: EventTarget | null) =>
            containerRef.current?.contains(node as Node) ?? false;
        // Escape from a link in the menu goes back to the button, not to the page top.
        function onKeyDown(e: KeyboardEvent) {
            if (e.key !== 'Escape') return;
            if (inside(document.activeElement)) buttonRef.current?.focus();
            setOpen(false);
        }
        // Safari doesn't focus a button on click, so focusout alone misses clicks outside.
        function onPointerDown(e: PointerEvent) {
            if (!inside(e.target)) setOpen(false);
        }
        function onFocusOut(e: FocusEvent) {
            if (!inside(e.relatedTarget)) setOpen(false);
        }
        const el = containerRef.current;
        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('pointerdown', onPointerDown);
        el?.addEventListener('focusout', onFocusOut);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.removeEventListener('pointerdown', onPointerDown);
            el?.removeEventListener('focusout', onFocusOut);
        };
    }, [open]);

    return (
        <div ref={containerRef} className="relative">
            <button
                ref={buttonRef}
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className="nav-link inline-flex items-center gap-1 bg-transparent border-0"
            >
                {label}
                <Icon name="chevron-down" className="w-3 h-3" />
            </button>

            {open && (
                <ul className="absolute right-0 top-full mt-2 bg-black text-white py-2 min-w-max z-50">
                    {items.map((item) => (
                        <li key={item.href}>
                            <a href={item.href} className="nav-link block px-5 py-2">
                                {item.label}
                            </a>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
