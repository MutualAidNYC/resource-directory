import { Icon } from '@/components/ui/Icon';
import { useDisclosure } from '@/lib/useDisclosure';

/** One button that opens a menu of ways to share or save the list. */
export function ListMenu({ options }: { options: { label: string; onPick: () => void }[] }) {
    const { open, setOpen, containerRef, buttonRef } = useDisclosure();
    return (
        <div ref={containerRef} className="relative">
            <button
                ref={buttonRef}
                type="button"
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
                className="btn btn-primary gap-2"
            >
                Share or save
                <Icon name="chevron-down" className="w-4 h-4" />
            </button>

            {open && (
                <ul
                    role="list"
                    className="absolute left-0 top-full z-20 mt-1.5 min-w-full border border-muted bg-card-bg py-1.5"
                >
                    {options.map(({ label, onPick }) => (
                        <li key={label}>
                            <button
                                type="button"
                                onClick={() => {
                                    // The menu closes: focus goes back to its button.
                                    buttonRef.current?.focus();
                                    setOpen(false);
                                    onPick();
                                }}
                                className="w-full px-5 py-2 text-left font-semibold whitespace-nowrap text-secondary hover:bg-highlight-alt-border"
                            >
                                {label}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
