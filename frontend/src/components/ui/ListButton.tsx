'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { toggleService, useSavedList } from '@/lib/savedList';
import { ICON_PILL } from '@/lib/styles';

interface ListButtonProps {
    /** The service. */
    id: string;
    name: string;
    /** Shows the words beside the icon (service pages), instead of in a tooltip. */
    withText?: boolean;
    /** Runs after a click, e.g. to move focus when the button goes with its service. */
    onToggle?: () => void;
}

/** Adds a service to the visitor's list (+), or removes it (−). */
export function ListButton({ id, name, withText = false, onToggle }: ListButtonProps) {
    const [status, setStatus] = useState('');
    const [tooltip, setTooltip] = useState(false);
    const added = useSavedList()?.ids.includes(id) ?? false;
    const action = added ? 'Remove from my list' : 'Add to my list';

    // Escape closes the tooltip, wherever focus is.
    useEffect(() => {
        if (!tooltip) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setTooltip(false);
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [tooltip]);

    return (
        <span
            className="relative flex-none noscript:hidden print:hidden"
            // Not on touch, where it would stay open after a tap.
            onPointerEnter={(e) => setTooltip(e.pointerType === 'mouse')}
            onPointerLeave={() => setTooltip(false)}
            onFocus={(e) => {
                if (e.target.matches(':focus-visible')) setTooltip(true);
            }}
            onBlur={() => setTooltip(false)}
        >
            <button
                type="button"
                aria-label={`${action}: ${name}`}
                onClick={() => {
                    toggleService(id);
                    setStatus(added ? 'Removed from your list' : 'Added to your list');
                    onToggle?.();
                }}
                className={
                    withText
                        ? 'btn btn-secondary gap-1.5 px-4 py-1.5'
                        : `${ICON_PILL} justify-center w-[34px] h-[34px] ${added ? 'bg-highlight-alt-light' : 'bg-card-bg'}`
                }
            >
                <Icon name={added ? 'minus' : 'plus'} className="w-[18px] h-[18px]" />
                {withText && action}
            </button>
            {/* The button's name already says it. Padding, not a gap, so the pointer can move
                onto the tooltip without closing it. */}
            {tooltip && !withText && (
                <span aria-hidden="true" className="absolute right-0 bottom-full z-10 pb-1.5">
                    <span className="block bg-secondary px-2.5 py-1 text-sm whitespace-nowrap text-white">
                        {action}
                    </span>
                </span>
            )}
            <span role="status" className="sr-only">
                {status}
            </span>
        </span>
    );
}
