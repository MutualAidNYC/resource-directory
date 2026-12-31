interface ToggleProps {
    /** Names the group for screen readers. */
    label: string;
    options: readonly string[];
    /** Undefined when none is. */
    picked: string | undefined;
    onPick: (option: string) => void;
    className?: string;
}

/** A few options side by side, the picked one filled in. */
export function Toggle({ label, options, picked, onPick, className = '' }: ToggleProps) {
    return (
        <div
            role="group"
            aria-label={label}
            className={`flex border border-muted bg-card-bg ${className}`}
        >
            {options.map((option) => (
                <button
                    key={option}
                    type="button"
                    onClick={() => onPick(option)}
                    aria-pressed={option === picked}
                    className={`flex-auto px-4.5 py-2 font-semibold ${option === picked ? 'bg-secondary text-white' : 'text-secondary'}`}
                >
                    {option}
                </button>
            ))}
        </div>
    );
}
