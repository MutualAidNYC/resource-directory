import { useId, type ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';

interface InlineSelectProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    /** The `<option>`s. */
    children: ReactNode;
}

/**
 * A dropdown that reads as text ("Sort by Name (A–Z) ⌄"), for a list's settings: an
 * underline, no box, so it has a quieter design than the filters. As wide as the picked option
 * where the browser can (`field-sizing`), else as wide as the longest.
 */
export function InlineSelect({ label, value, onChange, children }: InlineSelectProps) {
    const id = useId();
    return (
        <div className="flex items-center gap-2">
            <label htmlFor={id}>{label}</label>
            <div className="relative">
                <select
                    id={id}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    className="field-sizing-content cursor-pointer appearance-none border-b border-secondary bg-transparent py-1 pr-6 text-base font-semibold text-secondary"
                >
                    {children}
                </select>
                <Icon
                    name="chevron-down"
                    className="pointer-events-none absolute right-0.5 top-1/2 w-4 h-4 -translate-y-1/2 text-secondary"
                />
            </div>
        </div>
    );
}
