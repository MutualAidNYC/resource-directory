interface CheckboxListProps {
    /** Names the group for screen readers. */
    legend: string;
    options: readonly string[];
    picked: readonly string[];
    onChange: (picked: string[]) => void;
    className?: string;
}

/** Checkboxes to pick several of a few options. */
export function CheckboxList({ legend, options, picked, onChange, className }: CheckboxListProps) {
    return (
        <fieldset className={className}>
            <legend className="sr-only">{legend}</legend>
            {options.map((option) => (
                <label key={option} className="flex cursor-pointer items-start gap-2 py-1.5">
                    <input
                        type="checkbox"
                        checked={picked.includes(option)}
                        onChange={(e) =>
                            onChange(
                                e.target.checked
                                    ? [...picked, option]
                                    : picked.filter((v) => v !== option),
                            )
                        }
                        className="mt-0.5 size-4.5 shrink-0 accent-secondary"
                    />
                    {option}
                </label>
            ))}
        </fieldset>
    );
}
